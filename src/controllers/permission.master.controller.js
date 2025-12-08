const { PermissionMaster } = require("../models/permissionMaster");

exports.getAllPermissionModules = async (req, res) => {
  const { roles } = req.user;
  let filter = {};

  // Admin and Sub-admin → can see ALL modules
  if (roles.includes("admin") || roles.includes("sub-admin")) {
    filter = {};
  } else if (roles.includes("host") || roles.includes("sub-host")) {
    filter = { roleType: "host" };
  }

  const modules = await PermissionMaster.find(filter).sort({ module: 1 });

  res.json({ success: true, data: modules });
};

exports.getPermissionModuleById = async (req, res) => {
  const { roles } = req.user;
  const module = await PermissionMaster.findById(req.params.id);

  if (!module) return res.status(404).json({ success: false, message: "Permission module not found" });
  
  // ADMIN → allowed to access ALL modules
  if (roles.includes("admin") || roles.includes("sub-admin")) {
    return res.json({ success: true, data: module });
  }

  // HOST/SUB-HOST → allow only host modules
  if ((roles.includes("host") || roles.includes("sub-host")) && module.roleType === "host") {
    return res.json({ success: true, data: module });
  }

  res.status(403).json({ success: false, message: "You are not allowed to access this module" });
};
