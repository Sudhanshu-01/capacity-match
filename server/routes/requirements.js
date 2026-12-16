const express = require('express');
const Requirement = require('../models/Requirement');
const ManufacturerProfile = require('../models/ManufacturerProfile');
const { matchRequirement } = require('../services/matcher');
const ProductionRequest = require('../models/ProductionRequest');
const { protect, requireRole } = require('../middleware/auth');
const { slug } = require('../utils/normalize');

const router = express.Router();
router.use(protect, requireRole('business'));

// Create a requirement
router.post('/', async (req, res, next) => {
  try {
    const { title, description, quantity, deadline, location } = req.body;
    const process = slug(req.body.process);
    const material = slug(req.body.material);
    if (!title || !process || !material || !quantity || !deadline || location?.lat == null || location?.lng == null || location.lat === '' || location.lng === '')
      return res.status(400).json({ message: 'Title, process, material, quantity, deadline and a location are required' });
    if (!Number.isInteger(Number(quantity)) || Number(quantity) < 1)
      return res.status(400).json({ message: 'Quantity must be a whole number of at least 1' });
    if (isNaN(new Date(deadline)) || new Date(deadline) < new Date())
      return res.status(400).json({ message: 'Deadline must be a valid date in the future' });

    const requirement = await Requirement.create({
      business: req.user._id, title, description, process, material, quantity: Number(quantity), deadline, location,
    });
    res.status(201).json({ requirement });
  } catch (err) { next(err); }
});

// List my requirements
router.get('/', async (req, res, next) => {
  try {
    const requirements = await Requirement.find({ business: req.user._id }).sort('-createdAt');
    res.json({ requirements });
  } catch (err) { next(err); }
});

// Get one requirement
router.get('/:id', async (req, res, next) => {
  try {
    const requirement = await Requirement.findOne({ _id: req.params.id, business: req.user._id });
    if (!requirement) return res.status(404).json({ message: 'Requirement not found' });
    res.json({ requirement });
  } catch (err) { next(err); }
});

// Run the matching engine for a requirement
router.get('/:id/matches', async (req, res, next) => {
  try {
    const requirement = await Requirement.findOne({ _id: req.params.id, business: req.user._id });
    if (!requirement) return res.status(404).json({ message: 'Requirement not found' });

    const profiles = await ManufacturerProfile.find().populate('user', 'name company email phone');
    const matches = matchRequirement(requirement, profiles.filter((p) => p.user)).map(({ profile, result }) => ({
      manufacturerId: profile.user._id,
      company: profile.user.company,
      contact: { name: profile.user.name, email: profile.user.email, phone: profile.user.phone },
      description: profile.description,
      processes: profile.processes,
      materials: profile.materials,
      capacityPerDay: profile.capacityPerDay,
      city: profile.location.city,
      ...result,
    }));
    res.json({ count: matches.length, matches });
  } catch (err) { next(err); }
});

// Close a requirement
router.patch('/:id/close', async (req, res, next) => {
  try {
    const requirement = await Requirement.findOneAndUpdate(
      { _id: req.params.id, business: req.user._id }, { status: 'closed' }, { new: true });
    if (!requirement) return res.status(404).json({ message: 'Requirement not found' });
    await ProductionRequest.updateMany({ requirement: requirement._id, status: 'pending' }, { status: 'cancelled' });
    res.json({ requirement });
  } catch (err) { next(err); }
});

module.exports = router;
