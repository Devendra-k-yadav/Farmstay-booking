const { User } = require("../../models/user");

exports.createSubAdmin = async (req, res) => {
  const { firstName, lastName, email, phone } = req.body;

  const exists = await User.findOne({ $or: [{ email }, { phone }] });

  if (exists) {
    return res.status(409).json({ success: false, message: "Email or phone already registered" });
  }

  const subAdmin = await User.create({
    firstName,
    lastName,
    email,
    phone,
    roles: ["user", "sub-admin"],
    createdBy: req.user._id,
    permissions: [],
    permissionVersion: 1,
  });

  res.status(201).json({
    success: true,
    message: "Sub-admin created successfully",
    data: subAdmin,
  });
};
