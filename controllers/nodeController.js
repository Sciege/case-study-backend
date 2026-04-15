const Node = require("../models/Node");

exports.createNode = async (req, res) => {
  try {
    const node = new Node(req.body);
    await node.save();
    res.status(201).json(node);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.getNodes = async (req, res) => {
  try {
    const nodes = await Node.find();
    res.json(nodes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateNode = async (req, res) => {
  try {
    const node = await Node.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    });
    res.json(node);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.deleteNode = async (req, res) => {
  try {
    await Node.findByIdAndDelete(req.params.id);
    res.status(204).send();
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.searchNodes = async (req, res) => {
  const { name } = req.query;
  try {
    const nodes = await Node.find({ name: new RegExp(name, "i") });
    res.json(nodes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
