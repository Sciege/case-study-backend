const express = require("express");
const router = express.Router();

// Import controllers
const nodeController = require("../controllers/nodeController");
const userController = require("../controllers/userController");
const scanController = require("../controllers/scanController");
const systemController = require("../controllers/systemController");
const analyticsController = require("../controllers/analyticsController");

// CRUD for Nodes
router.post("/nodes", nodeController.createNode);
router.get("/nodes", nodeController.getNodes);
router.put("/nodes/:id", nodeController.updateNode);
router.delete("/nodes/:id", nodeController.deleteNode);

// Search Nodes
router.get("/nodes/search", nodeController.searchNodes);

// Scan Logic
router.post("/scan", scanController.processScan);

// User Management
router.get("/user/:studentId", userController.getUser);
router.get("/leaderboard", userController.getLeaderboard);
router.get("/users", userController.getAllUsers);
router.put("/users/:studentId", userController.updateUserPoints);
router.delete("/users/:studentId", userController.deleteUser);

// System Management (Backup & Restore)
router.get("/backup", systemController.backupData);
router.post("/restore", systemController.restoreData);

// Analytics
router.get("/analytics/node-stats", analyticsController.getNodeStats);
router.get("/analytics/user-stats", analyticsController.getUserStats);
router.get("/analytics/daily-activity", analyticsController.getDailyActivity);

module.exports = router;
