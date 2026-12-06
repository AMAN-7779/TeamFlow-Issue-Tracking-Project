require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Project = require('./models/Project');
const Task = require('./models/Task');
const ActivityLog = require('./models/ActivityLog');
const Comment = require('./models/Comment');

async function seed() {
  await connectDB();

  await Promise.all([
    User.deleteMany({}),
    Project.deleteMany({}),
    Task.deleteMany({}),
    ActivityLog.deleteMany({}),
    Comment.deleteMany({}),
  ]);

  const passwordHash = await bcrypt.hash('password123', 10);

  const [admin, manager, dev1, dev2] = await User.create([
    { name: 'Admin User', email: 'admin@teamflow.dev', passwordHash, role: 'admin' },
    { name: 'Rahul Sharma', email: 'rahul@teamflow.dev', passwordHash, role: 'manager' },
    { name: 'Aman Kumar', email: 'aman@teamflow.dev', passwordHash, role: 'developer' },
    { name: 'Priya Patel', email: 'priya@teamflow.dev', passwordHash, role: 'developer' },
  ]);

  const project = await Project.create({
    name: 'E-commerce Website',
    description: 'Build an online shopping platform with checkout and inventory tracking.',
    manager: manager._id,
    members: [dev1._id, dev2._id],
    status: 'active',
    deadline: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000),
  });

  const tasks = await Task.create([
    {
      title: 'Implement JWT authentication',
      description: 'Add login, registration, and role middleware.',
      project: project._id,
      assignedTo: dev1._id,
      createdBy: manager._id,
      priority: 'high',
      type: 'task',
      status: 'done',
      dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
    },
    {
      title: 'Fix cart total rounding bug',
      description: 'Discounted items occasionally show 3 decimal places.',
      project: project._id,
      assignedTo: dev1._id,
      createdBy: manager._id,
      priority: 'high',
      type: 'bug',
      status: 'in_progress',
      dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
    },
    {
      title: 'Build product catalog filters',
      description: 'Add category, price range, and rating filters.',
      project: project._id,
      assignedTo: dev2._id,
      createdBy: manager._id,
      priority: 'medium',
      type: 'task',
      status: 'todo',
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  ]);

  await ActivityLog.create({
    task: tasks[0]._id,
    actor: manager._id,
    action: 'TASK_CREATED',
    newValue: tasks[0].title,
  });

  await Comment.create({
    task: tasks[1]._id,
    user: dev1._id,
    message: 'Reproduced the rounding issue in cartUtils. Working on a fix.',
  });

  console.log('Seed completed! Demo accounts (password: password123):');
  console.log('  Admin:     admin@teamflow.dev');
  console.log('  Manager:   rahul@teamflow.dev');
  console.log('  Developer: aman@teamflow.dev');

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
