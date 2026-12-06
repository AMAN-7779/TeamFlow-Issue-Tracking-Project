const Task = require('../models/Task');
const Project = require('../models/Project');
const Comment = require('../models/Comment');
const ActivityLog = require('../models/ActivityLog');
const Notification = require('../models/Notification');
const { hasProjectAccess, canManageProject } = require('./projectController');
const { emitToUser } = require('../utils/socket');

const ALLOWED_TRANSITIONS = {
  todo: ['in_progress'],
  in_progress: ['done', 'todo'],
  done: ['in_progress'],
};

async function createTask(req, res, next) {
  try {
    const { title, description, project: projectId, assignedTo, priority, type, dueDate } = req.body;

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    if (!canManageProject(project, req.user)) {
      return res.status(403).json({ message: 'Not authorized to create tasks in this project' });
    }

    if (assignedTo) {
      const isMember =
        project.manager.toString() === assignedTo ||
        project.members.some((m) => m.toString() === assignedTo);
      if (!isMember) {
        return res.status(400).json({ message: 'Assignee must be a member of the project' });
      }
    }

    const task = await Task.create({
      title,
      description,
      project: projectId,
      assignedTo: assignedTo || null,
      createdBy: req.user._id,
      priority: priority || 'medium',
      type: type || 'task',
      status: 'todo',
      dueDate: dueDate || null,
    });

    await ActivityLog.create({
      task: task._id,
      actor: req.user._id,
      action: 'TASK_CREATED',
      newValue: title,
    });

    if (assignedTo && assignedTo !== req.user._id.toString()) {
      const notif = await Notification.create({
        recipient: assignedTo,
        message: `You were assigned to "${title}" in ${project.name}`,
        type: 'task_assigned',
        task: task._id,
      });
      emitToUser(assignedTo, 'task_assigned', notif);
    }

    const populated = await Task.findById(task._id)
      .populate('project', 'name')
      .populate('assignedTo', 'name email role')
      .populate('createdBy', 'name email role');

    res.status(201).json({ task: populated });
  } catch (err) {
    next(err);
  }
}

async function getTasks(req, res, next) {
  try {
    const { status, priority, type, project, assignedTo, page = 1, limit = 10 } = req.query;
    const filter = {};

    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (type) filter.type = type;
    if (assignedTo) filter.assignedTo = assignedTo;

    if (project) {
      filter.project = project;
    } else if (req.user.role !== 'admin') {
      const accessibleProjects = await Project.find({
        $or: [{ manager: req.user._id }, { members: req.user._id }],
      }).select('_id');
      const projectIds = accessibleProjects.map((p) => p._id);
      filter.$or = [{ project: { $in: projectIds } }, { assignedTo: req.user._id }];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const [tasks, total] = await Promise.all([
      Task.find(filter)
        .populate('project', 'name')
        .populate('assignedTo', 'name email role')
        .populate('createdBy', 'name email role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Task.countDocuments(filter),
    ]);

    res.json({
      tasks,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum),
    });
  } catch (err) {
    next(err);
  }
}

async function getTaskById(req, res, next) {
  try {
    const task = await Task.findById(req.params.id)
      .populate('project', 'name manager members')
      .populate('assignedTo', 'name email role')
      .populate('createdBy', 'name email role');

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    if (!hasProjectAccess(task.project, req.user)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json({ task });
  } catch (err) {
    next(err);
  }
}

async function updateTask(req, res, next) {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const project = await Project.findById(task.project);
    if (!project || !canManageProject(project, req.user)) {
      return res.status(403).json({ message: 'Not authorized to update this task' });
    }

    const prevAssignee = task.assignedTo ? task.assignedTo.toString() : null;
    const allowedFields = ['title', 'description', 'assignedTo', 'priority', 'type', 'dueDate', 'status'];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        task[field] = req.body[field];
      }
    }

    await task.save();

    await ActivityLog.create({
      task: task._id,
      actor: req.user._id,
      action: 'TASK_UPDATED',
      newValue: task.title,
    });

    const newAssignee = task.assignedTo ? task.assignedTo.toString() : null;
    if (newAssignee && newAssignee !== prevAssignee && newAssignee !== req.user._id.toString()) {
      const notif = await Notification.create({
        recipient: newAssignee,
        message: `You were assigned to "${task.title}" in ${project.name}`,
        type: 'task_assigned',
        task: task._id,
      });
      emitToUser(newAssignee, 'task_assigned', notif);
    }

    const populated = await Task.findById(task._id)
      .populate('project', 'name')
      .populate('assignedTo', 'name email role')
      .populate('createdBy', 'name email role');

    res.json({ task: populated });
  } catch (err) {
    next(err);
  }
}

