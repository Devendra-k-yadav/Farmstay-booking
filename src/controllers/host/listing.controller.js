const { Listing } = require("../../models/listing");
const createS3Client = require("../../config/s3");
const { PutObjectCommand, DeleteObjectCommand } = require("@aws-sdk/client-s3");
const { randomString } = require("../../utils/stringUtils");
const { imageSize } = require("image-size");
const { KYC } = require("../../models/kyc");
const { PayoutAccount } = require("../../models/payoutAccount");

// ================= CREATE LISTING =================
const createListing = async (req, res) => {
  const { id: userId } = req.user;

  let location = req.body.location || {};

if (location?.lat && location?.lng) {
  const lat = parseFloat(location.lat);
  const lng = parseFloat(location.lng);

  location.lat = lat;
  location.lng = lng;

  location.locationPoint = {
    type: "Point",
    coordinates: [lng, lat],
  };
} else {
    delete location.locationPoint;
  }

  const listing = await Listing.create({
    hostId: userId,
    propertyType: req.body.propertyType,
    basics: req.body.basics,
    location,
    status: "draft",
  });

  res.status(201).json({
    success: true,
    data: { listingId: listing._id, status: listing.status },
  });
};

// ================= UPDATE LISTING =================
const updateListing = async (req, res) => {
  const { id } = req.params;
  const { step } = req.body;
  const { id: userId } = req.user;

  const listing = await Listing.findOne({ _id: id, hostId: userId });
  if (!listing) {
    return res.status(404).json({ success: false, message: "Listing not found" });
  }

  const updateData = {};

  if (step === 1) updateData.basics = req.body.basics;

  if (step === 3) {
  const location = { ...req.body.location };

  if (location?.lat && location?.lng) {
    const lat = parseFloat(location.lat);
    const lng = parseFloat(location.lng);

    location.lat = lat;
    location.lng = lng;

    location.locationPoint = {
      type: "Point",
      coordinates: [lng, lat], // IMPORTANT: lng first
    };
  } else {
    location.locationPoint = undefined;
  }

  updateData.location = location;
}

  if (step === 5) updateData.pricing = req.body.pricing;
  if (step === 7) updateData.amenities = req.body.amenities;
  if (step === 8) updateData.rules = req.body.rules;

  const updated = await Listing.findByIdAndUpdate(
    id,
    { $set: updateData },
    { new: true }
  );

  res.json({ success: true, data: updated });
};

// ================= UPLOAD PHOTOS =================
const uploadPhotos = async (req, res) => {
  const { id } = req.params;
  const { id: userId } = req.user;

  const listing = await Listing.findOne({ _id: id, hostId: userId });
  if (!listing) {
    return res.status(404).json({ success: false, message: "Listing not found" });
  }

  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ success: false, message: "No files uploaded" });
  }

  const s3 = createS3Client();
  const uploadedPhotos = [];

  await Promise.all(
    req.files.map(async (file) => {
      const key = `listings/${id}/${randomString()}-${file.originalname}`;

      await s3.send(new PutObjectCommand({
        Bucket: process.env.AWS_BUCKET_NAME,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
      }));

      const dimensions = imageSize(file.buffer);

      uploadedPhotos.push({
        url: `https://${process.env.AWS_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`,
        thumbnailUrl: `https://${process.env.AWS_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`,
        width: dimensions.width,
        height: dimensions.height,
      });
    })
  );

  if (listing.photos.length === 0 && uploadedPhotos.length > 0) {
    uploadedPhotos[0].isCover = true;
  }

  listing.photos.push(...uploadedPhotos);
  await listing.save();

  res.json({
    success: true,
    data: { photos: listing.photos },
  });
};

