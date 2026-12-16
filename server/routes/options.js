const express = require('express');
const ManufacturerProfile = require('../models/ManufacturerProfile');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Processes/materials that manufacturers have actually listed, so every user sees the same vocabulary
router.get('/', protect, async (req, res, next) => {
  try {
    const [processes, materials] = await Promise.all([
      ManufacturerProfile.distinct('processes'),
      ManufacturerProfile.distinct('materials'),
    ]);
    res.json({ processes: processes.sort(), materials: materials.sort() });
  } catch (err) { next(err); }
});

module.exports = router;
