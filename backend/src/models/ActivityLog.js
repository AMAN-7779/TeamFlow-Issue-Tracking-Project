const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema(
  {
    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      required: true,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    action: {
      type: String,
      enum: [
        'TASK_CREATED',
        'TASK_ASSIGNED',
        'STATUS_CHANGED',
        'COMMENT_ADDED',
        'TASK_UPDATED',
      ],
      required: true,
    },
    oldValue: {
      type: String,
      default: null,
    },
    newValue: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);

activityLogSchema.index({ task: 1, createdAt: -1 });

module.exports = mongoose.model('ActivityLog', activityLogSchema);
