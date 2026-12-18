const Monitor = require('../models/Monitor');
const CheckResult = require('../models/CheckResult');
const Incident = require('../models/Incident');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { assertPublicUrl } = require('../utils/ssrf');
const { checkMonitor } = require('../services/checker');

const MAX_MONITORS_PER_USER = 10;

// Always filter by BOTH _id and user, so one user can never touch another's data
const getOwnedMonitor = async (id, userId) => {
  const monitor = await Monitor.findOne({ _id: id, user: userId });
  if (!monitor) throw new AppError('Monitor not found', 404);
  return monitor;
};

exports.getOwnedMonitor = getOwnedMonitor;

exports.createMonitor = asyncHandler(async (req, res) => {
  const { name, url, intervalMinutes } = req.body;

  const count = await Monitor.countDocuments({ user: req.user._id });
  if (count >= MAX_MONITORS_PER_USER) {
    throw new AppError(`Monitor limit reached (${MAX_MONITORS_PER_USER})`, 400);
  }

  const safeUrl = await assertPublicUrl(url);
  const monitor = await Monitor.create({
    user: req.user._id,
    name,
    url: safeUrl,
    intervalMinutes,
  });

  // first check right away, in the background (the response doesn't wait for it)
  checkMonitor(monitor).catch((err) => console.error('Initial check failed:', err.message));

  res.status(201).json({ success: true, monitor });
});

exports.getMonitors = asyncHandler(async (req, res) => {
  const monitors = await Monitor.find({ user: req.user._id }).sort('-createdAt');
  res.json({ success: true, count: monitors.length, monitors });
});

exports.getMonitor = asyncHandler(async (req, res) => {
  const monitor = await getOwnedMonitor(req.params.id, req.user._id);
  res.json({ success: true, monitor });
});

exports.updateMonitor = asyncHandler(async (req, res) => {
  const monitor = await getOwnedMonitor(req.params.id, req.user._id);

  const { name, url, intervalMinutes, isActive } = req.body; // whitelist: nothing else can be set
  let urlChanged = false;

  if (name !== undefined) monitor.name = name;
  if (intervalMinutes !== undefined) monitor.intervalMinutes = intervalMinutes;
  if (isActive !== undefined) monitor.isActive = isActive;
  if (url !== undefined) {
    const safeUrl = await assertPublicUrl(url);
    if (safeUrl !== monitor.url) {
      monitor.url = safeUrl;
      monitor.status = 'unknown'; // the old result no longer applies to a new URL
      urlChanged = true;
    }
  }

  await monitor.save();

  if (urlChanged) {
    // incidents about the old URL are closed, then the new URL is checked
    await Incident.updateMany(
      { monitor: monitor._id, resolvedAt: null },
      { resolvedAt: new Date() }
    );
    if (monitor.isActive) {
      checkMonitor(monitor).catch((err) => console.error('Check failed:', err.message));
    }
  }

  res.json({ success: true, monitor });
});

exports.deleteMonitor = asyncHandler(async (req, res) => {
  const monitor = await Monitor.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });
  if (!monitor) throw new AppError('Monitor not found', 404);

  // don't leave orphaned history behind
  await Promise.all([
    CheckResult.deleteMany({ monitor: monitor._id }),
    Incident.deleteMany({ monitor: monitor._id }),
  ]);

  res.json({ success: true, message: 'Monitor deleted' });
});