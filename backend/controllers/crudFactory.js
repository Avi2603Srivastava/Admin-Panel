/**
 * crudFactory(Model, options)
 * Generates standard GET / POST / PUT / DELETE handlers.
 * options.searchFields – array of field names to search by text query
 * options.moduleName – optional module label for automatic activity logging
 */
const { logActivity } = require('../utils/activityLogger');

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const sanitizeFilters = (rawFilters = {}) => {
  const safe = {};
  for (const [key, val] of Object.entries(rawFilters)) {
    if (!key || key.startsWith('$') || key.includes('.')) continue;
    if (val === undefined || val === null || val === '') continue;
    if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
      safe[key] = val;
    }
  }
  return safe;
};

const crudFactory = (Model, options = {}) => {
  const { searchFields = ['title'], moduleName = Model?.modelName || 'CMS' } = options;

  const getLabel = (item) =>
    item?.title || item?.pageTitle || item?.pageHeading || item?.name || item?.email || item?._id;

  return {
    getAll: async (req, res) => {
      try {
        const { page = 1, limit = 20, search, isActive, ...filters } = req.query;
        const pageNum = Math.max(1, Number(page) || 1);
        const limitNum = Math.min(200, Math.max(1, Number(limit) || 20));
        const query = {};
        if (search && String(search).trim()) {
          const safeRegex = new RegExp(escapeRegex(String(search).trim()), 'i');
          query.$or = searchFields.map((f) => ({ [f]: safeRegex }));
        }
        if (isActive !== undefined && isActive !== '') query.isActive = isActive === 'true';
        Object.assign(query, sanitizeFilters(filters));

        const [items, total] = await Promise.all([
          Model.find(query)
            .sort({ order: 1, createdAt: -1 })
            .skip((pageNum - 1) * limitNum)
            .limit(limitNum),
          Model.countDocuments(query),
        ]);
        res.json({ success: true, data: items, total, page: pageNum, pages: Math.ceil(total / limitNum) });
      } catch (err) {
        console.error(`crudFactory getAll error (${moduleName}):`, err.message);
        res.status(500).json({ success: false, message: 'Internal server error' });
      }
    },

    // GET /:id
    getOne: async (req, res) => {
      try {
        const item = await Model.findById(req.params.id);
        if (!item) return res.status(404).json({ success: false, message: 'Not found' });
        res.json({ success: true, data: item });
      } catch (err) {
        console.error(`crudFactory getOne error (${moduleName}):`, err.message);
        res.status(500).json({ success: false, message: 'Internal server error' });
      }
    },

    // POST /
    create: async (req, res) => {
      try {
        const item = await Model.create(req.body);
        if (req.user && moduleName !== 'RecentActivity') {
          await logActivity(req, {
            title: `Created ${moduleName}: ${getLabel(item)}`,
            description: `Added new ${moduleName} item`,
            module: moduleName,
            action: 'create',
            targetId: item._id,
          });
        }
        res.status(201).json({ success: true, data: item });
      } catch (err) {
        res.status(400).json({ success: false, message: err.message });
      }
    },

    // PUT /:id
    update: async (req, res) => {
      try {
        const item = await Model.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
        if (!item) return res.status(404).json({ success: false, message: 'Not found' });
        if (req.user && moduleName !== 'RecentActivity') {
          await logActivity(req, {
            title: `Updated ${moduleName}: ${getLabel(item)}`,
            description: `Modified ${moduleName} record`,
            module: moduleName,
            action: 'update',
            targetId: item._id,
          });
        }
        res.json({ success: true, data: item });
      } catch (err) {
        res.status(400).json({ success: false, message: err.message });
      }
    },

    // DELETE /:id
    remove: async (req, res) => {
      try {
        const item = await Model.findByIdAndDelete(req.params.id);
        if (!item) return res.status(404).json({ success: false, message: 'Not found' });
        if (req.user && moduleName !== 'RecentActivity') {
          await logActivity(req, {
            title: `Deleted ${moduleName}: ${getLabel(item)}`,
            description: `Removed ${moduleName} record`,
            module: moduleName,
            action: 'delete',
            targetId: item._id,
          });
        }
        res.json({ success: true, message: 'Deleted successfully' });
      } catch (err) {
        console.error(`crudFactory remove error (${moduleName}):`, err.message);
        res.status(500).json({ success: false, message: 'Internal server error' });
      }
    },

    // PATCH /:id/toggle-status
    toggleStatus: async (req, res) => {
      try {
        const item = await Model.findById(req.params.id);
        if (!item) return res.status(404).json({ success: false, message: 'Not found' });
        item.isActive = !item.isActive;
        await item.save();
        if (req.user && moduleName !== 'RecentActivity') {
          await logActivity(req, {
            title: `${item.isActive ? 'Activated' : 'Deactivated'} ${moduleName}: ${getLabel(item)}`,
            description: `Toggled active status to ${item.isActive}`,
            module: moduleName,
            action: 'toggle',
            targetId: item._id,
          });
        }
        res.json({ success: true, data: item });
      } catch (err) {
        console.error(`crudFactory toggleStatus error (${moduleName}):`, err.message);
        res.status(500).json({ success: false, message: 'Internal server error' });
      }
    },
  };
};

module.exports = crudFactory;