// ================= DELETE PHOTO =================
const deletePhoto = async (req, res) => {
  const { id, photoId } = req.params;
  const { id: userId } = req.user;

  const listing = await Listing.findOne({ _id: id, hostId: userId });
  if (!listing) {
    return res.status(404).json({ success: false, message: "Listing not found" });
  }

  const photo = listing.photos.id(photoId);
  if (!photo) {
    return res.status(404).json({ success: false, message: "Photo not found" });
  }

  const s3 = createS3Client();
  const key = photo.url.split(".amazonaws.com/")[1];

  await s3.send(new DeleteObjectCommand({
    Bucket: process.env.AWS_BUCKET_NAME,
    Key: key,
  }));

  listing.photos.pull(photoId);
  await listing.save();

  res.json({
    success: true,
    message: "Photo deleted successfully",
  });
};

// ================= SET COVER =================
const setCoverPhoto = async (req, res) => {
  const { id, photoId } = req.params;
  const { id: userId } = req.user;

  const listing = await Listing.findOne({ _id: id, hostId: userId });
  if (!listing) {
    return res.status(404).json({ success: false, message: "Listing not found" });
  }

  const photo = listing.photos.id(photoId);
  if (!photo) {
    return res.status(404).json({ success: false, message: "Photo not found" });
  }

  listing.photos.forEach((p) => (p.isCover = false));
  photo.isCover = true;

  await listing.save();

  res.json({
    success: true,
    message: "Cover photo updated",
    data: listing.photos,
  });
};

const getMyFarmhouseListings = async (req, res) => {
  try {
    const { id: userId } = req.user;

    const listings = await Listing.find({
      hostId: userId,
      isDeleted: false,
    }).sort({ createdAt: -1 });

    res.json({
      success: true,
      count: listings.length,
      data: listings,
    });

  } catch (error) {
    console.error("Get listings error:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};
// ================= SUBMIT LISTING =================
const submitListing = async (req, res) => {
  try {
    const { id } = req.params;
    const { id: userId } = req.user;

    const listing = await Listing.findOne({
      _id: id,
      hostId: userId,
      isDeleted: false,
    });

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: "Listing not found or unauthorized",
      });
    }

    // ✅ KYC CHECK
    const kyc = await KYC.findOne({ userId });
    if (!kyc || kyc.status !== "approved") {
      return res.status(400).json({
        success: false,
        message: "Complete KYC before submitting listing",
      });
    }

    // ✅ PAYOUT CHECK
    const payout = await PayoutAccount.findOne({ userId });
    if (!payout || payout.status !== "approved") {
      return res.status(400).json({
        success: false,
        message: "Complete payout setup before submitting listing",
      });
    }

    // ✅ DATA VALIDATION
    if (
      !listing.propertyType ||
      !listing.basics?.title ||
      !listing.basics?.description ||
      !listing.location ||
      !listing.photos?.length ||
      !listing.pricing?.basePrice ||
      !listing.amenities?.selected?.length ||
      !listing.rules
    ) {
      return res.status(400).json({
        success: false,
        message: "Complete all listing steps before submitting",
      });
    }

    listing.status = "pending_review";
    listing.submittedAt = new Date();

    await listing.save();

    res.json({
      success: true,
      message: "Listing submitted successfully",
      data: listing,
    });

  } catch (error) {
    console.error("Submit listing error:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

const deleteFarmhouseListing = async (req, res) => {
  try {
    const { id } = req.params;
    const { id: userId } = req.user;

    const listing = await Listing.findOne({
      _id: id,
      hostId: userId,
      isDeleted: false,
    });

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: "Listing not found or unauthorized",
      });
    }

    listing.isDeleted = true;
    await listing.save();

    res.json({
      success: true,
      message: "Listing deleted successfully",
    });

  } catch (error) {
    console.error("Delete listing error:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};
// ================= EXPORT =================
module.exports = {
  createListing,
  updateListing,
  uploadPhotos,
  deletePhoto,
  setCoverPhoto,
  getMyFarmhouseListings,
  submitListing,
  deleteFarmhouseListing,
};