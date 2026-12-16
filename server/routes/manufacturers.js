const express = require('express');
const ManufacturerProfile = require('../models/ManufacturerProfile');
const { protect, requireRole } = require('../middleware/auth');
const { slug, slugList } = require('../utils/normalize');

const router = express.Router();
router.use(protect);

router.get('/me', requireRole('manufacturer'), async (req, res, next) => {
  try {
    res.json({ profile: await ManufacturerProfile.findOne({ user: req.user._id }) });
  } catch (err) { next(err); }
});

router.put('/me', requireRole('manufacturer'), async (req, res, next) => {
  try {
    const { description, machines, capacityPerDay, availableFrom, availableTo, location } = req.body;
    const processes = slugList(req.body.processes);
    const materials = slugList(req.body.materials);

    if (!processes.length || !materials.length)
      return res.status(400).json({ message: 'Add at least one process and one material' });
    if (!(Number(capacityPerDay) >= 1))
      return res.status(400).json({ message: 'Capacity per day must be at least 1' });
    if (!availableFrom || !availableTo || location?.lat == null || location?.lng == null || location.lat === '' || location.lng === '')
      return res.status(400).json({ message: 'Available dates and a location (lat, lng) are required' });
    if (new Date(availableTo) < new Date(availableFrom))
      return res.status(400).json({ message: 'Available-until date must be after the available-from date' });

    const cleanMachines = (Array.isArray(machines) ? machines : [])
      .filter((m) => m && m.name)
      .map((m) => ({ name: String(m.name).trim(), process: slug(m.process) }));

    const profile = await ManufacturerProfile.findOneAndUpdate(
      { user: req.user._id },
      { user: req.user._id, description, machines: cleanMachines, processes, materials,
        capacityPerDay: Number(capacityPerDay), availableFrom, availableTo, location },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
    res.json({ profile });
  } catch (err) { next(err); }
});

module.exports = router;
