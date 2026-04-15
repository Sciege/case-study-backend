const User = require("../models/User");

exports.getUser = async (req, res) => {
  try {
    let user = await User.findOne({ studentId: req.params.studentId });
    if (!user) {
      user = new User({ studentId: req.params.studentId });
      await user.save();
    }
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getLeaderboard = async (req, res) => {
  try {
    const users = await User.find({}, "studentId totalScore")
      .sort({ totalScore: -1 })
      .limit(100);
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find().sort({ studentId: 1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateUserPoints = async (req, res) => {
  const { totalScore } = req.body;
  if (totalScore === undefined || totalScore < 0) {
    return res.status(400).json({ error: "Invalid score" });
  }
  try {
    const user = await User.findOneAndUpdate(
      { studentId: req.params.studentId },
      { totalScore },
      { new: true },
    );
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json(user);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    const { studentId } = req.params;
    console.log("--- DELETE REQUEST RECEIVED ---");
    console.log("Target Student ID:", studentId);

    const result = await User.findOneAndDelete({ studentId: studentId });

    if (!result) {
      console.log("Result: User not found");
      return res.status(404).json({ error: "User not found" });
    }

    console.log("Result: Success");
    res.status(200).json({ message: "User deleted successfully" });
  } catch (err) {
    console.error("CRITICAL DELETE ERROR:", err);
    res.status(500).json({ error: err.message });
  }
};
