const express = require('express');
const ProductionRequest = require('../models/ProductionRequest');
const Requirement = require('../models/Requirement');
const ManufacturerProfile = require('../models/ManufacturerProfile');
const { evaluate } = require('../services/matcher');
const { protect, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

// Business sends a request to a matched manufacturer
router.post('/', requireRole('business'), async (req, res, next) => {
  try {
    const { requirementId, manufacturerId, message } = req.body;
    const requirement = await Requirement.findOne({ _id: requirementId, business: req.user._id });
    if (!requirement) return res.status(404).json({ message: 'Requirement not found' });
    if (requirement.status !== 'open') return res.status(400).json({ message: 'This requirement is no longer open for requests' });

    const profile = await ManufacturerProfile.findOne({ user: manufacturerId });
    if (!profile) return res.status(404).json({ message: 'Manufacturer not found' });

    // re-check server-side so a request can't be forced for an ineligible manufacturer
    const result = evaluate(requirement, profile);
    if (!result.eligible) return res.status(400).json({ message: 'Manufacturer is not a valid match', reasons: result.reasons });

    const request = await ProductionRequest.create({
      requirement: requirement._id, business: req.user._id,
      manufacturer: manufacturerId, matchScore: result.score, message,
    });
    res.status(201).json({ request });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: 'Request already sent to this manufacturer' });
    next(err);
  }
});

// List my requests (works for both roles)
router.get('/', async (req, res, next) => {
  try {
    const filter = req.user.role === 'business' ? { business: req.user._id } : { manufacturer: req.user._id };
    const requests = await ProductionRequest.find(filter)
      .populate('requirement', 'title process material quantity deadline location')
      .populate('business', 'name company email phone')
      .populate('manufacturer', 'name company email phone')
      .sort('-createdAt');
    res.json({ requests });
  } catch (err) { next(err); }
});

// Manufacturer accepts or rejects
router.patch('/:id/respond', requireRole('manufacturer'), async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['accepted', 'rejected'].includes(status))
      return res.status(400).json({ message: "status must be 'accepted' or 'rejected'" });

    const request = await ProductionRequest.findOne({ _id: req.params.id, manufacturer: req.user._id });
    if (!request) return res.status(404).json({ message: 'Request not found' });
    if (request.status !== 'pending') return res.status(400).json({ message: 'Request already answered' });

    const requirement = await Requirement.findById(request.requirement);
    if (!requirement || requirement.status !== 'open') {
      request.status = 'cancelled';
      await request.save();
      return res.status(400).json({ message: 'This requirement is no longer open, so the request was cancelled' });
    }

    request.status = status;
    await request.save();
    if (status === 'accepted') {
      requirement.status = 'matched';
      await requirement.save();
      // the job is taken: withdraw the business's other pending requests for it
      await ProductionRequest.updateMany(
        { requirement: requirement._id, _id: { $ne: request._id }, status: 'pending' },
        { status: 'cancelled' }
      );
    }
    res.json({ request });
  } catch (err) { next(err); }
});

module.exports = router;
