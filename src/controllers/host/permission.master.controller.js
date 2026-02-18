const { PermissionMaster } = require("../../models/permissionMaster");
const { User } = require("../../models/user");

exports.getAllPermissionModules = async (req, res) => {
  const modules = await PermissionMaster.find({ roleType: "sub-host" }).sort({ module: 1 });

  res.json({ success: true, data: modules });
};

exports.getPermissionModuleById = async (req, res) => {
  const module = await PermissionMaster.findOne({ _id: req.params.id, roleType: "sub-host" });

  if (!module) {
    return res.status(404).json({
      success: false,
      message: "Permission module not found",
    });
  }

  res.json({ success: true, data: module });
};

exports.assignPermissions = async (req, res) => {
  const { userId, permissions } = req.body;

  const targetUser = await User.findById(userId);

  if (!targetUser || !targetUser.roles.includes("sub-host")) {
    return res.status(403).json({
      success: false,
      message: "Host can assign permissions only to sub-host.",
    });
  }

  const modules = await PermissionMaster.find({ roleType: "sub-host" });
  const allowedKeys = modules.flatMap((m) => m.actions.map((a) => a.key));

  const invalidPermissions = permissions.filter((p) => !allowedKeys.includes(p));

  if (invalidPermissions.length > 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid permissions for sub-host.",
      invalid: invalidPermissions,
    });
  }

  targetUser.permissions = permissions;
  targetUser.permissionVersion += 1;
  await targetUser.save();

  res.json({
    success: true,
    message: "Permissions updated successfully.",
    permissions,
  });
};

exports.revokePermission = async (req, res) => {
  const { userId, permissions } = req.body;

  if (!Array.isArray(permissions) || permissions.length === 0) {
    return res.status(400).json({
      success: false,
      message: "Permissions array is required",
    });
  }

  const targetUser = await User.findById(userId);

  if (!targetUser || !targetUser.roles.includes("sub-host")) {
    return res.status(403).json({
      success: false,
      message: "Host can revoke only from sub-host",
    });
  }

  targetUser.permissions = targetUser.permissions.filter(
    (perm) => !permissions.includes(perm)
  );

  targetUser.permissionVersion += 1;

  await targetUser.save();

  res.json({
    success: true,
    message: "Permissions revoked successfully",
    permissions: targetUser.permissions,
  });
};
