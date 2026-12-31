const express = require('express');
const Gadget = require('../models/Gadget');
const Category = require('../models/Category');
const User = require('../models/User');
const { protect, optionalAuth } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const { createNotification } = require('../utils/notify');

const router = express.Router();

// GET /api/gadgets/meta/universities
router.get('/meta/universities', async (_req, res) => {
  try {
    const universities = await Gadget.distinct('university', { approvalStatus: 'approved' });
    res.json({ universities: universities.filter(Boolean).sort() });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/gadgets/my-listings
router.get('/my-listings', protect, async (req, res) => {
  try {
    const gadgets = await Gadget.find({ seller: req.user._id })
      .populate('category', 'name slug icon')
      .sort({ createdAt: -1 });
    res.json({ gadgets });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/gadgets
router.get('/', optionalAuth, async (req, res) => {
  try {
    const {
      search,
      category,
      minPrice,
      maxPrice,
      condition,
      university,
      listingType,
      exchangeAvailable,
      featured,
      sort = 'newest',
      page = 1,
      limit = 24
    } = req.query;

    const query = {
      approvalStatus: 'approved',
      status: 'available'
    };

    if (search && String(search).trim()) {
      const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [
        { title: regex },
        { brand: regex },
        { model: regex },
        { description: regex },
        { categoryName: regex }
      ];
    }

    if (category && category !== 'all') {
      const isObjectId = /^[0-9a-fA-F]{24}$/.test(String(category));
      if (isObjectId) {
        query.category = category;
      } else {
        query.categoryName = new RegExp(`^${String(category).trim()}$`, 'i');
      }
    }

    if (minPrice !== undefined && minPrice !== '') {
      query.price = { ...(query.price || {}), $gte: Number(minPrice) };
    }
    if (maxPrice !== undefined && maxPrice !== '') {
      query.price = { ...(query.price || {}), $lte: Number(maxPrice) };
    }
    if (condition && condition !== 'all') {
      query.condition = condition;
    }
    if (university && university !== 'all') {
      query.university = new RegExp(String(university).trim(), 'i');
    }
    if (listingType && listingType !== 'all') {
      query.listingType = listingType;
    }
    if (exchangeAvailable === 'true') {
      query.exchangeAvailable = true;
    }
    if (featured === 'true') {
      query.isFeatured = true;
    }

    let sortObj = { createdAt: -1 };
    if (sort === 'price_asc') sortObj = { price: 1, createdAt: -1 };
    else if (sort === 'price_desc') sortObj = { price: -1, createdAt: -1 };
    else if (sort === 'popular') sortObj = { views: -1, createdAt: -1 };
    else if (sort === 'oldest') sortObj = { createdAt: 1 };

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(60, Math.max(1, Number(limit) || 24));
    const skip = (pageNum - 1) * limitNum;

    const [gadgets, total] = await Promise.all([
      Gadget.find(query)
        .populate('seller', 'fullName university department isVerifiedStudent profilePicture studentId')
        .populate('category', 'name slug icon')
        .sort(sortObj)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Gadget.countDocuments(query)
    ]);

    res.json({
      gadgets,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum)
      }
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/gadgets/:id
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const gadget = await Gadget.findById(req.params.id)
      .populate('seller', 'fullName university department phone email isVerifiedStudent isEmailVerified profilePicture studentId createdAt')
      .populate('category', 'name slug icon');

    if (!gadget) {
      return res.status(404).json({ message: 'Gadget not found.' });
    }

    const isOwner = req.user && String(req.user._id) === String(gadget.seller._id);
    const isAdmin = req.user && req.user.role === 'admin';
    if (gadget.approvalStatus !== 'approved' && !isOwner && !isAdmin) {
      return res.status(403).json({ message: 'This listing is currently awaiting moderation.' });
    }

    if (!isOwner) {
      gadget.views += 1;
      await Gadget.updateOne({ _id: gadget._id }, { $inc: { views: 1 } });
    }

    const related = await Gadget.find({
      _id: { $ne: gadget._id },
      category: gadget.category?._id || gadget.category,
      status: 'available',
      approvalStatus: 'approved'
    })
      .populate('seller', 'fullName university isVerifiedStudent profilePicture')
      .limit(4)
      .lean();

    res.json({ gadget, related });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/gadgets
router.post('/', protect, upload.array('images', 6), async (req, res) => {
  try {
    const {
      title,
      category,
      brand,
      model,
      price,
      originalPrice,
      condition,
      listingType,
      description,
      university,
      exchangeAvailable,
      exchangePreference,
      contactInfo,
      expiryDays = 60,
      imageUrls
    } = req.body;

    if (!title || !category || !brand || !model || !condition || !description || !contactInfo) {
      return res.status(400).json({ message: 'Please fill in all required gadget fields.' });
    }

    let categoryDoc = null;
    if (/^[0-9a-fA-F]{24}$/.test(String(category))) {
      categoryDoc = await Category.findById(category);
    } else {
      categoryDoc = await Category.findOne({ name: new RegExp(`^${String(category).trim()}$`, 'i') });
    }
    if (!categoryDoc) {
      return res.status(400).json({ message: 'Selected category is invalid.' });
    }

    const uploadedPaths = (req.files || []).map((file) => `/uploads/${file.filename}`);
    let parsedUrls = [];
    if (imageUrls) {
      try {
        parsedUrls = Array.isArray(imageUrls) ? imageUrls : JSON.parse(imageUrls);
      } catch {
        parsedUrls = String(imageUrls)
          .split(',')
          .map((u) => u.trim())
          .filter(Boolean);
      }
    }
    const images = [...uploadedPaths, ...parsedUrls].slice(0, 6);

    const parsedType = ['sell', 'exchange', 'donate'].includes(listingType) ? listingType : 'sell';
    const numericPrice = parsedType === 'donate' ? 0 : Math.max(0, Number(price) || 0);
    const days = Math.min(180, Math.max(7, Number(expiryDays) || 60));

    const gadget = await Gadget.create({
      title: String(title).trim(),
      category: categoryDoc._id,
      categoryName: categoryDoc.name,
      brand: String(brand).trim(),
      model: String(model).trim(),
      price: numericPrice,
      originalPrice: originalPrice ? Number(originalPrice) : null,
      condition,
      listingType: parsedType,
      description: String(description).trim(),
      images: images.length > 0 ? images : ['/assets/gadgets/default-gadget.svg'],
      university: String(university || req.user.university).trim(),
      exchangeAvailable:
        parsedType === 'exchange' || exchangeAvailable === true || exchangeAvailable === 'true',
      exchangePreference: String(exchangePreference || '').trim(),
      contactInfo: String(contactInfo).trim(),
      seller: req.user._id,
      approvalStatus: 'approved',
      expiresAt: new Date(Date.now() + days * 24 * 60 * 60 * 1000)
    });

    const populated = await Gadget.findById(gadget._id)
      .populate('seller', 'fullName university isVerifiedStudent profilePicture')
      .populate('category', 'name slug icon');

    await createNotification({
      user: req.user._id,
      type: 'system',
      title: 'Listing Published',
      message: `Your listing "${gadget.title}" is now live on Campus Gadget Hub.`,
      link: `/gadgets/${gadget._id}`
    });

    res.status(201).json({
      message: 'Gadget listing published successfully!',
      gadget: populated
    });
  } catch (err) {
    res.status(400).json({ message: err.message || 'Failed to publish gadget.' });
  }
});

// PUT /api/gadgets/:id
router.put('/:id', protect, upload.array('images', 6), async (req, res) => {
  try {
    const gadget = await Gadget.findById(req.params.id);
    if (!gadget) {
      return res.status(404).json({ message: 'Gadget not found.' });
    }

    const isOwner = String(gadget.seller) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: 'You are not authorized to edit this listing.' });
    }

    const {
      title,
      category,
      brand,
      model,
      price,
      originalPrice,
      condition,
      listingType,
      description,
      university,
      exchangeAvailable,
      exchangePreference,
      contactInfo,
      status,
      existingImages
    } = req.body;

    if (title) gadget.title = String(title).trim();
    if (brand) gadget.brand = String(brand).trim();
    if (model) gadget.model = String(model).trim();
    if (condition) gadget.condition = condition;
    if (description) gadget.description = String(description).trim();
    if (university) gadget.university = String(university).trim();
    if (exchangePreference !== undefined) gadget.exchangePreference = String(exchangePreference).trim();
    if (contactInfo) gadget.contactInfo = String(contactInfo).trim();
    if (listingType && ['sell', 'exchange', 'donate'].includes(listingType)) {
      gadget.listingType = listingType;
    }
    if (price !== undefined) {
      gadget.price = gadget.listingType === 'donate' ? 0 : Math.max(0, Number(price) || 0);
    }
    if (originalPrice !== undefined) {
      gadget.originalPrice = originalPrice ? Number(originalPrice) : null;
    }
    if (exchangeAvailable !== undefined) {
      gadget.exchangeAvailable = exchangeAvailable === true || exchangeAvailable === 'true';
    }
    if (status && ['available', 'reserved', 'sold', 'exchanged', 'donated', 'expired'].includes(status)) {
      gadget.status = status;
    }

    if (category) {
      const categoryDoc = /^[0-9a-fA-F]{24}$/.test(String(category))
        ? await Category.findById(category)
        : await Category.findOne({ name: new RegExp(`^${String(category).trim()}$`, 'i') });
      if (categoryDoc) {
        gadget.category = categoryDoc._id;
        gadget.categoryName = categoryDoc.name;
      }
    }

    const uploadedPaths = (req.files || []).map((file) => `/uploads/${file.filename}`);
    let keptImages = gadget.images;
    if (existingImages !== undefined) {
      try {
        keptImages = Array.isArray(existingImages) ? existingImages : JSON.parse(existingImages);
      } catch {
        keptImages = String(existingImages)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
      }
    }
    const mergedImages = [...keptImages, ...uploadedPaths].slice(0, 6);
    if (mergedImages.length > 0) {
      gadget.images = mergedImages;
    }

    await gadget.save();
    const updated = await Gadget.findById(gadget._id)
      .populate('seller', 'fullName university isVerifiedStudent profilePicture')
      .populate('category', 'name slug icon');

    res.json({ message: 'Gadget listing updated.', gadget: updated });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PATCH /api/gadgets/:id/renew
router.patch('/:id/renew', protect, async (req, res) => {
  try {
    const gadget = await Gadget.findById(req.params.id);
    if (!gadget) return res.status(404).json({ message: 'Gadget not found.' });
    if (String(gadget.seller) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized.' });
    }
    gadget.expiresAt = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);
    if (gadget.status === 'expired') {
      gadget.status = 'available';
    }
    await gadget.save();
    res.json({ message: 'Listing renewed for another 60 days.', gadget });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/gadgets/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const gadget = await Gadget.findById(req.params.id);
    if (!gadget) {
      return res.status(404).json({ message: 'Gadget not found.' });
    }
    const isOwner = String(gadget.seller) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: 'You are not authorized to delete this listing.' });
    }
    await gadget.deleteOne();
    res.json({ message: 'Gadget listing deleted.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
