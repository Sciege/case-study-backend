const mongoose = require('mongoose');

const AchievementSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, required: true },
  criteria: {
    type: String, // e.g., "visit_5_nodes"
    required: true
  },
  pointsReward: { type: Number, default: 50 },
  icon: { type: String, default: 'trophy' }
});

module.exports = mongoose.model('Achievement', AchievementSchema);
