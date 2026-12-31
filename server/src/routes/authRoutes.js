const express = require('express');
const crypto = require('crypto');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { signToken, protect } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const { createNotification } = require('../utils/notify');

const router = express.Router();

function sanitizeUser(user) {
  return {
    _id: user._id,
    fullName: user.fullName,
    studentId: user.studentId,
    email: user.email,
    university: user.university,
    department: user.department,
    phone: user.phone,
    profilePicture: user.profilePicture,
    bio: user.bio,
    role: user.role,
    status: user.status,
    isEmailVerified: user.isEmailVerified,
    isVerifiedStudent: user.isVerifiedStudent,
    verificationRequested: user.verificationRequested,
    createdAt: user.createdAt
  };
}

function generateSixDigitCode() {
  return String(crypto.randomInt(100000, 999999));
}

// POST /api/auth/register
router.post('/register', upload.single('profilePicture'), async (req, res) => {
  try {
    const {
      fullName,
      studentId,
      email,
      university,
      department,
      phone,
      password,
      profilePicture: profilePictureBody
    } = req.body;

    if (!fullName || !studentId || !email || !university || !department || !phone || !password) {
      return res.status(400).json({ message: 'All registration fields are required.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({
      $or: [{ email: normalizedEmail }, { studentId: String(studentId).trim() }]
    });
    if (existing) {
      return res.status(409).json({
        message:
          existing.email === normalizedEmail
            ? 'An account with this university email already exists.'
            : 'An account with this Student ID already exists.'
      });
    }

    let profilePicture = profilePictureBody || '';
    if (req.file) {
      profilePicture = `/uploads/${req.file.filename}`;
    }

    const verificationCode = generateSixDigitCode();

    const user = await User.create({
      fullName: String(fullName).trim(),
      studentId: String(studentId).trim(),
      email: normalizedEmail,
      university: String(university).trim(),
      department: String(department).trim(),
      phone: String(phone).trim(),
      password,
      profilePicture,
      emailVerificationCode: verificationCode,
      isEmailVerified: false,
      verificationRequested: true
    });

    await createNotification({
      user: user._id,
      type: 'system',
      title: 'Welcome to Campus Gadget Hub!',
      message: `Please verify your university email using code ${verificationCode} to unlock full campus trust features.`,
      link: '/verify-email'
    });

    const token = signToken(user._id);
    res.status(201).json({
      message: 'Registration successful! Please verify your university email.',
      token,
      user: sanitizeUser(user),
      devVerificationCode: verificationCode
    });
  } catch (err) {
    res.status(400).json({ message: err.message || 'Registration failed.' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: String(email).trim().toLowerCase() }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (user.status === 'blocked' || user.status === 'suspended') {
      return res.status(403).json({
        message: `Your account is ${user.status}. Please contact the campus administrator.`
      });
    }

    const token = signToken(user._id);
    res.json({
      message: 'Login successful.',
      token,
      user: sanitizeUser(user)
    });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Login failed.' });
  }
});

// GET /api/auth/me
router.get('/me', protect, async (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

// POST /api/auth/resend-verification
router.post('/resend-verification', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('+emailVerificationCode');
    if (user.isEmailVerified) {
      return res.json({ message: 'Your email is already verified.', user: sanitizeUser(user) });
    }
    const code = generateSixDigitCode();
    user.emailVerificationCode = code;
    await user.save();

    res.json({
      message: 'A new verification code has been generated.',
      devVerificationCode: code
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/verify-email
router.post('/verify-email', async (req, res) => {
  try {
    const { email, code } = req.body;
    if (!email || !code) {
      return res.status(400).json({ message: 'Email and verification code are required.' });
    }

    const user = await User.findOne({ email: String(email).trim().toLowerCase() }).select(
      '+emailVerificationCode'
    );
    if (!user) {
      return res.status(404).json({ message: 'Account not found.' });
    }
    if (user.isEmailVerified) {
      return res.json({ message: 'Email is already verified.', user: sanitizeUser(user) });
    }
    if (user.emailVerificationCode !== String(code).trim()) {
      return res.status(400).json({ message: 'Invalid verification code.' });
    }

    user.isEmailVerified = true;
    user.emailVerificationCode = undefined;
    await user.save();

    await createNotification({
      user: user._id,
      type: 'verification',
      title: 'University Email Verified',
      message: 'Your university email address has been successfully verified.',
      link: '/profile'
    });

    res.json({
      message: 'University email verified successfully!',
      user: sanitizeUser(user)
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/forgot-password
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: 'University email is required.' });
    }

    const user = await User.findOne({ email: String(email).trim().toLowerCase() }).select(
      '+resetPasswordToken +resetPasswordExpires'
    );
    if (!user) {
      return res.status(404).json({ message: 'No student account found with this email.' });
    }

    const resetCode = generateSixDigitCode();
    user.resetPasswordToken = resetCode;
    user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();

    res.json({
      message: 'Password reset code generated (valid for 30 minutes).',
      devResetCode: resetCode
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/reset-password
router.post('/reset-password', async (req, res) => {
  try {
    const { email, code, newPassword } = req.body;
    if (!email || !code || !newPassword) {
      return res.status(400).json({ message: 'Email, reset code, and new password are required.' });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters.' });
    }

    const user = await User.findOne({ email: String(email).trim().toLowerCase() }).select(
      '+resetPasswordToken +resetPasswordExpires +password'
    );
    if (!user) {
      return res.status(404).json({ message: 'Account not found.' });
    }
    if (
      !user.resetPasswordToken ||
      user.resetPasswordToken !== String(code).trim() ||
      !user.resetPasswordExpires ||
      user.resetPasswordExpires < new Date()
    ) {
      return res.status(400).json({ message: 'Invalid or expired reset code.' });
    }

    user.password = newPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.json({ message: 'Password has been reset successfully. You can now log in.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/auth/profile
router.put('/profile', protect, upload.single('profilePicture'), async (req, res) => {
  try {
    const { fullName, university, department, phone, bio, profilePicture: pictureUrl } = req.body;
    const user = await User.findById(req.user._id);

    if (fullName) user.fullName = String(fullName).trim();
    if (university) user.university = String(university).trim();
    if (department) user.department = String(department).trim();
    if (phone) user.phone = String(phone).trim();
    if (bio !== undefined) user.bio = String(bio).trim();
    if (req.file) {
      user.profilePicture = `/uploads/${req.file.filename}`;
    } else if (pictureUrl !== undefined && pictureUrl !== '') {
      user.profilePicture = String(pictureUrl).trim();
    }

    await user.save();
    res.json({ message: 'Profile updated successfully.', user: sanitizeUser(user) });
  } catch (err) {
    res.status(400).json({ message: err.message || 'Failed to update profile.' });
  }
});

// PUT /api/auth/change-password
router.put('/change-password', protect, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new passwords are required.' });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters.' });
    }

    const user = await User.findById(req.user._id).select('+password');
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect.' });
    }

    user.password = newPassword;
    await user.save();
    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/request-verification
router.post('/request-verification', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (user.isVerifiedStudent) {
      return res.json({ message: 'Your student account is already verified.', user: sanitizeUser(user) });
    }
    user.verificationRequested = true;
    await user.save();

    const admins = await User.find({ role: 'admin' }).select('_id');
    await Promise.all(
      admins.map((admin) =>
        Notification.create({
          user: admin._id,
          type: 'verification',
          title: 'Student Verification Request',
          message: `${user.fullName} (${user.university}) requested student badge verification.`,
          link: '/admin'
        })
      )
    );

    res.json({
      message: 'Verification request submitted for campus admin review.',
      user: sanitizeUser(user)
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
