const router  = require('express').Router();
const crypto  = require('crypto');
const jwt     = require('jsonwebtoken');
const { Admin } = require('../models/models');
const { protect, restrictTo } = require('../middleware/auth');
const { imageUpload } = require('../middleware/upload');
const { uploadToCloudinary, deleteFromCloudinary } = require('../utils/cloudinaryUpload');
const sendEmail = require('../utils/sendEmail');
const { resolvePermissions } = require('../utils/rbac');
const { logActivity } = require('../utils/activityLogger');

// Token signing helper including id and verified database role
const signToken = (id, role) =>
  jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

// In-memory sliding-window rate limiter for login brute-force protection
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 10;
const loginAttempts = new Map();

const loginRateLimiter = (req, res, next) => {
  const ip = req.ip || req.headers?.['x-forwarded-for'] || 'unknown';
  const emailKey = String(req.body?.email || '').trim().toLowerCase();
  const key = `${ip}:${emailKey}`;
  const now = Date.now();
  const entry = loginAttempts.get(key);

  if (entry && now - entry.windowStart < LOGIN_WINDOW_MS) {
    if (entry.count >= MAX_LOGIN_ATTEMPTS) {
      return res.status(429).json({
        success: false,
        message: 'Too many failed login attempts. Please try again later.',
      });
    }
  } else if (entry) {
    loginAttempts.delete(key);
  }

  req._loginRateKey = key;
  next();
};

const recordFailedLogin = (key) => {
  if (!key) return;
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || now - entry.windowStart >= LOGIN_WINDOW_MS) {
    loginAttempts.set(key, { count: 1, windowStart: now });
  } else {
    entry.count += 1;
  }
};

