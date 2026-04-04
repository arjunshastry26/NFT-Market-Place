const mongoose = require("mongoose");

const userTrustSchema = new mongoose.Schema(
  {
    wallet: { type: String, unique: true, index: true },
    trustScore: { type: Number, default: 50 }
  },
  { timestamps: true }
);

module.exports = mongoose.model("UserTrust", userTrustSchema);
