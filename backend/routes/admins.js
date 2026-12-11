const router = require('express').Router();
const { Admin } = require('../models/models');
const { protect, requirePermission } = require('../middleware/auth');
const {
  ALL_PERMISSIONS,
  ALL_PERMISSION_KEYS,
  ROLE_DEFAULT_PERMISSIONS,
  resolvePermissions,
} = require('../utils/rbac');
const { logActivity } = require('../utils/activityLogger');

router.use(protect, requirePermission('admins'));

function serializeAdmin(doc) {
  const obj = doc.toObject ? doc.toObject() : { ...doc };
  delete obj.password;
  obj.name = [obj.firstName, obj.lastName].filter(Boolean).join(' ').trim();
  obj.isActive = obj.isActive !== false;
  obj.permissions = resolvePermissions(obj);
  return obj;
}

// GET /api/admins/roles  – role definitions & permission matrix
router.get('/roles', (req, res) => {
  res.json({
    success: true,
    data: {
      permissions: ALL_PERMISSIONS,
      roles: [
        { key: 'superadmin', label: 'Super Admin', description: 'Full unrestricted access including Admin & RBAC management', defaults: ROLE_DEFAULT_PERMISSIONS.superadmin },
        { key: 'admin', label: 'Administrator', description: 'Full CMS content, SEO, contacts, and settings access', defaults: ROLE_DEFAULT_PERMISSIONS.admin },
        { key: 'editor', label: 'Editor', description: 'Create and edit content modules without system settings', defaults: ROLE_DEFAULT_PERMISSIONS.editor },
        { key: 'viewer', label: 'Viewer', description: 'Read-only access to permitted CMS modules', defaults: ROLE_DEFAULT_PERMISSIONS.viewer },
      ],
    },
  });
});

