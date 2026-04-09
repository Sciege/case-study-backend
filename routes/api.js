const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Node = require('../models/Node');
const Achievement = require('../models/Achievement');

// CRUD for Nodes
router.post('/nodes', async (req, res) => {
  try {
    const node = new Node(req.body);
    await node.save();
    res.status(201).json(node);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/nodes', async (req, res) => {
  try {
    const nodes = await Node.find();
    res.json(nodes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/nodes/:id', async (req, res) => {
  try {
    const node = await Node.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(node);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/nodes/:id', async (req, res) => {
  try {
    await Node.findByIdAndDelete(req.params.id);
    res.status(204).send();
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Search Nodes
router.get('/nodes/search', async (req, res) => {
  const { name } = req.query;
  try {
    const nodes = await Node.find({ name: new RegExp(name, 'i') });
    res.json(nodes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Scan Logic
router.post('/scan', async (req, res) => {
  const { studentId, nodeId } = req.body;
  if (!studentId || !nodeId) {
    return res.status(400).json({ error: 'Missing studentId or nodeId' });
  }

  try {
    const node = await Node.findOne({ nodeId });
    if (!node) return res.status(404).json({ error: 'Node not found' });

    let user = await User.findOne({ studentId });
    if (!user) {
      user = new User({ studentId });
    }

    // Check if user has already scanned this node
    const alreadyScanned = user.scanHistory.some(s => s.nodeId === node.nodeId);
    if (alreadyScanned) {
      return res.status(400).json({ error: 'You have already scanned this node!' });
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
      points: pointDelta
    });

    // --- NEW: ACHIEVEMENT UNLOCK LOGIC ---
    const newAchievements = [];
    const allAchievements = await Achievement.find();

    // 1. Explorer Achievement (5 nodes)
    const explorerBadge = allAchievements.find(a => a.criteria === 'visit_5');
    if (explorerBadge && !user.achievements.includes(explorerBadge._id) && user.scanHistory.length >= 5) {
      user.achievements.push(explorerBadge._id);
      user.totalScore += explorerBadge.pointsReward;
      newAchievements.push(explorerBadge.name);
    }

    // 2. Early Bird Achievement (Before 8 AM)
    const earlyBirdBadge = allAchievements.find(a => a.criteria === 'early_scan');
    const hour = new Date().getHours();
    if (earlyBirdBadge && !user.achievements.includes(earlyBirdBadge._id) && hour < 8) {
      user.achievements.push(earlyBirdBadge._id);
      user.totalScore += earlyBirdBadge.pointsReward;
      newAchievements.push(earlyBirdBadge.name);
    }

    await user.save();
    res.json({ 
      message: 'Scanned Successfully!', 
      pointDelta, 
      totalScore: user.totalScore,
      unlockedAchievements: newAchievements 
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get User Details
router.get('/user/:studentId', async (req, res) => {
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
});

// JSON Backup
router.get('/backup', async (req, res) => {
  try {
    const users = await User.find();
    const nodes = await Node.find();
    const achievements = await Achievement.find();
    const backupData = { users, nodes, achievements, timestamp: new Date() };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename=backup.json');
    res.send(JSON.stringify(backupData, null, 2));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// JSON Restore (REPLACE mode)
router.post('/restore', async (req, res) => {
  try {
    const { users, nodes, achievements } = req.body;

    console.log('--- SYSTEM RESTORE REQUESTED ---');
    console.log('Payload Details:', {
      hasUsers: !!users,
      hasNodes: !!nodes,
      hasAchievements: !!achievements,
      userCount: users?.length || 0,
      nodeCount: nodes?.length || 0,
      achievementCount: achievements?.length || 0
    });

    if (!users || !nodes) {
      return res.status(400).json({ error: 'Invalid backup format. Missing core collections (users/nodes).' });
    }

    // Clear existing data
    await User.deleteMany({});
    await Node.deleteMany({});
    await Achievement.deleteMany({});

    // Import data
    let insertedUsers = 0;
    let insertedNodes = 0;
    let insertedAchievements = 0;

    if (users.length > 0) {
      const res = await User.insertMany(users);
      insertedUsers = res.length;
      console.log(`Restored ${insertedUsers} Users`);
    }
    
    if (nodes.length > 0) {
      const res = await Node.insertMany(nodes);
      insertedNodes = res.length;
      console.log(`Restored ${insertedNodes} Nodes`);
    }
    
    // Compatibility: Only insert if achievements exist in the backup
    if (achievements && achievements.length > 0) {
      const res = await Achievement.insertMany(achievements);
      insertedAchievements = res.length;
      console.log(`Restored ${insertedAchievements} Achievements`);
    }

    res.json({ 
      message: 'Database restored successfully!', 
      counts: { 
        users: insertedUsers, 
        nodes: insertedNodes, 
        achievements: insertedAchievements 
      } 
    });
  } catch (err) {
    console.error('RESTORE ERROR:', err);
    res.status(500).json({ error: err.message });
  }
});

// Get Leaderboard
router.get('/leaderboard', async (req, res) => {
  try {
    const users = await User.find({}, 'studentId totalScore')
      .sort({ totalScore: -1 })
      .limit(100);
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get All Users (Admin)
router.get('/users', async (req, res) => {
  try {
    const users = await User.find().sort({ studentId: 1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update User Points (Admin)
router.put('/users/:studentId', async (req, res) => {
  const { totalScore } = req.body;
  if (totalScore === undefined || totalScore < 0) {
    return res.status(400).json({ error: 'Invalid score' });
  }
  try {
    const user = await User.findOneAndUpdate(
      { studentId: req.params.studentId },
      { totalScore },
      { new: true }
    );
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete User (Admin)
router.delete('/users/:studentId', async (req, res) => {
  try {
    const { studentId } = req.params;
    console.log('--- DELETE REQUEST RECEIVED ---');
    console.log('Target Student ID:', studentId);

    const result = await User.findOneAndDelete({ studentId: studentId });
    
    if (!result) {
      console.log('Result: User not found');
      return res.status(404).json({ error: 'User not found' });
    }

    console.log('Result: Success');
    res.status(200).json({ message: 'User deleted successfully' });
  } catch (err) {
    console.error('CRITICAL DELETE ERROR:', err);
    res.status(500).json({ error: err.message });
  }
});

// --- AGGREGATION QUERIES (Activity Requirements) ---

/**
 * 1. Node Popularity Stats
 * Uses $unwind and $group to count total scans per node
 */
router.get('/analytics/node-stats', async (req, res) => {
  try {
    const stats = await User.aggregate([
      { $unwind: "$scanHistory" },
      {
        $group: {
          _id: "$scanHistory.nodeId",
          nodeName: { $first: "$scanHistory.nodeName" },
          totalScans: { $sum: 1 },
          averagePointsAwarded: { $avg: "$scanHistory.points" }
        }
      },
      { $sort: { totalScans: -1 } }
    ]);
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * 2. Point Distribution Analysis
 * Uses $bucket or $group to see how many users fall into score ranges
 */
router.get('/analytics/user-stats', async (req, res) => {
  try {
    const stats = await User.aggregate([
      {
        $group: {
          _id: null,
          avgScore: { $avg: "$totalScore" },
          maxScore: { $max: "$totalScore" },
          minScore: { $min: "$totalScore" },
          totalUsers: { $sum: 1 }
        }
      }
    ]);
    res.json(stats[0] || {});
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * 3. Daily Activity Timeline
 * Groups scans by date to see peak participation times
 */
router.get('/analytics/daily-activity', async (req, res) => {
  try {
    const activity = await User.aggregate([
      { $unwind: "$scanHistory" },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$scanHistory.timestamp" } },
          scanCount: { $sum: 1 }
        }
      },
      { $sort: { "_id": 1 } }
    ]);
    res.json(activity);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Achievement CRUD (to satisfy 3rd collection requirement)
router.get('/achievements', async (req, res) => {
  try {
    const achievements = await Achievement.find();
    res.json(achievements);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

