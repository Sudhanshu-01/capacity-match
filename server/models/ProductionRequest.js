const mongoose = require('mongoose');

const requestSchema = new mongoose.Schema({
  requirement:  { type: mongoose.Schema.Types.ObjectId, ref: 'Requirement', required: true },
  business:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  manufacturer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  matchScore:   Number,
  message:      String,
  status: { type: String, enum: ['pending', 'accepted', 'rejected', 'cancelled'], default: 'pending' },
}, { timestamps: true });

requestSchema.index({ requirement: 1, manufacturer: 1 }, { unique: true });

module.exports = mongoose.model('ProductionRequest', requestSchema);
