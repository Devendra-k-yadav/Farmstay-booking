const { PermissionMaster } = require("../../models/permissionMaster");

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
