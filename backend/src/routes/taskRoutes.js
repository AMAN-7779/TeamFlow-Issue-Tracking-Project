const express = require('express');
const { z } = require('zod');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  updateTaskStatus,
  deleteTask,
  addComment,
  getComments,
  getTaskActivity,
} = require('../controllers/taskController');

const router = express.Router();

const createTaskSchema = z.object({
  title: z.string().min(2, 'Task title is required'),
  description: z.string().optional(),
  project: z.string().min(1, 'Project ID is required'),
  assignedTo: z.string().nullable().optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  type: z.enum(['task', 'bug']).optional(),
  dueDate: z.string().nullable().optional(),
});

const updateTaskSchema = createTaskSchema.partial().extend({
  status: z.enum(['todo', 'in_progress', 'done']).optional(),
});

const statusSchema = z.object({
  status: z.enum(['todo', 'in_progress', 'done']),
});

const commentSchema = z.object({
  message: z.string().min(1, 'Comment cannot be empty'),
});

router.use(authenticate);

router.post('/', authorize('admin', 'manager'), validate(createTaskSchema), createTask);
router.get('/', getTasks);
router.get('/:id', getTaskById);
router.put('/:id', authorize('admin', 'manager'), validate(updateTaskSchema), updateTask);
router.patch('/:id/status', validate(statusSchema), updateTaskStatus);
router.delete('/:id', authorize('admin', 'manager'), deleteTask);

router.post('/:id/comments', validate(commentSchema), addComment);
router.get('/:id/comments', getComments);
router.get('/:id/activity', getTaskActivity);

module.exports = router;
