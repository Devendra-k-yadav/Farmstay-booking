const { HostAccount } = require("../../models/hostAccount");
const { User } = require("../../models/user");

const createHostAccount = async (req, res) => {
  const { id: userId } = req.user;

  const existingHostAccount = await HostAccount.findOne({ userId });

  if (existingHostAccount) {
    return res.status(400).json({ success: false, message: "Host account already submitted. Please update instead." });
  }

  const hostAccount = await HostAccount.create({
    userId,
    address: req.body.address,
    bankDetails: req.body.bankDetails,
    aboutHost: req.body.aboutHost,
  });

  await User.findByIdAndUpdate(userId, { hostOnboardingStep: 4 });

  res.json({ success: true, data: hostAccount });
};

const updateHostAccount = async (req, res) => {
  const { id: userId } = req.user;
  const updates = req.body;

  const hostAccount = await HostAccount.findOne({ userId }).lean();

  if (!hostAccount) {
    return res.status(404).json({
      success: false,
      message: "Host account not found. Please create it first."
    });
  }

  const updatedData = { ...hostAccount };

  if (updates.address) {
    updatedData.address = {
      ...hostAccount.address,
      ...updates.address,
    };
  }

  if (updates.bankDetails) {
    updatedData.bankDetails = {
      ...hostAccount.bankDetails,
      ...updates.bankDetails,
    };
  }

  if (updates.aboutHost) {
    updatedData.aboutHost = updates.aboutHost;
  }

  const savedHostAccount = await HostAccount.findOneAndUpdate(
    { userId },
    { $set: updatedData },
    { new: true }
  );

  await User.findByIdAndUpdate(userId, { hostOnboardingStep: 4 });

  return res.json({
    success: true,
    message: "Host account updated successfully",
    data: savedHostAccount
  });
};

module.exports = {
  createHostAccount,
  updateHostAccount,
};
