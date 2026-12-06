const Project = require('../models/Project');

function hasProjectAccess(project, user) {
  if (user.role === 'admin') return true;
  const userId = user._id.toString();
  if (project.manager._id ? project.manager._id.toString() === userId : project.manager.toString() === userId) {
    return true;
  }
  return project.members.some((m) => (m._id ? m._id.toString() : m.toString()) === userId);
}

function canManageProject(project, user) {
  if (user.role === 'admin') return true;
  const managerId = project.manager._id ? project.manager._id.toString() : project.manager.toString();
  return user.role === 'manager' && managerId === user._id.toString();
}

async function createProject(req, res, next) {
  try {
    const { name, description, members = [], deadline, startDate, status } = req.body;

    // Ensure unique member IDs
    const uniqueMembers = [...new Set(members.map((id) => id.toString()))];

    const project = await Project.create({
      name,
      description,
      manager: req.user._id,
      members: uniqueMembers,
      startDate: startDate || new Date(),
      deadline,
      status: status || 'active',
    });

    const populated = await Project.findById(project._id)
      .populate('manager', 'name email role')
      .populate('members', 'name email role');

    res.status(201).json({ project: populated });
  } catch (err) {
    next(err);
  }
}

async function getProjects(req, res, next) {
  try {
    let query = {};
    if (req.user.role !== 'admin') {
      query = {
        $or: [{ manager: req.user._id }, { members: req.user._id }],
      };
    }

    const projects = await Project.find(query)
      .populate('manager', 'name email role')
      .populate('members', 'name email role')
      .sort({ createdAt: -1 });

    res.json({ projects });
  } catch (err) {
    next(err);
  }
}

async function getProjectById(req, res, next) {
  try {
    const project = await Project.findById(req.params.id)
      .populate('manager', 'name email role')
      .populate('members', 'name email role');

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    if (!hasProjectAccess(project, req.user)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json({ project });
  } catch (err) {
    next(err);
  }
}

async function updateProject(req, res, next) {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    if (!canManageProject(project, req.user)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const allowedFields = ['name', 'description', 'members', 'status', 'startDate', 'deadline'];
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        project[field] = req.body[field];
      }
    }

    await project.save();

    const updated = await Project.findById(project._id)
      .populate('manager', 'name email role')
      .populate('members', 'name email role');

    res.json({ project: updated });
  } catch (err) {
    next(err);
  }
}

async function deleteProject(req, res, next) {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    if (!canManageProject(project, req.user)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    await project.deleteOne();
    res.json({ message: 'Project deleted' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject,
  hasProjectAccess,
  canManageProject,
};
