const User = require("../models/User");

exports.getNodeStats = async (req, res) => {
  try {
    const stats = await User.aggregate([
      { $unwind: "$scanHistory" },
      {
        $group: {
          _id: "$scanHistory.nodeId",
          nodeName: { $first: "$scanHistory.nodeName" },
          totalScans: { $sum: 1 },
          averagePointsAwarded: { $avg: "$scanHistory.points" },
        },
      },
      { $sort: { totalScans: -1 } },
    ]);
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getUserStats = async (req, res) => {
  try {
    const stats = await User.aggregate([
      {
        $group: {
          _id: null,
          avgScore: { $avg: "$totalScore" },
          maxScore: { $max: "$totalScore" },
          minScore: { $min: "$totalScore" },
          totalUsers: { $sum: 1 },
        },
      },
    ]);
    res.json(stats[0] || {});
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getDailyActivity = async (req, res) => {
  try {
    const activity = await User.aggregate([
      { $unwind: "$scanHistory" },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$scanHistory.timestamp",
            },
          },
          scanCount: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);
    res.json(activity);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
