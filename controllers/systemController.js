const User = require("../models/User");
const Node = require("../models/Node");

exports.backupData = async (req, res) => {
  try {
    const users = await User.find();
    const nodes = await Node.find();
    const backupData = { users, nodes, timestamp: new Date() };

    res.setHeader("Content-Type", "application/json");
    res.setHeader("Content-Disposition", "attachment; filename=backup.json");
    res.send(JSON.stringify(backupData, null, 2));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.restoreData = async (req, res) => {
  try {
    const { users, nodes } = req.body;

    console.log("--- SYSTEM RESTORE INITIATED ---");
    console.log("Status: Payload received");
    console.log("Payload Details:", {
      hasUsers: !!users,
      hasNodes: !!nodes,
      userCount: users?.length || 0,
      nodeCount: nodes?.length || 0,
    });

    if (!users || !nodes) {
      console.error("RESTORE FAILED: Missing core collections in payload");
      return res.status(400).json({
        error: "Invalid backup format. Missing core collections (users/nodes).",
      });
    }

    // 1. Clear existing data
    console.log("Step 1: Clearing existing collections...");
    const delUsers = await User.deleteMany({});
    const delNodes = await Node.deleteMany({});
    console.log("Collections cleared:", {
      users: delUsers.deletedCount,
      nodes: delNodes.deletedCount,
    });

    // 2. Import data
    let insertedUsersCount = 0;
    let insertedNodesCount = 0;

    if (users.length > 0) {
      console.log("Step 2: Inserting Users...");
      const resultUsers = await User.insertMany(users);
      insertedUsersCount = resultUsers.length;
      console.log(`Successfully restored ${insertedUsersCount} Users`);
    }

    if (nodes.length > 0) {
      console.log("Step 3: Inserting Nodes...");
      const resultNodes = await Node.insertMany(nodes);
      insertedNodesCount = resultNodes.length;
      console.log(`Successfully restored ${insertedNodesCount} Nodes`);
    }

    console.log("--- RESTORE COMPLETED SUCCESSFULLY ---");
    res.json({
      message: "Database restored successfully!",
      counts: {
        users: insertedUsersCount,
        nodes: insertedNodesCount,
      },
    });
  } catch (err) {
    console.error("!!! CRITICAL RESTORE ERROR !!!");
    console.error("Error Name:", err.name);
    console.error("Error Message:", err.message);
    if (err.errors) {
      console.error("Validation Errors:", JSON.stringify(err.errors, null, 2));
    }
    res.status(500).json({
      error: "Restoration failed at database level.",
      details: err.message,
      type: err.name,
    });
  }
};
