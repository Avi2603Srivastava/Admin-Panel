const express = require('express');
const router = express.Router();
const { Menu } = require('../models/models');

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
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── GET /api/menu/flat  → flat list (used by admin panel dropdowns) ───────────
router.get('/flat', async (req, res) => {
  try {
    const items = await Menu.find().sort({ sequence: 1 });
    return res.json({ success: true, data: items });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── GET /api/menu/:id  → single item ─────────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const item = await Menu.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Not found' });
    res.json({ success: true, data: item });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── POST /api/menu  → create ──────────────────────────────────────────────────
router.post('/', async (req, res) => {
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
    res.status(201).json({ success: true, data: item });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// ── PUT /api/menu/:id  → update ───────────────────────────────────────────────
router.put('/:id', async (req, res) => {
  try {
    const item = await Menu.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!item) return res.status(404).json({ success: false, message: 'Not found' });
    res.json({ success: true, data: item });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// ── DELETE /api/menu/:id  → delete item + all its descendants ─────────────────
router.delete('/:id', async (req, res) => {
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

    res.json({ success: true, message: `Deleted ${idsToDelete.length} item(s)` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;