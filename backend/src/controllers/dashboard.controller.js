// Thin controller for role-aware dashboard statistics.
// Delegates aggregation queries to dashboardService.
const dashboardService = require('../services/dashboardService');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

const getStats = asyncHandler(async (req, res) => {
  const stats = await dashboardService.getDashboardStats(req.user);
  return sendSuccess(res, 200, { stats });
});

module.exports = { getStats };
