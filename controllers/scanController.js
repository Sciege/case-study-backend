const User = require("../models/User");
const Node = require("../models/Node");

exports.processScan = async (req, res) => {
  const { studentId, nodeId } = req.body;
  if (!studentId || !nodeId) {
    return res.status(400).json({ error: "Missing studentId or nodeId" });
  }

  try {
    const node = await Node.findOne({ nodeId });
    if (!node) return res.status(404).json({ error: "Node not found" });

    let user = await User.findOne({ studentId });
    if (!user) {
      user = new User({ studentId });
    }

    // Check if user has already scanned this node
    const alreadyScanned = user.scanHistory.some(
      (s) => s.nodeId === node.nodeId,
    );
    if (alreadyScanned) {
      return res
        .status(400)
        .json({ error: "You have already scanned this node!" });
    }

    const lastScan = user.scanHistory[user.scanHistory.length - 1];
    let pointDelta = node.basePoints;

    if (lastScan && node.rules) {
      const bonus = node.rules.get(lastScan.nodeId) || 0;
      pointDelta += bonus;
    }

    user.totalScore += pointDelta;
    user.scanHistory.push({
      nodeId: node.nodeId,
      nodeName: node.name,
      points: pointDelta,
    });

    await user.save();
    res.json({
      message: "Scanned Successfully!",
      pointDelta,
      totalScore: user.totalScore,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
