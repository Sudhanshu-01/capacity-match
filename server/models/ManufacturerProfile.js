const mongoose = require('mongoose');

const profileSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  description: String,
  machines: [{ name: String, process: String }],
  processes: [{ type: String, lowercase: true, trim: true }],   // e.g. cnc, 3d-printing
  materials: [{ type: String, lowercase: true, trim: true }],   // e.g. aluminium, abs
  capacityPerDay: { type: Number, required: true, min: 1 },     // units per day
  availableFrom: { type: Date, required: true },
  availableTo:   { type: Date, required: true },
  location: {
    address: String,
    city: String,
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
  },
}, { timestamps: true });

module.exports = mongoose.model('ManufacturerProfile', profileSchema);
