const { User } = require("../../models/user");
const { Farmhouse } = require("../../models/farmhouse");
const { FarmhouseReview } = require("../../models/farmhouseReview");

exports.getAllHosts = async (req, res) => {
  try {
    const hosts = await User.find({ roles: "host" })
      .select("firstName lastName email phone isHostVerified isActive createdAt");

    res.json({ success: true, data: hosts });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getHostDetails = async (req, res) => {
  try {
    const host = await User.findOne({
      _id: req.params.hostId,
      roles: "host",
    });

    if (!host) {
      return res.status(404).json({
        success: false,
        message: "Host not found",
      });
    }

    res.json({ success: true, data: host });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getHostProperties = async (req, res) => {
  try {
    const properties = await Farmhouse.find({
      ownerId: req.params.hostId,
      isDeleted: false,
    });

    res.json({ success: true, data: properties });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getHostReviews = async (req, res) => {
  try {
    const properties = await Farmhouse.find({
      ownerId: req.params.hostId,
      isDeleted: false,
    }).select("_id");

    const ids = properties.map((p) => p._id);

    const reviews = await FarmhouseReview.find({
      farmhouseId: { $in: ids },
    });

    res.json({ success: true, data: reviews });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateHostStatus = async (req, res) => {
  try {
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false",
      });
    }

    const host = await User.findOneAndUpdate(
      { _id: req.params.hostId, roles: "host" },
      { isActive },
      { new: true }
    );

    if (!host) {
      return res.status(404).json({
        success: false,
        message: "Host not found",
      });
    }

    res.json({ success: true, data: host });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updatePropertyStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const allowedStatuses = ["active", "suspended", "deactivated"];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status value",
      });
    }

    const property = await Farmhouse.findOneAndUpdate(
      { _id: req.params.propertyId, isDeleted: false },
      { status },
      { new: true }
    );

    if (!property) {
      return res.status(404).json({
        success: false,
        message: "Property not found",
      });
    }

    res.json({ success: true, data: property });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};