// POST /api/auth/login
router.post('/login', loginRateLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ success: false, message: 'Email and password required' });

    const admin = await Admin.findOne({ email });
    if (!admin || !(await admin.comparePassword(password))) {
      recordFailedLogin(req._loginRateKey);
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
    if (req._loginRateKey) loginAttempts.delete(req._loginRateKey);

    if (admin.isActive === false) {
      return res.status(403).json({
        success: false,
        message: 'Your administrator account is inactive. Contact a Super Admin.',
      });
    }

    admin.lastLogin = new Date();
    await admin.save();

    const token = signToken(admin._id, admin.role);
    const fullName = [admin.firstName, admin.lastName].filter(Boolean).join(' ').trim();
    const permissions = resolvePermissions(admin);

    await logActivity(req, {
      title: `Admin login: ${fullName || admin.email}`,
      description: `${admin.role} signed in`,
      module: 'Auth',
      action: 'login',
      targetId: admin._id,
      actor: admin,
    });

    res.json({
      success: true,
      token,
      user: {
        id: admin._id,
        name: fullName,
        firstName: admin.firstName,
        lastName: admin.lastName,
        email: admin.email,
        phone: admin.phone || '',
        profileImage: admin.profileImage || '',
        role: admin.role,
        isActive: admin.isActive !== false,
        permissions,
      },
    });
  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// OLD IMPLEMENTATION (PRESERVED FOR REFERENCE)
/*
// Route 2 previous role assignment allowed superadmin creation:
// const assignedRole = role === 'superadmin' ? 'superadmin' : 'admin';
*/

// NEW IMPLEMENTATION (Phase 2.1: Bootstrap Concurrency & Superadmin Creation Policy)
// In-process lock to prevent concurrent first-registration requests within a single Node.js process.
// Note: This in-memory lock is process-local and does not provide multi-process/cross-instance mutual exclusion.
let isBootstrapInProgress = false;

// Middleware to conditionally route between initial bootstrap and standard protected registration
const checkBootstrapRegistration = async (req, res, next) => {
  try {
    const adminCount = await Admin.countDocuments();
    if (adminCount === 0) {
      req.isBootstrap = true;
      return next();
    }
    // Administrator(s) already exist: pass control to the standard protected registration route
    next('route');
  } catch (err) {
    console.error('Bootstrap registration check error:', err.message);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Route 1: Safe first-account bootstrap (only accessible when 0 administrators exist)
router.post('/register', checkBootstrapRegistration, async (req, res) => {
  if (isBootstrapInProgress) {
    return res.status(409).json({
      success: false,
      message: 'Bootstrap registration is already in progress. Please retry momentarily.',
    });
  }

  isBootstrapInProgress = true;
  try {
    const { firstName, lastName, email, password } = req.body;
    if (!firstName || !lastName || !email || !password) {
      isBootstrapInProgress = false;
      return res.status(400).json({
        success: false,
        message: 'First name, last name, email, and password are required',
      });
    }

    // Re-verify count under the lock before creating record
    const adminCount = await Admin.countDocuments();
    if (adminCount > 0) {
      isBootstrapInProgress = false;
      return res.status(403).json({
        success: false,
        message: 'Initial administrator already exists. Registration now requires superadmin authorization.',
      });
    }

    const existingAdmin = await Admin.findOne({ email });
    if (existingAdmin) {
      isBootstrapInProgress = false;
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }

    // First-admin bootstrap account is always assigned 'superadmin' regardless of client input
    const admin = await Admin.create({
      firstName,
      lastName,
      email,
      password,
      role: 'superadmin',
    });

    const token = signToken(admin._id, admin.role);
    const fullName = [admin.firstName, admin.lastName].filter(Boolean).join(' ').trim();
    res.status(201).json({
      success: true,
      token,
      user: {
        id: admin._id,
        name: fullName,
        firstName: admin.firstName,
        lastName: admin.lastName,
        email: admin.email,
        profileImage: admin.profileImage || '',
        role: admin.role,
      },
    });
  } catch (err) {
    console.error('Bootstrap registration error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  } finally {
    isBootstrapInProgress = false;
  }
});

// Route 2: Standard administrator registration (requires authentication and superadmin authorization)
router.post('/register', protect, restrictTo('superadmin'), async (req, res) => {
  try {
    const { firstName, lastName, email, password } = req.body;
    if (!firstName || !lastName || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'First name, last name, email, and password are required',
      });
    }

    const existingAdmin = await Admin.findOne({ email });
    if (existingAdmin) {
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }

    // Fix 3: Registrations after bootstrap are always assigned the 'admin' role.
    // Client-supplied role is ignored; creating additional superadmin accounts via this endpoint is prohibited.
    const assignedRole = 'admin';

    const admin = await Admin.create({
      firstName,
      lastName,
      email,
      password,
      role: assignedRole,
    });

    const token = signToken(admin._id, admin.role);
    const fullName = [admin.firstName, admin.lastName].filter(Boolean).join(' ').trim();
    res.status(201).json({
      success: true,
      token,
      user: {
        id: admin._id,
        name: fullName,
        firstName: admin.firstName,
        lastName: admin.lastName,
        email: admin.email,
        profileImage: admin.profileImage || '',
        role: admin.role,
      },
    });
  } catch (err) {
    console.error('Administrator registration error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// GET /api/auth/me
router.get('/me', protect, async (req, res) => {
  try {
    const admin = await Admin.findById(req.user.id).select('-password');
    if (!admin) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    const adminObj = admin.toObject();
    adminObj.name = [admin.firstName, admin.lastName].filter(Boolean).join(' ').trim();
    adminObj.profileImage = admin.profileImage || '';
    adminObj.permissions = resolvePermissions(admin);
    adminObj.isActive = admin.isActive !== false;
    // OLD IMPLEMENTATION (PRESERVED FOR REFERENCE)
    // res.json({ success: true, user: adminObj });
    res.json({
      success: true,
      user: adminObj,
      data: {
        id: admin._id,
        name: adminObj.name,
        firstName: admin.firstName,
        lastName: admin.lastName,
        email: admin.email,
        phone: admin.phone || '',
        profileImage: adminObj.profileImage,
        role: admin.role,
        isActive: adminObj.isActive,
        permissions: adminObj.permissions,
        lastLogin: admin.lastLogin || null,
      },
    });
  } catch (err) {
    console.error('Get profile error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// PUT /api/auth/profile  – update own name, phone, and profile image (Cloudinary)
router.put('/profile', protect, imageUpload.single('profileImage'), async (req, res) => {
  try {
    const admin = await Admin.findById(req.user.id);
    if (!admin) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const { firstName, lastName, phone, removeProfileImage } = req.body;
    if (firstName !== undefined) {
      const trimmedFirst = String(firstName).trim();
      if (!trimmedFirst) {
        return res.status(400).json({ success: false, message: 'First name is required' });
      }
      admin.firstName = trimmedFirst;
    }
    if (lastName !== undefined) {
      const trimmedLast = String(lastName).trim();
      if (!trimmedLast) {
        return res.status(400).json({ success: false, message: 'Last name is required' });
      }
      admin.lastName = trimmedLast;
    }
    if (phone !== undefined) {
      admin.phone = String(phone).trim();
    }

    if (removeProfileImage === true || removeProfileImage === 'true') {
      if (admin.profileImagePublicId) {
        await deleteFromCloudinary(admin.profileImagePublicId, 'image').catch(() => {});
      }
      admin.profileImage = '';
      admin.profileImagePublicId = '';
    } else if (req.file) {
      const result = await uploadToCloudinary(req.file.buffer, 'admin-panel/avatars', 'image');
      if (admin.profileImagePublicId) {
        await deleteFromCloudinary(admin.profileImagePublicId, 'image').catch(() => {});
      }
      admin.profileImage = result.secure_url;
      admin.profileImagePublicId = result.public_id || '';
    }

    await admin.save();

    const fullName = [admin.firstName, admin.lastName].filter(Boolean).join(' ').trim();
    const permissions = resolvePermissions(admin);

    await logActivity(req, {
      title: `Profile updated: ${fullName || admin.email}`,
      description: req.file ? 'Updated profile details and avatar' : 'Updated profile details',
      module: 'Auth',
      action: 'update',
      targetId: admin._id,
    });

    const userPayload = {
      id: admin._id,
      name: fullName,
      firstName: admin.firstName,
      lastName: admin.lastName,
      email: admin.email,
      phone: admin.phone || '',
      profileImage: admin.profileImage || '',
      role: admin.role,
      isActive: admin.isActive !== false,
      permissions,
      lastLogin: admin.lastLogin || null,
    };

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: userPayload,
      data: userPayload,
    });
  } catch (err) {
    console.error('Update profile error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// PUT /api/auth/change-password
router.put('/change-password', protect, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || String(newPassword).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Current password and a new password (min 6 characters) are required',
      });
    }
    const admin = await Admin.findById(req.user.id);
    if (!admin) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    if (!(await admin.comparePassword(currentPassword)))
      return res.status(400).json({ success: false, message: 'Current password incorrect' });
    admin.password = newPassword;
    await admin.save();
    await logActivity(req, {
      title: `Password changed: ${admin.email}`,
      description: 'Administrator updated their password',
      module: 'Auth',
      action: 'update',
      targetId: admin._id,
    });
    res.json({ success: true, message: 'Password updated successfully' });
  } catch (err) {
    console.error('Change password error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// POST /api/auth/forgot-password  – generates secure, single-use, 15-min reset token
router.post('/forgot-password', loginRateLimiter, async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!email) {
      return res.status(400).json({ success: false, message: 'Email address is required' });
    }

    const admin = await Admin.findOne({ email });
    // Avoid leaking whether an email exists if account is missing or inactive
    if (!admin || admin.isActive === false) {
      return res.json({
        success: true,
        message: 'If an account matches that email, a password reset link has been sent.',
      });
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

    admin.resetPasswordToken = hashedToken;
    admin.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
    await admin.save();

    const frontendBase = (process.env.FRONTEND_URL || 'http://localhost:3000').split(',')[0].trim().replace(/\/+$/, '');
    const resetUrl = `${frontendBase}/resetPassword?token=${rawToken}`;

    let emailResult;
    try {
      emailResult = await sendEmail(
        admin.email,
        'CMS Pro — Password Reset Request',
        `<p>Hello ${admin.firstName || 'Administrator'},</p>
         <p>You requested a password reset. Click the link below within 15 minutes to set a new password:</p>
         <p><a href="${resetUrl}">${resetUrl}</a></p>
         <p>If you did not request this, you can safely ignore this email.</p>`
      );
    } catch (mailErr) {
      console.error('Forgot password email send failure:', mailErr.message);
      emailResult = { success: false, message: 'Email delivery failed' };
    }

    if (emailResult && emailResult.success === false) {
      // Clear token so unused tokens do not accumulate when email cannot be delivered
      admin.resetPasswordToken = null;
      admin.resetPasswordExpires = null;
      await admin.save();

      return res.status(503).json({
        success: false,
        message: emailResult.message || 'Password reset email could not be sent',
      });
    }

    await logActivity(req, {
      title: `Password reset requested: ${admin.email}`,
      description: 'Reset email dispatched (15m expiry)',
      module: 'Auth',
      action: 'update',
      targetId: admin._id,
      actor: admin,
    });

    res.json({
      success: true,
      message: 'If an account matches that email, a password reset link has been sent.',
    });
  } catch (err) {
    console.error('Forgot password error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Shared handler for POST /api/auth/reset-password/:token and POST /api/auth/reset-password
async function handleResetPassword(req, res) {
  try {
    const rawToken = String(req.params.token || req.body?.token || '').trim();
    const { password } = req.body || {};

    if (!rawToken) {
      return res.status(400).json({ success: false, message: 'Reset token is required' });
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }

    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

    const admin = await Admin.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() },
    });

    if (!admin || admin.isActive === false) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired password reset token',
      });
    }

    admin.password = String(password);
    // Invalidate token immediately upon use (single-use guarantee)
    admin.resetPasswordToken = null;
    admin.resetPasswordExpires = null;
    await admin.save();

    await logActivity(req, {
      title: `Password reset completed: ${admin.email}`,
      description: 'Password updated via reset token',
      module: 'Auth',
      action: 'update',
      targetId: admin._id,
      actor: admin,
    });

    res.json({
      success: true,
      message: 'Password has been reset successfully. You can now log in.',
    });
  } catch (err) {
    console.error('Reset password error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
}

router.post('/reset-password/:token', handleResetPassword);
router.post('/reset-password', handleResetPassword);

module.exports = router;
