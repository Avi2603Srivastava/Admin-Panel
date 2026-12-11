const router = require('express').Router();
const { Contact, WebsiteSettings } = require('../models/models');
const { protect, requirePermission } = require('../middleware/auth');
const sendEmail = require('../utils/sendEmail');
const { logActivity } = require('../utils/activityLogger');

const escapeHtml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

// PUBLIC POST /api/contacts  – website visitor inquiry submission
router.post('/', async (req, res) => {
  try {
    const { name, email, phone, subject, message, source, priority } = req.body;
    if (!name || !email || !message) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and message are required',
      });
    }

    const contact = await Contact.create({
      name: String(name).trim(),
      email: String(email).trim().toLowerCase(),
      phone: phone ? String(phone).trim() : '',
      subject: subject ? String(subject).trim() : 'General Inquiry',
      message: String(message).trim(),
      source: source ? String(source).trim() : 'website',
      priority: ['low', 'medium', 'high'].includes(priority) ? priority : 'medium',
      status: 'new',
    });

    await logActivity(req, {
      title: `New Contact Inquiry: ${contact.subject}`,
      description: `From ${contact.name} (${contact.email})`,
      module: 'Contacts',
      action: 'create',
      targetId: contact._id,
      actor: { name: contact.name, email: contact.email },
    });

    // Dispatch admin notification email when recipient + SMTP/nodemailer are configured
    let emailNotified = false;
    let emailNotice = '';
    try {
      const settings = await WebsiteSettings.findOne({ key: 'default' }).select('contactEmail siteName');
      const recipient = settings?.contactEmail || process.env.EMAIL_USER || process.env.SMTP_USER;
      if (recipient) {
        const mailRes = await sendEmail(
          recipient,
          `[${settings?.siteName || 'CMS Pro'}] New Contact Inquiry: ${contact.subject}`,
          `<p><strong>From:</strong> ${escapeHtml(contact.name)} (${escapeHtml(contact.email)})</p>
           ${contact.phone ? `<p><strong>Phone:</strong> ${escapeHtml(contact.phone)}</p>` : ''}
           <p><strong>Priority:</strong> ${escapeHtml(contact.priority)}</p>
           <p><strong>Message:</strong></p>
           <p>${escapeHtml(contact.message).replace(/\n/g, '<br/>')}</p>`
        );
        if (mailRes && mailRes.success === false) {
          emailNotice = mailRes.message || 'Email notification not sent';
        } else {
          emailNotified = true;
        }
      } else {
        emailNotice = 'No admin contact email configured; inquiry saved in CMS.';
      }
    } catch (mailErr) {
      console.warn('Contact notification warning:', mailErr.message);
      emailNotice = 'Inquiry saved, but admin email notification could not be sent.';
    }

    res.status(201).json({ success: true, data: contact, emailNotified, emailNotice });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// Admin endpoints require authentication + contacts permission
router.use(protect, requirePermission('contacts'));

