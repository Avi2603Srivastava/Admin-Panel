const { RecentActivity } = require("../models/models");

/**
 * Safely record an admin/CMS activity entry into RecentActivity without
 * throwing errors that could disrupt the primary API response.
 */
async function logActivity(
  req,
  {
    title,
    description = "",
    module = "CMS",
    action = "info",
    targetId = "",
    targetType = "",
    category = "",
    metadata = null,
    actor = null,
  } = {}
) {
  try {
    if (!title) return null;
    const user = actor || req?.user || {};
    const adminName =
      [user.firstName, user.lastName].filter(Boolean).join(" ").trim() ||
      user.name ||
      user.email ||
      "System";
    const forwarded = req?.headers?.["x-forwarded-for"];
    const ipAddress =
      (typeof forwarded === "string" ? forwarded.split(",")[0].trim() : "") ||
      req?.ip ||
      "";

    return await RecentActivity.create({
      title,
      description,
      module,
      category: category || module,
      action,
      adminId: user._id || user.id || null,
      adminName,
      adminEmail: user.email || "",
      targetId: targetId ? String(targetId) : "",
      targetType: targetType || module,
      ipAddress,
      metadata,
      date: new Date(),
      isActive: true,
    });
  } catch (err) {
    console.warn("Activity log warning:", err.message);
    return null;
  }
}

module.exports = { logActivity };
