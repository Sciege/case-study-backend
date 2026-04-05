const mongoose = require("mongoose");

const NodeSchema = new mongoose.Schema({
  nodeId: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  rules: {
    type: Map,
    //of is value ex: "gym" : 1
    //1 is of here
    //key is "gym"
    of: Number, // Map of previousNodeId -> pointDelta
    default: {},
  },
  basePoints: { type: Number, default: 10 },
});

module.exports = mongoose.model("Node", NodeSchema);
