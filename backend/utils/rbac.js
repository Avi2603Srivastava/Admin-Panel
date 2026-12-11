const ALL_PERMISSIONS = [
  { key: "dashboard", label: "Dashboard Overview" },
  { key: "news", label: "News Management" },
  { key: "pages", label: "Pages Management" },
  { key: "menu", label: "Menu Management" },
  { key: "sliders", label: "Sliders Management" },
  { key: "media", label: "Media & Galleries" },
  { key: "popup", label: "Popups Management" },
  { key: "seo", label: "SEO Management" },
  { key: "contacts", label: "Contact Management" },
  { key: "settings", label: "Website Settings" },
  { key: "admins", label: "Admin Management & RBAC" },
  { key: "activity_logs", label: "Activity Logs" },
];

const ALL_PERMISSION_KEYS = ALL_PERMISSIONS.map((p) => p.key);

const ROLE_DEFAULT_PERMISSIONS = {
  superadmin: [...ALL_PERMISSION_KEYS],
  admin: [
    "dashboard",
    "news",
    "pages",
    "menu",
    "sliders",
    "media",
    "popup",
    "seo",
    "contacts",
    "settings",
    "activity_logs",
  ],
  editor: [
    "dashboard",
    "news",
    "pages",
    "menu",
    "sliders",
    "media",
    "popup",
    "seo",
    "contacts",
  ],
  viewer: [
    "dashboard",
    "news",
    "pages",
    "media",
    "seo",
    "contacts",
    "activity_logs",
  ],
};

function resolvePermissions(user) {
  if (!user) return [];
  if (user.role === "superadmin") return [...ALL_PERMISSION_KEYS];
  if (Array.isArray(user.permissions) && user.permissions.length > 0) {
    return user.permissions.filter((p) => ALL_PERMISSION_KEYS.includes(p));
  }
  return ROLE_DEFAULT_PERMISSIONS[user.role] || ROLE_DEFAULT_PERMISSIONS.admin;
}

function hasPermission(user, moduleKey) {
  if (!user) return false;
  if (user.role === "superadmin") return true;
  const perms = resolvePermissions(user);
  return perms.includes("*") || perms.includes(moduleKey);
}

module.exports = {
  ALL_PERMISSIONS,
  ALL_PERMISSION_KEYS,
  ROLE_DEFAULT_PERMISSIONS,
  resolvePermissions,
  hasPermission,
};
