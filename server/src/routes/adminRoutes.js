const express = require('express');
const User = require('../models/User');
const Gadget = require('../models/Gadget');
const Transaction = require('../models/Transaction');
const ExchangeRequest = require('../models/ExchangeRequest');
const Report = require('../models/Report');
const Category = require('../models/Category');
const { protect, requireAdmin } = require('../middleware/auth');
const { createNotification } = require('../utils/notify');

const router = express.Router();

router.use(protect, requireAdmin);

// GET /api/admin/overview
router.get('/overview', async (_req, res) => {
  try {
    const [
      totalStudents,
      totalGadgets,
      totalTransactions,
      totalExchanges,
      pendingApprovals,
      pendingVerifications,
      openReports,
      gadgetsByCategory,
      exchangesByStatus,
      recentTransactions
    ] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      Gadget.countDocuments(),
      Transaction.countDocuments(),
      ExchangeRequest.countDocuments(),
      Gadget.countDocuments({ approvalStatus: 'pending' }),
      User.countDocuments({ role: 'student', isVerifiedStudent: false, verificationRequested: true }),
      Report.countDocuments({ status: 'Pending' }),
      Gadget.aggregate([
        { $group: { _id: '$categoryName', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]),
      ExchangeRequest.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      Transaction.find()
        .populate('buyer', 'fullName university')
        .populate('seller', 'fullName university')
        .populate('gadget', 'title price')
        .sort({ createdAt: -1 })
        .limit(8)
        .lean()
    ]);

    const categoryStats = gadgetsByCategory.map((item) => ({
      name: item._id || 'Uncategorized',
      count: item.count
    }));

    const exchangeStats = exchangesByStatus.map((item) => ({
      name: item._id,
      value: item.count
    }));

    const growthSeries = [
      { month: 'Jul', students: Math.max(2, Math.round(totalStudents * 0.35)), gadgets: Math.max(3, Math.round(totalGadgets * 0.3)) },
      { month: 'Aug', students: Math.max(3, Math.round(totalStudents * 0.5)), gadgets: Math.max(5, Math.round(totalGadgets * 0.45)) },
      { month: 'Sep', students: Math.max(4, Math.round(totalStudents * 0.65)), gadgets: Math.max(7, Math.round(totalGadgets * 0.6)) },
      { month: 'Oct', students: Math.max(5, Math.round(totalStudents * 0.8)), gadgets: Math.max(9, Math.round(totalGadgets * 0.78)) },
      { month: 'Nov', students: Math.max(6, Math.round(totalStudents * 0.92)), gadgets: Math.max(11, Math.round(totalGadgets * 0.9)) },
      { month: 'Dec', students: totalStudents, gadgets: totalGadgets }
    ];

    res.json({
      stats: {
        totalStudents,
        totalGadgets,
        totalTransactions,
        totalExchanges,
        pendingApprovals: pendingApprovals + pendingVerifications,
        pendingListingApprovals: pendingApprovals,
        pendingVerifications,
        openReports
      },
      charts: {
        categoryStats,
        exchangeStats,
        growthSeries
      },
      recentTransactions
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/admin/students
router.get('/students', async (req, res) => {
  try {
    const { search, status } = req.query;
    const query = { role: 'student' };
    if (status && status !== 'all') {
      query.status = status;
    }
    if (search && String(search).trim()) {
      const regex = new RegExp(String(search).trim(), 'i');
      query.$or = [
        { fullName: regex },
        { email: regex },
        { studentId: regex },
        { university: regex }
      ];
    }

    const students = await User.find(query).sort({ createdAt: -1 }).lean();
    res.json({ students });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PATCH /api/admin/students/:id
router.patch('/students/:id', async (req, res) => {
  try {
    const { isVerifiedStudent, status } = req.body;
    const student = await User.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ message: 'Student not found.' });
    }
    if (student.role === 'admin') {
      return res.status(400).json({ message: 'Cannot modify admin accounts here.' });
    }

    if (isVerifiedStudent !== undefined) {
      student.isVerifiedStudent = Boolean(isVerifiedStudent);
      if (student.isVerifiedStudent) {
        student.verificationRequested = false;
        await createNotification({
          user: student._id,
          type: 'verification',
          title: 'Verified Student Badge Approved',
          message: 'Congratulations! Your campus student verification badge is now active.',
          link: '/profile'
        });
      }
    }

    if (status && ['active', 'suspended', 'blocked'].includes(status)) {
      student.status = status;
      await createNotification({
        user: student._id,
        type: 'system',
        title: `Account Status Updated: ${status.toUpperCase()}`,
        message: `Your Campus Gadget Hub account status was changed to ${status} by an administrator.`,
        link: '/profile'
      });
    }

    await student.save();
    res.json({ message: 'Student account updated.', student });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/admin/gadgets
router.get('/gadgets', async (req, res) => {
  try {
    const { approvalStatus, status, search } = req.query;
    const query = {};
    if (approvalStatus && approvalStatus !== 'all') query.approvalStatus = approvalStatus;
    if (status && status !== 'all') query.status = status;
    if (search && String(search).trim()) {
      const regex = new RegExp(String(search).trim(), 'i');
      query.$or = [{ title: regex }, { brand: regex }, { model: regex }, { university: regex }];
    }

    const gadgets = await Gadget.find(query)
      .populate('seller', 'fullName email university isVerifiedStudent')
      .populate('category', 'name')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ gadgets });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PATCH /api/admin/gadgets/:id
router.patch('/gadgets/:id', async (req, res) => {
  try {
    const { approvalStatus, isFeatured, status } = req.body;
    const gadget = await Gadget.findById(req.params.id);
    if (!gadget) {
      return res.status(404).json({ message: 'Gadget not found.' });
    }

    if (approvalStatus && ['pending', 'approved', 'rejected'].includes(approvalStatus)) {
      gadget.approvalStatus = approvalStatus;
      await createNotification({
        user: gadget.seller,
        type: 'approval',
        title: `Listing ${approvalStatus === 'approved' ? 'Approved' : approvalStatus === 'rejected' ? 'Rejected' : 'Pending Review'}`,
        message: `Your listing "${gadget.title}" status is now ${approvalStatus}.`,
        link: `/gadgets/${gadget._id}`
      });
    }
    if (isFeatured !== undefined) gadget.isFeatured = Boolean(isFeatured);
    if (status && ['available', 'reserved', 'sold', 'exchanged', 'donated', 'expired'].includes(status)) {
      gadget.status = status;
    }

    await gadget.save();
    const updated = await Gadget.findById(gadget._id)
      .populate('seller', 'fullName email university isVerifiedStudent')
      .populate('category', 'name');
    res.json({ message: 'Gadget listing updated.', gadget: updated });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/admin/reports
router.get('/reports', async (_req, res) => {
  try {
    const reports = await Report.find()
      .populate('reporter', 'fullName email university')
      .populate('reportedUser', 'fullName email university status')
      .populate('gadget', 'title price status approvalStatus images')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ reports });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PATCH /api/admin/reports/:id
router.patch('/reports/:id', async (req, res) => {
  try {
    const { status, adminNote = '', rejectGadget = false, suspendUser = false } = req.body;
    const report = await Report.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ message: 'Report not found.' });
    }

    if (status && ['Pending', 'Reviewed', 'Resolved', 'Dismissed'].includes(status)) {
      report.status = status;
    }
    report.adminNote = String(adminNote).trim();
    report.resolvedBy = req.user._id;
    await report.save();

    if (rejectGadget && report.gadget) {
      await Gadget.findByIdAndUpdate(report.gadget, { approvalStatus: 'rejected' });
    }
    if (suspendUser && report.reportedUser) {
      await User.findByIdAndUpdate(report.reportedUser, { status: 'suspended' });
    }

    res.json({ message: 'Report updated.', report });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/admin/categories
router.get('/categories', async (_req, res) => {
  try {
    const categories = await Category.find().sort({ sortOrder: 1, name: 1 }).lean();
    res.json({ categories });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
