const mongoose = require('mongoose');

const ScanHistorySchema = new mongoose.Schema({
  nodeId: { type: String, required: true },
  nodeName: String,
  points: { type: Number, required: true },
  timestamp: { type: Date, default: Date.now }
});

const UserSchema = new mongoose.Schema({
  studentId: { type: String, required: true, unique: true },
  totalScore: { type: Number, default: 0 },
  scanHistory: [ScanHistorySchema],
  achievements: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Achievement' }]
});

module.exports = mongoose.model('User', UserSchema);
