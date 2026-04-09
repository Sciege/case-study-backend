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
  scanHistory: [ScanHistorySchema]
});

module.exports = mongoose.model('User', UserSchema);
