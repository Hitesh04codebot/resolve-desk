// MongoDB aggregation service for role-aware dashboard statistics.
// Called by dashboard.controller.js.
const mongoose = require('mongoose');
const Ticket = require('../models/Ticket');
const { isOverdue } = require('../config/sla');
const { ROLES, TICKET_STATUSES, ACTIVE_STATUSES, PRIORITIES } = require('../utils/constants');

function buildEmptyStatusMap() {
  return {
    [TICKET_STATUSES.OPEN]: 0,
    [TICKET_STATUSES.IN_PROGRESS]: 0,
    [TICKET_STATUSES.ON_HOLD]: 0,
    [TICKET_STATUSES.RESOLVED]: 0,
    [TICKET_STATUSES.CLOSED]: 0
  };
}

function buildEmptyPriorityMap() {
  return {
    [PRIORITIES.LOW]: 0,
    [PRIORITIES.MEDIUM]: 0,
    [PRIORITIES.HIGH]: 0,
    [PRIORITIES.URGENT]: 0
  };
}

async function getRequesterStats(userId) {
  const requesterObjectId = new mongoose.Types.ObjectId(userId);
  const [statusRows, recentRows] = await Promise.all([
    Ticket.aggregate([
      { $match: { requester: requesterObjectId } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]),
    Ticket.find({ requester: requesterObjectId })
      .select('-description')
      .populate('category', 'name')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean()
  ]);

  const byStatus = buildEmptyStatusMap();
  for (const row of statusRows) {
    if (row._id in byStatus) byStatus[row._id] = row.count;
  }

  const now = new Date();
  const recent = recentRows.map((row) => ({
    ...row,
    code: `RD-${String(row.ticketNumber).padStart(4, '0')}`,
    isOverdue: isOverdue(row, now)
  }));

  return { byStatus, recent };
}

async function getStaffStats(user) {
  const now = new Date();
  const userObjectId = new mongoose.Types.ObjectId(user._id);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const [facetResult] = await Ticket.aggregate([
    {
      $facet: {
        byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
        byPriority: [
          { $match: { status: { $in: ACTIVE_STATUSES } } },
          { $group: { _id: '$priority', count: { $sum: 1 } } }
        ],
        overdue: [
          { $match: { status: { $in: ACTIVE_STATUSES }, dueAt: { $lt: now } } },
          { $count: 'count' }
        ],
        unassigned: [
          { $match: { status: { $in: ACTIVE_STATUSES }, assignee: null } },
          { $count: 'count' }
        ],
        assignedToMe: [
          { $match: { status: { $in: ACTIVE_STATUSES }, assignee: userObjectId } },
          { $count: 'count' }
        ],
        avgResolution: [
          {
            $match: {
              resolvedAt: { $ne: null, $gte: thirtyDaysAgo }
            }
          },
          {
            $group: {
              _id: null,
              avgMs: { $avg: { $subtract: ['$resolvedAt', '$createdAt'] } }
            }
          }
        ]
      }
    }
  ]);

  const byStatus = buildEmptyStatusMap();
  for (const row of facetResult.byStatus) {
    if (row._id in byStatus) byStatus[row._id] = row.count;
  }

  const byPriority = buildEmptyPriorityMap();
  for (const row of facetResult.byPriority) {
    if (row._id in byPriority) byPriority[row._id] = row.count;
  }

  const totalActive =
    byStatus[TICKET_STATUSES.OPEN] +
    byStatus[TICKET_STATUSES.IN_PROGRESS] +
    byStatus[TICKET_STATUSES.ON_HOLD];

  const needsAttentionRows = await Ticket.find({
    status: { $in: ACTIVE_STATUSES },
    $or: [
      { dueAt: { $lt: now } },
      { priority: PRIORITIES.URGENT, assignee: null }
    ]
  })
    .select('-description')
    .populate('category', 'name')
    .populate('requester', 'name')
    .populate('assignee', 'name')
    .sort({ dueAt: 1, _id: 1 })
    .limit(5)
    .lean();

  const needsAttention = needsAttentionRows.map((row) => ({
    ...row,
    code: `RD-${String(row.ticketNumber).padStart(4, '0')}`,
    isOverdue: isOverdue(row, now)
  }));

  const stats = {
    byStatus,
    byPriority,
    overdue: facetResult.overdue[0]?.count || 0,
    unassigned: facetResult.unassigned[0]?.count || 0,
    assignedToMe: facetResult.assignedToMe[0]?.count || 0,
    totalActive,
    needsAttention
  };

  if (user.role === ROLES.ADMIN) {
    const avgMs = facetResult.avgResolution[0]?.avgMs || 0;
    stats.avgResolutionHours = Number((avgMs / (1000 * 60 * 60)).toFixed(1));
  }

  return stats;
}

async function getDashboardStats(user) {
  if (user.role === ROLES.REQUESTER) {
    return getRequesterStats(user._id);
  }
  return getStaffStats(user);
}

module.exports = { getDashboardStats };
