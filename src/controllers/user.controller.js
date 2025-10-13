const { User } = require("../models/user");

const getUserProfile = async (req, res) => {
  const { id: userId } = req.user;

  const user = await User.findById(userId).select("-password").lean();
  if (!user)
    return res.status(404).json({ success: false, message: "User not found." });

  res.json({ success: true, data: user });
};

module.exports = {
  getUserProfile,
};
