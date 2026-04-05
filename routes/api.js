const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Node = require('../models/Node');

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

    await user.save();
    res.json({ message: 'Scanned Successfully!', pointDelta, totalScore: user.totalScore });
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
    const backupData = { users, nodes, timestamp: new Date() };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename=backup.json');
    res.send(JSON.stringify(backupData, null, 2));
  } catch (err) {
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

module.exports = router;

