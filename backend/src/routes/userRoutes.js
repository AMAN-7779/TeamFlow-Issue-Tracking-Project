const express = require('express');
const { z } = require('zod');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const { getUsers, updateUserRole } = require('../controllers/userController');

const router = express.Router();

const roleSchema = z.object({
  role: z.enum(['admin', 'manager', 'developer']),
});

router.use(authenticate);

router.get('/', getUsers);
router.patch('/:id/role', authorize('admin'), validate(roleSchema), updateUserRole);

module.exports = router;
