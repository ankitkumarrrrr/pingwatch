const cron = require('node-cron');
const Monitor = require('../models/Monitor');
const { checkMonitor } = require('./checker');

const BATCH_SIZE = 10;
const TOLERANCE_MS = 10000; // lastCheckedAt is set a few seconds after the tick starts
let running = false;

const isDue = (monitor, now) =>
  !monitor.lastCheckedAt ||
  now - monitor.lastCheckedAt >= monitor.intervalMinutes * 60 * 1000 - TOLERANCE_MS;

const runDueChecks = async () => {
  if (running) return; // skip this tick if the previous one is still going
  running = true;
  try {
    const now = Date.now();
    const monitors = await Monitor.find({ isActive: true });
    const due = monitors.filter((m) => isDue(m, now));

    // run at most 10 checks at the same time
    for (let i = 0; i < due.length; i += BATCH_SIZE) {
      const results = await Promise.allSettled(
        due.slice(i, i + BATCH_SIZE).map(checkMonitor)
      );
      results.forEach((r) => {
        if (r.status === 'rejected') console.error('Check failed:', r.reason?.message);
      });
    }
  } catch (err) {
    console.error('Scheduler error:', err.message);
  } finally {
    running = false;
  }
};

const startScheduler = () => {
  cron.schedule('* * * * *', runDueChecks); // wakes up every minute
  console.log('Scheduler started (checks run every minute)');
};

module.exports = { startScheduler, runDueChecks };