const { Wishlist } = require("../models/wishlist");
const { Farmhouse } = require("../models/farmhouse");

exports.toggleWishlist = async (req, res) => {
  const { id: userId } = req.user;
  const { farmhouseId } = req.body;

  const farmhouseExists = await Farmhouse.exists({
    _id: farmhouseId,
    status: "active",
    isDeleted: false,
  });

  if (!farmhouseExists) {
    return res.status(404).json({ success: false, message: "Farmhouse not found or not active" });
  }

  const existing = await Wishlist.findOne({ userId, farmhouseId });

  if (existing) {
    await existing.deleteOne();

    return res.json({
      success: true,
      message: "Removed from wishlist",
      isWishlisted: false,
    });
  }

  await Wishlist.create({ userId, farmhouseId });

  res.json({
    success: true,
    message: "Added to wishlist",
    isWishlisted: true,
  });
};

exports.getMyWishlist = async (req, res) => {
  const { id: userId } = req.user;

  const wishlist = await Wishlist.find({ userId })
    .populate({
      path: "farmhouseId",
      match: { status: "active", isDeleted: false },
      select: "name pricePerNight location images",
    })
    .sort({ createdAt: -1 })
    .lean();

  const formatted = wishlist.map((item) => ({
    wishlistId: item._id,
    isWishlisted: true,
    addedAt: item.createdAt,
    farmhouse: item.farmhouseId,
  }));

  res.json({
    success: true,
    count: formatted.length,
    data: formatted,
  });
};
