const mongoose = require('mongoose');

const requirementSchema = new mongoose.Schema({
  business: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title:    { type: String, required: true, trim: true },
  description: String,
  process:  { type: String, required: true, lowercase: true, trim: true },
  material: { type: String, required: true, lowercase: true, trim: true },
  quantity: { type: Number, required: true, min: 1 },
  deadline: { type: Date, required: true },
  location: {
    address: String,
    city: String,
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
  },
  status: { type: String, enum: ['open', 'matched', 'closed'], default: 'open' },
}, { timestamps: true });

module.exports = mongoose.model('Requirement', requirementSchema);
