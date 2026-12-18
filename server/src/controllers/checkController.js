const CheckResult = require('../models/CheckResult');
const Incident = require('../models/Incident');
const asyncHandler = require('../utils/asyncHandler');
const { getOwnedMonitor } = require('./monitorController');
const { checkMonitor } = require('../services/checker');

const RANGE_HOURS = { '24h': 24, '7d': 168, '30d': 720 };

exports.checkNow = asyncHandler(async (req, res) => {
  const monitor = await getOwnedMonitor(req.params.id, req.user._id);
  await checkMonitor(monitor);
  const check = await CheckResult.findOne({ monitor: monitor._id }).sort('-checkedAt').lean();
  res.json({ success: true, check });
});

exports.getChecks = asyncHandler(async (req, res) => {
  const monitor = await getOwnedMonitor(req.params.id, req.user._id);
  const limit = Math.min(parseInt(req.query.limit, 10) || 100, 500);

  const checks = await CheckResult.find({ monitor: monitor._id })
    .sort('-checkedAt')
    .limit(limit)
    .select('-__v')
    .lean();

  // oldest first, which is what a chart wants
  res.json({ success: true, count: checks.length, checks: checks.reverse() });
});

exports.getStats = asyncHandler(async (req, res) => {
  const monitor = await getOwnedMonitor(req.params.id, req.user._id);
  const range = req.query.range || '24h';
  const since = new Date(Date.now() - RANGE_HOURS[range] * 60 * 60 * 1000);

  const [agg] = await CheckResult.aggregate([
    { $match: { monitor: monitor._id, checkedAt: { $gte: since } } },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        up: { $sum: { $cond: ['$isUp', 1, 0] } },
        // average response time of successful checks only ($avg ignores null)
        avgResponse: { $avg: { $cond: ['$isUp', '$responseTime', null] } },
      },
    },
  ]);

  const total = agg?.total || 0;
  const up = agg?.up || 0;
  const incidents = await Incident.countDocuments({
    monitor: monitor._id,
    startedAt: { $gte: since },
  });

  res.json({
    success: true,
    range,
    stats: {
      totalChecks: total,
      uptimePercent: total ? Number(((up / total) * 100).toFixed(2)) : null,
      avgResponseTime: agg?.avgResponse != null ? Math.round(agg.avgResponse) : null,
      incidents,
    },
  });
});

exports.getIncidents = asyncHandler(async (req, res) => {
  const monitor = await getOwnedMonitor(req.params.id, req.user._id);
  const incidents = await Incident.find({ monitor: monitor._id })
    .sort('-startedAt')
    .limit(50)
    .select('-__v')
    .lean();
  res.json({ success: true, count: incidents.length, incidents });
});