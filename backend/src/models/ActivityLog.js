// Mongoose schema for immutable ticket activity timeline entries.
// Written only by activityService and read by ticket activity endpoint.
const mongoose = require('mongoose');
const { ACTIVITY_ACTIONS } = require('../utils/constants');

const activityLogSchema = new mongoose.Schema(
  {
    ticket: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ticket',
      required: true
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    action: {
      type: String,
      required: true,
      enum: Object.values(ACTIVITY_ACTIONS)
    },
    from: {
      type: String,
      maxlength: 100,
      default: ''
    },
    to: {
      type: String,
      maxlength: 100,
      default: ''
    },
    note: {
      type: String,
      maxlength: 500,
      default: ''
    }
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      }
    }
  }
);

activityLogSchema.index({ ticket: 1, createdAt: 1 });

module.exports = mongoose.model('ActivityLog', activityLogSchema);