async function updateTaskStatus(req, res, next) {
  try {
    const { status } = req.body;
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const project = await Project.findById(task.project);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const isAssignee = task.assignedTo && task.assignedTo.toString() === req.user._id.toString();
    const isManager = canManageProject(project, req.user);

    if (!isAssignee && !isManager) {
      return res.status(403).json({ message: 'Not authorized to update task status' });
    }

    if (task.status === status) {
      return res.json({ task });
    }

    // Validate status transition for developers; managers/admins can override
    if (!isManager) {
      const allowedNext = ALLOWED_TRANSITIONS[task.status] || [];
      if (!allowedNext.includes(status)) {
        return res.status(400).json({
          message: `Cannot transition from ${task.status} to ${status}`,
        });
      }
    }

    const oldStatus = task.status;
    task.status = status;
    await task.save();

    await ActivityLog.create({
      task: task._id,
      actor: req.user._id,
      action: 'STATUS_CHANGED',
      oldValue: oldStatus,
      newValue: status,
    });

    // Notify project manager if a developer updated the status
    if (isAssignee && project.manager.toString() !== req.user._id.toString()) {
      const notif = await Notification.create({
        recipient: project.manager,
        message: `${req.user.name} moved "${task.title}" to ${status.replace('_', ' ')}`,
        type: 'status_changed',
        task: task._id,
      });
      emitToUser(project.manager, 'task_updated', notif);
    }

    const populated = await Task.findById(task._id)
      .populate('project', 'name')
      .populate('assignedTo', 'name email role')
      .populate('createdBy', 'name email role');

    res.json({ task: populated });
  } catch (err) {
    next(err);
  }
}

async function deleteTask(req, res, next) {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const project = await Project.findById(task.project);
    if (!project || !canManageProject(project, req.user)) {
      return res.status(403).json({ message: 'Not authorized to delete this task' });
    }

    await Promise.all([
      Comment.deleteMany({ task: task._id }),
      ActivityLog.deleteMany({ task: task._id }),
      task.deleteOne(),
    ]);

    res.json({ message: 'Task deleted' });
  } catch (err) {
    next(err);
  }
}

async function addComment(req, res, next) {
  try {
    const task = await Task.findById(req.params.id).populate('project', 'manager members');
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    if (!hasProjectAccess(task.project, req.user)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const comment = await Comment.create({
      task: task._id,
      user: req.user._id,
      message: req.body.message,
    });

    await ActivityLog.create({
      task: task._id,
      actor: req.user._id,
      action: 'COMMENT_ADDED',
      newValue: req.body.message.slice(0, 80),
    });

    const populated = await Comment.findById(comment._id).populate('user', 'name email role');
    res.status(201).json({ comment: populated });
  } catch (err) {
    next(err);
  }
}

async function getComments(req, res, next) {
  try {
    const task = await Task.findById(req.params.id).populate('project', 'manager members');
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    if (!hasProjectAccess(task.project, req.user)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const comments = await Comment.find({ task: task._id })
      .populate('user', 'name email role')
      .sort({ createdAt: 1 });

    res.json({ comments });
  } catch (err) {
    next(err);
  }
}

async function getTaskActivity(req, res, next) {
  try {
    const task = await Task.findById(req.params.id).populate('project', 'manager members');
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    if (!hasProjectAccess(task.project, req.user)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const logs = await ActivityLog.find({ task: task._id })
      .populate('actor', 'name email role')
      .sort({ createdAt: -1 });

    res.json({ logs });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  updateTaskStatus,
  deleteTask,
  addComment,
  getComments,
  getTaskActivity,
};
