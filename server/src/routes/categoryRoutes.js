const express = require('express');
const Category = require('../models/Category');
const Gadget = require('../models/Gadget');
const { protect, requireAdmin } = require('../middleware/auth');

const router = express.Router();

function toSlug(name) {
  return String(name)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

// GET /api/categories
router.get('/', async (req, res) => {
  try {
    const includeInactive = req.query.includeInactive === 'true';
    const filter = includeInactive ? {} : { isActive: true };
    const categories = await Category.find(filter).sort({ sortOrder: 1, name: 1 }).lean();

    const counts = await Gadget.aggregate([
      { $match: { status: 'available', approvalStatus: 'approved' } },
      { $group: { _id: '$category', count: { $sum: 1 } } }
    ]);
    const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

    const enriched = categories.map((cat) => ({
      ...cat,
      gadgetCount: countMap.get(String(cat._id)) || 0
    }));

    res.json({ categories: enriched });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/categories (Admin)
router.post('/', protect, requireAdmin, async (req, res) => {
  try {
    const { name, description = '', icon = 'Cpu', sortOrder = 0 } = req.body;
    if (!name) {
      return res.status(400).json({ message: 'Category name is required.' });
    }
    const slug = toSlug(name);
    const exists = await Category.findOne({ $or: [{ name: name.trim() }, { slug }] });
    if (exists) {
      return res.status(409).json({ message: 'Category already exists.' });
    }

    const category = await Category.create({
      name: name.trim(),
      slug,
      description: String(description).trim(),
      icon,
      sortOrder: Number(sortOrder) || 0
    });
    res.status(201).json({ category, message: 'Category created.' });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT /api/categories/:id (Admin)
router.put('/:id', protect, requireAdmin, async (req, res) => {
  try {
    const { name, description, icon, isActive, sortOrder } = req.body;
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ message: 'Category not found.' });
    }

    if (name) {
      category.name = String(name).trim();
      category.slug = toSlug(name);
    }
    if (description !== undefined) category.description = String(description).trim();
    if (icon) category.icon = icon;
    if (isActive !== undefined) category.isActive = Boolean(isActive);
    if (sortOrder !== undefined) category.sortOrder = Number(sortOrder);

    await category.save();
    res.json({ category, message: 'Category updated.' });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE /api/categories/:id (Admin)
router.delete('/:id', protect, requireAdmin, async (req, res) => {
  try {
    const count = await Gadget.countDocuments({ category: req.params.id });
    if (count > 0) {
      return res.status(400).json({
        message: `Cannot delete category with ${count} existing gadgets. Disable it instead.`
      });
    }
    await Category.findByIdAndDelete(req.params.id);
    res.json({ message: 'Category deleted.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
