const { HostAccount } = require("../../models/hostAccount");
const { User } = require("../../models/user");

const createHostAccount = async (req, res) => {
  const userId = req.user.id;

  const profile = await HostAccount.findOneAndUpdate(
    { userId },
    {
      address: req.body.address,
      bankDetails: req.body.bankDetails,
      aboutHost: req.body.aboutHost,
    },
    { upsert: true, new: true }
  );

  await User.findByIdAndUpdate(userId, { hostOnboardingStep: 4 });

  res.json({ success: true, data: profile });
};

module.exports = {
  createHostAccount,
};
