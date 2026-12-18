const mongoose = require('mongoose');

const monitorSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [60, 'Name cannot exceed 60 characters'],
    },
    url: {
      type: String,
      required: [true, 'URL is required'],
      trim: true,
      maxlength: [2048, 'URL is too long'],
    },
    intervalMinutes: {
      type: Number,
      enum: { values: [1, 5, 10], message: 'Interval must be 1, 5 or 10 minutes' },
      default: 5,
    },
    isActive: { type: Boolean, default: true },

    // latest check result, filled in by the checker in Step 4
    status: { type: String, enum: ['up', 'down', 'unknown'], default: 'unknown' },
    lastCheckedAt: Date,
    lastResponseTime: Number,
    lastStatusCode: Number,
  },
  { timestamps: true }
);

// fast "list my monitors, newest first"
monitorSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Monitor', monitorSchema);