// GET /api/admins
router.get('/', async (req, res) => {
  try {
    const { search = '', role, isActive } = req.query;
    const query = {};
    if (search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [{ firstName: regex }, { lastName: regex }, { email: regex }];
    }
    if (role && role !== 'all') query.role = role;
    if (isActive !== undefined && isActive !== '') query.isActive = isActive === 'true';

    const admins = await Admin.find(query).select('-password').sort({ createdAt: -1 });
    res.json({
      success: true,
      data: admins.map(serializeAdmin),
    });
  } catch (err) {
    console.error('Admins list error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// POST /api/admins
router.post('/', async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      email,
      phone = '',
      password,
      role = 'admin',
      permissions,
      isActive = true,
    } = req.body;

    if (!firstName || !lastName || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'First name, last name, email, and password are required',
      });
    }
    if (String(password).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters',
      });
    }

    const allowedRoles = ['superadmin', 'admin', 'editor', 'viewer'];
    if (!allowedRoles.includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role selected' });
    }
    if (role === 'superadmin' && req.user.role !== 'superadmin') {
      return res.status(403).json({
        success: false,
        message: 'Only an existing Super Admin can create another Super Admin',
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await Admin.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }

    const cleanPerms = Array.isArray(permissions)
      ? permissions.filter((p) => ALL_PERMISSION_KEYS.includes(p))
      : ROLE_DEFAULT_PERMISSIONS[role];

    const created = await Admin.create({
      firstName: String(firstName).trim(),
      lastName: String(lastName).trim(),
      email: normalizedEmail,
      phone: String(phone || '').trim(),
      password,
      role,
      permissions: role === 'superadmin' ? [...ALL_PERMISSION_KEYS] : cleanPerms,
      isActive: Boolean(isActive),
    });

    await logActivity(req, {
      title: `Created admin: ${created.firstName} ${created.lastName}`,
      description: `Role: ${created.role} (${created.email})`,
      module: 'Admins',
      action: 'create',
      targetId: created._id,
    });

    res.status(201).json({ success: true, data: serializeAdmin(created) });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// PUT /api/admins/:id
router.put('/:id', async (req, res) => {
  try {
    const target = await Admin.findById(req.params.id);
    if (!target) return res.status(404).json({ success: false, message: 'Admin not found' });

    if (target.role === 'superadmin' && req.user.role !== 'superadmin') {
      return res.status(403).json({
        success: false,
        message: 'Only a Super Admin can modify a Super Admin account',
      });
    }

    const { firstName, lastName, email, phone, role, permissions, isActive } = req.body;

    // Prevent demoting or deactivating the last active superadmin
    if (target.role === 'superadmin') {
      const willDemote = role && role !== 'superadmin';
      const willDeactivate = isActive === false;
      if (willDemote || willDeactivate) {
        const activeSuperAdmins = await Admin.countDocuments({
          role: 'superadmin',
          isActive: { $ne: false },
          _id: { $ne: target._id },
        });
        if (activeSuperAdmins === 0) {
          return res.status(400).json({
            success: false,
            message: 'Cannot demote or deactivate the last active Super Admin',
          });
        }
      }
    }

    if (req.user.id === String(target._id) && isActive === false) {
      return res.status(400).json({
        success: false,
        message: 'You cannot deactivate your own active session account',
      });
    }

    if (firstName !== undefined) target.firstName = String(firstName).trim();
    if (lastName !== undefined) target.lastName = String(lastName).trim();
    if (phone !== undefined) target.phone = String(phone).trim();
    if (email !== undefined) {
      const nextEmail = String(email).trim().toLowerCase();
      if (nextEmail !== target.email) {
        const dup = await Admin.findOne({ email: nextEmail, _id: { $ne: target._id } });
        if (dup) return res.status(400).json({ success: false, message: 'Email already in use' });
        target.email = nextEmail;
      }
    }

    if (role !== undefined) {
      if (!['superadmin', 'admin', 'editor', 'viewer'].includes(role)) {
        return res.status(400).json({ success: false, message: 'Invalid role' });
      }
      if (role === 'superadmin' && req.user.role !== 'superadmin') {
        return res.status(403).json({
          success: false,
          message: 'Only a Super Admin can assign the Super Admin role',
        });
      }
      target.role = role;
    }

    if (Array.isArray(permissions)) {
      target.permissions =
        target.role === 'superadmin'
          ? [...ALL_PERMISSION_KEYS]
          : permissions.filter((p) => ALL_PERMISSION_KEYS.includes(p));
    }

    if (isActive !== undefined) {
      target.isActive = Boolean(isActive);
    }

    await target.save();

    await logActivity(req, {
      title: `Updated admin: ${target.firstName} ${target.lastName}`,
      description: `Role: ${target.role}, Active: ${target.isActive}`,
      module: 'Admins',
      action: 'update',
      targetId: target._id,
    });

    res.json({ success: true, data: serializeAdmin(target) });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// PATCH /api/admins/:id/toggle
router.patch('/:id/toggle', async (req, res) => {
  try {
    const target = await Admin.findById(req.params.id);
    if (!target) return res.status(404).json({ success: false, message: 'Admin not found' });

    if (req.user.id === String(target._id)) {
      return res.status(400).json({ success: false, message: 'Cannot deactivate yourself' });
    }

    const nextActive = target.isActive === false;
    if (!nextActive && target.role === 'superadmin') {
      const otherActiveSupers = await Admin.countDocuments({
        role: 'superadmin',
        isActive: { $ne: false },
        _id: { $ne: target._id },
      });
      if (otherActiveSupers === 0) {
        return res.status(400).json({
          success: false,
          message: 'Cannot deactivate the last active Super Admin',
        });
      }
    }

    target.isActive = nextActive;
    await target.save();

    await logActivity(req, {
      title: `${nextActive ? 'Activated' : 'Deactivated'} admin: ${target.email}`,
      description: `Account status changed to ${nextActive ? 'active' : 'inactive'}`,
      module: 'Admins',
      action: 'toggle',
      targetId: target._id,
    });

    res.json({ success: true, data: serializeAdmin(target) });
  } catch (err) {
    console.error('Admins list error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// PUT /api/admins/:id/reset-password
router.put('/:id/reset-password', async (req, res) => {
  try {
    const { newPassword } = req.body;
    if (!newPassword || String(newPassword).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters',
      });
    }
    const target = await Admin.findById(req.params.id);
    if (!target) return res.status(404).json({ success: false, message: 'Admin not found' });

    if (target.role === 'superadmin' && req.user.role !== 'superadmin') {
      return res.status(403).json({
        success: false,
        message: 'Only a Super Admin can reset a Super Admin password',
      });
    }

    target.password = newPassword;
    await target.save();

    await logActivity(req, {
      title: `Reset password for admin: ${target.email}`,
      description: 'Administrator password reset by manager',
      module: 'Admins',
      action: 'update',
      targetId: target._id,
    });

    res.json({ success: true, message: 'Password reset successfully' });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// DELETE /api/admins/:id
router.delete('/:id', async (req, res) => {
  try {
    const target = await Admin.findById(req.params.id);
    if (!target) return res.status(404).json({ success: false, message: 'Admin not found' });

    if (req.user.id === String(target._id)) {
      return res.status(400).json({ success: false, message: 'Cannot delete your own account' });
    }
    if (target.role === 'superadmin') {
      if (req.user.role !== 'superadmin') {
        return res.status(403).json({
          success: false,
          message: 'Only a Super Admin can delete a Super Admin account',
        });
      }
      const otherSupers = await Admin.countDocuments({
        role: 'superadmin',
        isActive: { $ne: false },
        _id: { $ne: target._id },
      });
      if (otherSupers === 0) {
        return res.status(400).json({
          success: false,
          message: 'Cannot delete the last active Super Admin',
        });
      }
    }

    await Admin.findByIdAndDelete(req.params.id);

    await logActivity(req, {
      title: `Deleted admin: ${target.email}`,
      description: `Removed ${target.role} account`,
      module: 'Admins',
      action: 'delete',
      targetId: target._id,
    });

    res.json({ success: true, message: 'Administrator deleted successfully' });
  } catch (err) {
    console.error('Admins list error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

module.exports = router;
