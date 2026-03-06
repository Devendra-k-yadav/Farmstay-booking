const { User } = require("../../models/user");

const getMyProfile = async (req, res) => {
  const { id: userId } = req.user;

  const user = await User.findById(userId).select("firstName lastName email phone imageUrl roles");

  if (!user) return res.status(404).json({ success: false, message: "User not found" });

  res.json({ success: true, data: user });
};


module.exports = {
  getMyProfile
};
