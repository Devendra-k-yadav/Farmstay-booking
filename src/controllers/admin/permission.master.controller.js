const { PermissionMaster } = require("../../models/permissionMaster");
const { User } = require("../../models/user");

exports.createPermissionModule = async (req, res) => {
  const { module, roleType, actions } = req.body;

  const exists = await PermissionMaster.findOne({ module, roleType });
  if (exists) {
    return res.status(400).json({ success: false, message: "Module already exists for this role type" });
  }

  const newModule = await PermissionMaster.create({
    module,
    roleType,
    actions,
  });

  res.status(201).json({
    success: true,
    message: "Permission module created",
    data: newModule,
  });
};

exports.updatePermissionModule = async (req, res) => {
  const { module, roleType, actions } = req.body;

  const updated = await PermissionMaster.findByIdAndUpdate(
    req.params.id,
    { module, roleType, actions },
    { new: true }
  );

  if (!updated) {
    return res.status(404).json({ success: false, message: "Permission module not found" });
  }

  res.json({
    success: true,
    message: "Permission module updated",
    data: updated,
  });
};

exports.deletePermissionModule = async (req, res) => {
  const deleted = await PermissionMaster.findByIdAndDelete(req.params.id);

  if (!deleted) {
    return res.status(404).json({ success: false, message: "Permission module not found" });
  }

  res.json({ success: true, message: "Permission module deleted" });
};

exports.getAllPermissionModules = async (req, res) => {
  const { roleType } = req.query;

  if (!roleType || !["sub-admin", "sub-host"].includes(roleType)) {
    return res.status(400).json({
      success: false,
      message: "roleType must be sub-admin or sub-host",
    });
  }

  const modules = await PermissionMaster.find({ roleType }).sort({ module: 1 });

  res.json({ success: true, data: modules });
};

exports.getPermissionModuleById = async (req, res) => {
  const module = await PermissionMaster.findOne({ _id: req.params.id });

  if (!module) {
    return res.status(404).json({
      success: false,
      message: "Permission module not found",
    });
  }

  res.json({ success: true, data: module });
}

exports.assignPermissions = async (req, res) => {
  const { userId, permissions } = req.body;

  const targetUser = await User.findById(userId);
  if (!targetUser || !targetUser.roles.includes("sub-admin")) {
    return res.status(403).json({
      success: false,
      message: "Admin can assign permissions only to sub-admin.",
    });
  }

  const modules = await PermissionMaster.find({ roleType: "sub-admin" });
  const allowedKeys = modules.flatMap((m) => m.actions.map((a) => a.key));

  const invalidPermissions = permissions.filter((p) => !allowedKeys.includes(p));

  if (invalidPermissions.length > 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid permissions for sub-admin.",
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

  if (!targetUser) {
    return res.status(404).json({
      success: false,
      message: "User not found",
    });
  }

  // 🔐 Only admin allowed
  if (!req.user.roles.includes("admin")) {
    return res.status(403).json({
      success: false,
      message: "Admin access required",
    });
  }

  // 🔐 Admin can manage only sub-admin
  if (!targetUser.roles.includes("sub-admin")) {
    return res.status(403).json({
      success: false,
      message: "Admin can revoke permissions only from sub-admin.",
    });
  }

  await User.findByIdAndUpdate(userId, {
    $pull: { permissions: { $in: permissions } },
    $inc: { permissionVersion: 1 },
  });

  res.json({
    success: true,
    message: "Permissions revoked successfully",
  });
};