// GET /api/contacts
router.get('/', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      search = '',
      status,
      priority,
      startDate,
      endDate,
    } = req.query;

    const query = {};
    if (search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [
        { name: regex },
        { email: regex },
        { phone: regex },
        { subject: regex },
        { message: regex },
      ];
    }
    if (status && status !== 'all') query.status = status;
    if (priority && priority !== 'all') query.priority = priority;
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.createdAt.$lte = end;
      }
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));

    const [items, total, allCount, newCount, inProgressCount, resolvedCount, archivedCount] =
      await Promise.all([
        Contact.find(query)
          .sort({ createdAt: -1 })
          .skip((pageNum - 1) * limitNum)
          .limit(limitNum)
          .populate('repliedBy', 'firstName lastName email'),
        Contact.countDocuments(query),
        Contact.countDocuments(),
        Contact.countDocuments({ status: 'new' }),
        Contact.countDocuments({ status: 'in_progress' }),
        Contact.countDocuments({ status: 'resolved' }),
        Contact.countDocuments({ status: 'archived' }),
      ]);

    res.json({
      success: true,
      data: items,
      total,
      page: pageNum,
      pages: Math.max(1, Math.ceil(total / limitNum)),
      counts: {
        all: allCount,
        new: newCount,
        in_progress: inProgressCount,
        resolved: resolvedCount,
        archived: archivedCount,
      },
    });
  } catch (err) {
    console.error('Contacts error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// GET /api/contacts/:id
router.get('/:id', async (req, res) => {
  try {
    const item = await Contact.findById(req.params.id).populate(
      'repliedBy',
      'firstName lastName email'
    );
    if (!item) return res.status(404).json({ success: false, message: 'Contact not found' });
    res.json({ success: true, data: item });
  } catch (err) {
    console.error('Contacts error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// PATCH /api/contacts/:id/status  – update status, priority, internal notes
router.patch('/:id/status', async (req, res) => {
  try {
    const updates = {};
    if (req.body.status && ['new', 'in_progress', 'resolved', 'archived'].includes(req.body.status)) {
      updates.status = req.body.status;
    }
    if (req.body.priority && ['low', 'medium', 'high'].includes(req.body.priority)) {
      updates.priority = req.body.priority;
    }
    if (req.body.notes !== undefined) {
      updates.notes = String(req.body.notes);
    }

    const updated = await Contact.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!updated) return res.status(404).json({ success: false, message: 'Contact not found' });

    await logActivity(req, {
      title: `Updated inquiry status: ${updated.name}`,
      description: `Status: ${updated.status}, Priority: ${updated.priority}`,
      module: 'Contacts',
      action: 'update',
      targetId: updated._id,
    });

    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// POST /api/contacts/:id/reply  – record reply & optionally send via nodemailer
router.post('/:id/reply', async (req, res) => {
  try {
    const { replyMessage, subject } = req.body;
    if (!replyMessage || !String(replyMessage).trim()) {
      return res.status(400).json({ success: false, message: 'Reply message is required' });
    }

    const contact = await Contact.findById(req.params.id);
    if (!contact) return res.status(404).json({ success: false, message: 'Contact not found' });

    let emailSent = false;
    let emailNotice = '';
    try {
      const emailResult = await sendEmail(
        contact.email,
        subject || `Re: ${contact.subject || 'Your Inquiry'}`,
        `<p>Hi ${contact.name},</p><p>${String(replyMessage).replace(/\n/g, '<br/>')}</p>`
      );
      if (emailResult && emailResult.success === false) {
        emailNotice = emailResult.message || 'Email service not configured; reply saved to CRM.';
      } else {
        emailSent = true;
      }
    } catch (mailErr) {
      console.warn('Contact reply email warning:', mailErr.message);
      emailNotice = 'Reply saved, but email delivery failed. Please verify SMTP configuration.';
    }

    contact.replyMessage = String(replyMessage).trim();
    contact.repliedAt = new Date();
    contact.repliedBy = req.user?._id || null;
    if (contact.status === 'new' || contact.status === 'in_progress') {
      contact.status = 'resolved';
    }
    await contact.save();

    await logActivity(req, {
      title: `Replied to inquiry: ${contact.name}`,
      description: emailSent ? 'Reply sent via email & saved' : 'Reply saved in CMS',
      module: 'Contacts',
      action: 'reply',
      targetId: contact._id,
    });

    res.json({
      success: true,
      data: contact,
      emailSent,
      emailNotice,
    });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// DELETE /api/contacts/:id
router.delete('/:id', async (req, res) => {
  try {
    const item = await Contact.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Contact not found' });

    await logActivity(req, {
      title: `Deleted contact inquiry: ${item.name}`,
      description: `Email: ${item.email}`,
      module: 'Contacts',
      action: 'delete',
      targetId: item._id,
    });

    res.json({ success: true, message: 'Inquiry deleted successfully' });
  } catch (err) {
    console.error('Contacts error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

module.exports = router;
