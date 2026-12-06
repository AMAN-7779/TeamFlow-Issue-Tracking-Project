const express = require('express');
const { z } = require('zod');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject,
} = require('../controllers/projectController');

const router = express.Router();

const createProjectSchema = z.object({
  name: z.string().min(2, 'Project name is required'),
  description: z.string().optional(),
  members: z.array(z.string()).optional(),
  startDate: z.string().optional(),
  deadline: z.string().optional(),
  status: z.enum(['active', 'on_hold', 'completed']).optional(),
});

const updateProjectSchema = createProjectSchema.partial();

router.use(authenticate);

router.post('/', authorize('admin', 'manager'), validate(createProjectSchema), createProject);
router.get('/', getProjects);
router.get('/:id', getProjectById);
router.put('/:id', authorize('admin', 'manager'), validate(updateProjectSchema), updateProject);
router.delete('/:id', authorize('admin', 'manager'), deleteProject);

module.exports = router;
