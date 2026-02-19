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

exports.updatePermissions = async (req, res) => {
  const { userId, permissions } = req.body;
  const { id: hostId } = req.user;

  const targetUser = await User.findById(userId);

  if (!targetUser) {
    return res.status(404).json({ success: false, message: "User not found" });
  }

  if (!targetUser.roles.includes("sub-host")) {
    return res.status(403).json({
      success: false,
      message: "Host can assign permissions only to sub-host.",
    });
  }

  if (!targetUser.createdBy || targetUser.createdBy.toString() !== hostId) {
    return res.status(403).json({
      success: false,
      message: "You can manage only your own sub-host users.",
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
