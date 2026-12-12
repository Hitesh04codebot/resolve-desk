// Mongoose schema for support tickets with SLA due dates, virtuals, and query indexes.
// Used by ticketService and dashboardService.
const mongoose = require('mongoose');
const { isOverdue } = require('../config/sla');
const { PRIORITIES, TICKET_STATUSES } = require('../utils/constants');

const ticketSchema = new mongoose.Schema(
  {
    ticketNumber: {
      type: Number,
      required: true,
      min: 1,
      immutable: true
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 120
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 5000
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true
    },
    priority: {
      type: String,
      required: true,
      enum: Object.values(PRIORITIES),
      default: PRIORITIES.MEDIUM
    },
    status: {
      type: String,
      required: true,
      enum: Object.values(TICKET_STATUSES),
      default: TICKET_STATUSES.OPEN
    },
    requester: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true
    },
    assignee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    dueAt: {
      type: Date,
      required: true
    },
    resolvedAt: {
      type: Date,
      default: null
    },
    closedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(_doc, ret) {
        delete ret.__v;
        delete ret.id;
        return ret;
      }
    }
  }
);

ticketSchema.virtual('code').get(function getTicketCode() {
  if (!this.ticketNumber) return '';
  return `RD-${String(this.ticketNumber).padStart(4, '0')}`;
});

ticketSchema.virtual('isOverdue').get(function getIsOverdue() {
  return isOverdue(this, new Date());
});

ticketSchema.index({ ticketNumber: 1 }, { unique: true });
ticketSchema.index({ requester: 1, createdAt: -1 });
ticketSchema.index({ assignee: 1, status: 1 });
ticketSchema.index({ status: 1, priority: 1, createdAt: -1 });
ticketSchema.index({ dueAt: 1, status: 1 });
ticketSchema.index({ category: 1 });

module.exports = mongoose.model('Ticket', ticketSchema);
