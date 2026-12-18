const mongoose = require('mongoose');

const checkResultSchema = new mongoose.Schema({
  monitor: { type: mongoose.Schema.Types.ObjectId, ref: 'Monitor', required: true },
  isUp: { type: Boolean, required: true },
  statusCode: Number,
  responseTime: Number, // milliseconds
  error: String,
  // TTL index: MongoDB deletes each check automatically after 30 days
  checkedAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 * 30 },
});

checkResultSchema.index({ monitor: 1, checkedAt: -1 });

module.exports = mongoose.model('CheckResult', checkResultSchema);