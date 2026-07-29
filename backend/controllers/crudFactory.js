/**
 * crudFactory(Model, options)
 * Generates standard GET / POST / PUT / DELETE handlers.
 * options.searchFields – array of field names to search by text query
 */
const crudFactory = (Model, options = {}) => {
  const { searchFields = ['title'] } = options;

  return {
    getAll: async (req, res) => {
      try {
        const { page = 1, limit = 20, search, isActive, ...filters } = req.query;
        const query = {};
        if (search) query.$or = searchFields.map((f) => ({ [f]: new RegExp(search, 'i') }));
        if (isActive !== undefined) query.isActive = isActive === 'true';
        Object.assign(query, filters);

        const [items, total] = await Promise.all([
          Model.find(query)
            .sort({ order: 1, createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(Number(limit)),
          Model.countDocuments(query),
        ]);
        res.json({ success: true, data: items, total, page: Number(page), pages: Math.ceil(total / limit) });
      } catch (err) {
        res.status(500).json({ success: false, message: err.message });
      }
    },

    // GET /:id
    getOne: async (req, res) => {
      try {
        const item = await Model.findById(req.params.id);
        if (!item) return res.status(404).json({ success: false, message: 'Not found' });
        res.json({ success: true, data: item });
      } catch (err) {
        res.status(500).json({ success: false, message: err.message });
      }
    },

    // POST /
    create: async (req, res) => {
      try {
        const item = await Model.create(req.body);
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
        res.json({ success: true, message: 'Deleted successfully' });
      } catch (err) {
        res.status(500).json({ success: false, message: err.message });
      }
    },

    // PATCH /:id/toggle-status
    toggleStatus: async (req, res) => {
      try {
        const item = await Model.findById(req.params.id);
        if (!item) return res.status(404).json({ success: false, message: 'Not found' });
        item.isActive = !item.isActive;
        await item.save();
        res.json({ success: true, data: item });
      } catch (err) {
        res.status(500).json({ success: false, message: err.message });
      }
    },
  };
};

module.exports = crudFactory;