const { User } = require("../models/user");
const { PermissionMaster } = require("../models/permissionMaster");

exports.getAllPermissionModules = async (req, res) => {
  const { roles } = req.user;

  if (roles.includes("admin")) {
    const modules = await PermissionMaster.find().sort({ module: 1 });

    return res.json({ success: true, data: modules });
  }

  if (roles.includes("host")) {
    const modules = await PermissionMaster.find({ roleType: "host" }).sort({ module: 1 });
    
    return res.json({ success: true, data: modules });
  }

  res.status(403).json({
    success: false,
    message: "You are not allowed to access permission modules",
  });
};

exports.getPermissionModuleById = async (req, res) => {
  const { roles } = req.user;

  const module = await PermissionMaster.findById(req.params.id);

  if (!module) {
    return res.status(404).json({ success: false, message: "Permission module not found" });
  }

  if (roles.includes("admin")) return res.json({ success: true, data: module });
  
  if (roles.includes("host") && module.roleType === "host") {
    return res.json({ success: true, data: module });
  }

  res.status(403).json({
    success: false,
    message: "You are not allowed to access this module",
  });
};

exports.assignPermissions = async (req, res) => {
  const { userId, permissions } = req.body;

  const targetUser = await User.findById(userId);
  if (!targetUser) {
    return res.status(404).json({ success: false, message: "User not found" });
  }

  const loggedInUser = req.user;

  if (loggedInUser.roles.includes("host")) {
    if (!targetUser.roles.includes("sub-host")) {
      return res.status(403).json({
        success: false,
        message: "Host can assign permissions only to sub-host.",
      });
    }
  } else if (loggedInUser.roles.includes("admin")) {
    if (!targetUser.roles.includes("sub-admin")) {
      return res.status(403).json({
        success: false,
        message: "Admin can assign permissions only to sub-admin.",
      });
    }
  } else {
    return res.status(403).json({
      success: false,
      message: "You are not authorized to assign permissions.",
    });
  }

  let roleType = null;

  if (targetUser.roles.includes("sub-host")) {
    roleType = "host";
  } else if (targetUser.roles.includes("sub-admin")) {
    roleType = "admin";
  } else {
    return res.status(400).json({
      success: false,
      message: "Target user has no sub-role for permissions.",
    });
  }

  const modules = await PermissionMaster.find({ roleType });

  const allowedKeys = modules.flatMap((m) => m.actions.map((a) => a.key));

  const invalidPermissions = permissions.filter((p) => !allowedKeys.includes(p));

  if (invalidPermissions.length > 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid permissions for this user type.",
      invalid: invalidPermissions,
    });
  }

  targetUser.permissions = permissions;
  targetUser.permissionVersion += 1;
  await targetUser.save();

  res.json({
    success: true,
    message: "Permissions updated successfully.",
    permissions: targetUser.permissions,
  });
};
