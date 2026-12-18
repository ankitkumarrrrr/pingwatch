const Monitor = require('../models/Monitor');
const CheckResult = require('../models/CheckResult');
const Incident = require('../models/Incident');
const { assertPublicUrl } = require('../utils/ssrf');

const TIMEOUT_MS = 10000;

// Does one HTTP request and returns a plain result object. It never throws.
const performCheck = async (url) => {
  const started = Date.now();
  try {
    // Re-validate before EVERY check, not just when the monitor was created
    const safeUrl = await assertPublicUrl(url);
    const res = await fetch(safeUrl, {
      method: 'GET',
      redirect: 'manual', // never follow redirects (they could point to internal hosts)
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { 'User-Agent': 'PingWatch/1.0' },
    });
    await res.body?.cancel(); // we only need the status, so drop the body
    return {
      isUp: res.status < 400, // 2xx and 3xx count as up
      statusCode: res.status,
      responseTime: Date.now() - started,
      error: null,
    };
  } catch (err) {
    return {
      isUp: false,
      statusCode: null,
      responseTime: Date.now() - started,
      error: err.name === 'TimeoutError' ? 'Request timed out' : err.cause?.code || err.message,
    };
  }
};

// Checks one monitor, stores the result, and opens or closes incidents
const checkMonitor = async (monitor) => {
  const result = await performCheck(monitor.url);
  const now = new Date();

  await CheckResult.create({ monitor: monitor._id, ...result, checkedAt: now });

  const wasDown = monitor.status === 'down';

  if (!result.isUp && !wasDown) {
    await Incident.create({
      monitor: monitor._id,
      startedAt: now,
      reason: result.error || `HTTP ${result.statusCode}`,
    });
  } else if (result.isUp && wasDown) {
    await Incident.findOneAndUpdate(
      { monitor: monitor._id, resolvedAt: null },
      { resolvedAt: now },
      { sort: { startedAt: -1 } }
    );
  }

  // updateOne changes only these fields, so it can't overwrite an edit the user
  // made while the check was running (save() would write the whole document back)
  await Monitor.updateOne(
    { _id: monitor._id },
    {
      status: result.isUp ? 'up' : 'down',
      lastCheckedAt: now,
      lastResponseTime: result.responseTime,
      lastStatusCode: result.statusCode,
    }
  );

  console.log(`[check] ${monitor.name} -> ${result.isUp ? 'UP' : 'DOWN'} (${result.responseTime}ms)`);
};

module.exports = { checkMonitor, performCheck };