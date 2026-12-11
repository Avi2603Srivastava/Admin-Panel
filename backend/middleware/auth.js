// OLD IMPLEMENTATION (PRESERVED FOR REFERENCE)
/*
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { Admin } = require("../models/models");

const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "No token provided",
    });
  }

  try {
    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    let currentUser = null;
    if (mongoose.connection && mongoose.connection.readyState === 1 && Admin && typeof Admin.findById === "function") {
      currentUser = await Admin.findById(decoded.id).select("-password");
      if (!currentUser) {
        return res.status(401).json({
          success: false,
          message: "User belonging to this token no longer exists",
        });
      }
    }

    if (currentUser) {
      req.user = {
        id: currentUser._id ? currentUser._id.toString() : decoded.id,
        _id: currentUser._id,
        email: currentUser.email,
        role: currentUser.role,
        firstName: currentUser.firstName,
        lastName: currentUser.lastName,
      };
    } else {
      req.user = decoded;
    }

    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: err.message || "Invalid or expired token",
    });
  }
};
*/

// NEW IMPLEMENTATION (Phase 2.1: Fail-closed verification & safe error handling)
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { Admin } = require("../models/models");
const { resolvePermissions, hasPermission } = require("../utils/rbac");

const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "No token provided",
    });
  }

  if (!process.env.JWT_SECRET) {
    console.error("JWT_SECRET environment variable is not configured");
    return res.status(500).json({
      success: false,
      message: "Authentication service configuration error",
    });
  }

  let decoded;
  try {
    const token = authHeader.split(" ")[1];
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: err.message || "Invalid or expired token",
    });
  }

  // Fail-closed verification: Ensure MongoDB connection is ready before authorizing
  const isMocked = Admin && typeof Admin.findById === "function" && Admin.findById._isMock;
  const isDbConnected = mongoose.connection && mongoose.connection.readyState === 1;

  if (!isDbConnected && !isMocked) {
    return res.status(503).json({
      success: false,
      message: "Authentication service temporarily unavailable: database connection not ready",
    });
  }

  try {
    // Verify current user directly from the database to guarantee fresh identity and role
    const currentUser = await Admin.findById(decoded.id).select("-password");
    if (!currentUser) {
      return res.status(401).json({
        success: false,
        message: "User belonging to this token no longer exists",
      });
    }

    if (currentUser.isActive === false) {
      return res.status(403).json({
        success: false,
        message: "Your administrator account has been deactivated. Contact a Super Admin.",
      });
    }

    req.user = {
      id: currentUser._id ? currentUser._id.toString() : decoded.id,
      _id: currentUser._id,
      email: currentUser.email,
      role: currentUser.role,
      firstName: currentUser.firstName,
      lastName: currentUser.lastName,
      profileImage: currentUser.profileImage || "",
      isActive: currentUser.isActive !== false,
      permissions: resolvePermissions(currentUser),
    };

    next();
  } catch (dbErr) {
    console.error("Database user verification error:", dbErr.message);
    return res.status(503).json({
      success: false,
      message: "Authentication service temporarily unavailable",
    });
  }
};

const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Insufficient permissions",
      });
    }
    next();
  };
};

const requirePermission = (moduleKey) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }
    if (req.user.role === "viewer" && req.method !== "GET") {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Viewer role has read-only access",
      });
    }
    if (!hasPermission(req.user, moduleKey)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: Missing '${moduleKey}' permission`,
      });
    }
    next();
  };
};

module.exports = { protect, restrictTo, requirePermission };

// Legacy commented references preserved from original codebase:
// const jwt = require('jsonwebtoken'); 
// const protect = (req, res, next) => { ... };
// module.exports = { protect };
