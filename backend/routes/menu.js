const express = require('express');
const router = express.Router();
// OLD IMPLEMENTATION (PRESERVED FOR REFERENCE)
// const { Menu } = require('../models/models');
// const { protect } = require('../middleware/auth');
// NEW IMPLEMENTATION
const { Menu } = require('../models/models');
const { protect, requirePermission } = require('../middleware/auth');
const { logActivity } = require('../utils/activityLogger');

// ── Helper: flat list → nested tree (3 levels deep) ──────────────────────────
function buildTree(items) {
  const map = {};
  const tree = [];

  // index by id
  items.forEach((item) => {
    map[item._id] = { ...item.toObject(), children: [] };
  });

  items.forEach((item) => {
    if (item.parent && map[item.parent]) {
      map[item.parent].children.push(map[item._id]);
    } else {
      tree.push(map[item._id]);
    }
  });

  // sort each level by position
  function sortChildren(nodes) {
    nodes.sort((a, b) => a.sequence - b.sequence);
    nodes.forEach((n) => sortChildren(n.children));
  }
  sortChildren(tree);

  return tree;
}

// ── GET /api/menu  → nested tree (use this on your frontend) ─────────────────
router.get('/', async (req, res) => {
  try {
    const items = await Menu.find().sort({ sequence: 1 });
    return res.json({ success: true, data: buildTree(items) });
  } catch (err) {
    console.error('Menu get tree error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// ── GET /api/menu/flat  → flat list (used by admin panel dropdowns) ───────────
router.get('/flat', async (req, res) => {
  try {
    const items = await Menu.find().sort({ sequence: 1 });
    return res.json({ success: true, data: items });
  } catch (err) {
    console.error('Menu get flat error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// ── GET /api/menu/:id  → single item ─────────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const item = await Menu.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Not found' });
    res.json({ success: true, data: item });
  } catch (err) {
    console.error('Menu getOne error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// ── POST /api/menu  → create ──────────────────────────────────────────────────
// OLD IMPLEMENTATION (PRESERVED FOR REFERENCE)
// router.post('/', protect, async (req, res) => {
// NEW IMPLEMENTATION
router.post('/', protect, requirePermission('menu'), async (req, res) => {
  try {
    const {
      name,
      parent,
      sequence,
      customUrl,
      link,
      isActive,
      isPublish,
    } = req.body;

    // validate max depth: parent's parent must be null (so we stay ≤ 3 levels)
    if (parent) {
      const parentDoc = await Menu.findById(parent);
      if (!parentDoc) return res.status(400).json({ success: false, message: 'Parent not found' });

      if (parentDoc.parent) {
        const grandParent = await Menu.findById(parentDoc.parent);
        if (grandParent && grandParent.parent) {
          return res.status(400).json({ success: false, message: 'Maximum 3 levels allowed' });
        }
      }
    }

    if (typeof isActive !== "boolean") {
      return res.json({
        success: false,
        message: "Please Select the Active Status"
      })
    }

    if (typeof isPublish !== "boolean") {
      return res.json({
        success: false,
        message: "Please Select the Publish Status"
      })
    }

    const item = await Menu.create({
      name,
      parent: parent || null,
      sequence: sequence || 0,
      customUrl,
      link,
      isActive,
      isPublish,
    });
    await logActivity(req, {
      title: `Created Menu: ${item.name}`,
      description: `Sequence: ${item.sequence ?? 0}`,
      module: 'Menu',
      action: 'create',
      targetId: item._id,
    });
    res.status(201).json({ success: true, data: item });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// ── PUT /api/menu/:id  → update ───────────────────────────────────────────────
// OLD IMPLEMENTATION (PRESERVED FOR REFERENCE)
// router.put('/:id', protect, async (req, res) => {
// NEW IMPLEMENTATION
router.put('/:id', protect, requirePermission('menu'), async (req, res) => {
  try {
    const item = await Menu.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!item) return res.status(404).json({ success: false, message: 'Not found' });
    await logActivity(req, {
      title: `Updated Menu: ${item.name}`,
      description: `Sequence: ${item.sequence ?? 0}`,
      module: 'Menu',
      action: 'update',
      targetId: item._id,
    });
    res.json({ success: true, data: item });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// ── DELETE /api/menu/:id  → delete item + all its descendants ─────────────────
// OLD IMPLEMENTATION (PRESERVED FOR REFERENCE)
// router.delete('/:id', protect, async (req, res) => {
// NEW IMPLEMENTATION
router.delete('/:id', protect, requirePermission('menu'), async (req, res) => {
  try {
    const id = req.params.id;

    // collect all descendants recursively
    async function collectDescendants(parentId) {
      const children = await Menu.find({ parent: parentId });
      let ids = [parentId];
      for (const child of children) {
        ids = ids.concat(await collectDescendants(child._id));
      }
      return ids;
    }

    const idsToDelete = await collectDescendants(id);
    await Menu.deleteMany({ _id: { $in: idsToDelete } });
    await logActivity(req, {
      title: `Deleted Menu item(s)`,
      description: `Removed ${idsToDelete.length} menu item(s)`,
      module: 'Menu',
      action: 'delete',
      targetId: id,
    });

    res.json({ success: true, message: `Deleted ${idsToDelete.length} item(s)` });
  } catch (err) {
    console.error('Menu delete error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

module.exports = router;
