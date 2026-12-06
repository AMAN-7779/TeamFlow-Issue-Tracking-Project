const mongoose = require('mongoose');
const Task = require('../models/Task');
const Project = require('../models/Project');

async function getDashboardStats(req, res, next) {
  try {
    const { projectId } = req.query;
    const matchStage = {};

    if (projectId) {
      matchStage.project = new mongoose.Types.ObjectId(projectId);
    } else if (req.user.role !== 'admin') {
      const projects = await Project.find({
        $or: [{ manager: req.user._id }, { members: req.user._id }],
      }).select('_id');
      const projectIds = projects.map((p) => p._id);
      matchStage.$or = [
        { project: { $in: projectIds } },
        { assignedTo: req.user._id },
      ];
    }

    const now = new Date();

    const [statusCounts, priorityCounts, overdueCount, developerStats, totalProjects] =
      await Promise.all([
        Task.aggregate([
          { $match: matchStage },
          { $group: { _id: '$status', count: { $sum: 1 } } },
        ]),
        Task.aggregate([
          { $match: matchStage },
          { $group: { _id: '$priority', count: { $sum: 1 } } },
        ]),
        Task.countDocuments({
          ...matchStage,
          status: { $ne: 'done' },
          dueDate: { $lt: now },
        }),
        Task.aggregate([
          { $match: { ...matchStage, assignedTo: { $ne: null } } },
          {
            $group: {
              _id: '$assignedTo',
              total: { $sum: 1 },
              completed: {
                $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] },
              },
              inProgress: {
                $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] },
              },
              todo: {
                $sum: { $cond: [{ $eq: ['$status', 'todo'] }, 1, 0] },
              },
            },
          },
          {
            $lookup: {
              from: 'users',
              localField: '_id',
              foreignField: '_id',
              as: 'user',
            },
          },
          { $unwind: '$user' },
          {
            $project: {
              _id: 0,
              userId: '$_id',
              name: '$user.name',
              total: 1,
              completed: 1,
              inProgress: 1,
              todo: 1,
            },
          },
          { $sort: { total: -1 } },
        ]),
        req.user.role === 'admin'
          ? Project.countDocuments()
          : Project.countDocuments({
              $or: [{ manager: req.user._id }, { members: req.user._id }],
            }),
      ]);

    const statusMap = { todo: 0, in_progress: 0, done: 0 };
    for (const item of statusCounts) {
      statusMap[item._id] = item.count;
    }

    const totalTasks = statusMap.todo + statusMap.in_progress + statusMap.done;
    const completionRate =
      totalTasks > 0 ? Math.round((statusMap.done / totalTasks) * 1000) / 10 : 0;

    res.json({
      summary: {
        totalProjects,
        totalTasks,
        todoTasks: statusMap.todo,
        inProgressTasks: statusMap.in_progress,
        completedTasks: statusMap.done,
        overdueTasks: overdueCount,
        completionRate,
      },
      byStatus: [
        { name: 'To Do', value: statusMap.todo, key: 'todo' },
        { name: 'In Progress', value: statusMap.in_progress, key: 'in_progress' },
        { name: 'Done', value: statusMap.done, key: 'done' },
      ],
      byPriority: priorityCounts.map((p) => ({
        name: p._id,
        count: p.count,
      })),
      byDeveloper: developerStats,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getDashboardStats };
