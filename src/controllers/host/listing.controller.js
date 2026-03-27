const { Listing } = require("../../models/listing");
const createS3Client = require("../../config/s3");
const { PutObjectCommand, DeleteObjectCommand } = require("@aws-sdk/client-s3");
const { randomString } = require("../../utils/stringUtils");
const { imageSize } = require("image-size");
const { KYC } = require("../../models/kyc");
const { PayoutAccount } = require("../../models/payoutAccount");

// ================= CREATE LISTING =================
const createListing = async (req, res) => {
  try {
    const { id: userId } = req.user;

    const listing = await Listing.create({
      hostId: userId,
      status: "draft",
      onboardingStep: 1,
    });

    res.status(201).json({
      success: true,
      data: { listingId: listing._id },
    });
  } catch (error) {
    console.error("Create listing error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ================= UPDATE LISTING =================
const updateListing = async (req, res) => {
  try {
    const { id } = req.params;
    const { step } = req.body;
    const { id: userId } = req.user;

    const listing = await Listing.findOne({ _id: id, hostId: userId });

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: "Listing not found",
      });
    }

    // 🚨 STRICT STEP FLOW
    if (step > listing.onboardingStep + 1) {
      return res.status(400).json({
        success: false,
        message: `Complete step ${listing.onboardingStep} first`,
      });
    }

    const updateData = {};

    // STEP 1 → BASICS
    if (step === 1) {
      updateData.propertyType = req.body.propertyType;
      updateData.basics = { ...listing.basics, ...req.body.basics };
    }

    // STEP 2 → LOCATION
    if (step === 2) {
  const { lat, lng, ...rest } = req.body.location || {};

  const location = { ...rest };

  // ✅ Only add GeoJSON if both exist
  if (lat && lng) {
    location.locationPoint = {
      type: "Point",
      coordinates: [parseFloat(lng), parseFloat(lat)],
    };
  }

  // ✅ Safety: remove invalid locationPoint
  if (
    location.locationPoint &&
    !location.locationPoint.coordinates
  ) {
    delete location.locationPoint;
  }

  updateData.location = location;
}

    // STEP 4 → PRICING
    if (step === 4) {
      updateData.pricing = { ...listing.pricing, ...req.body.pricing };
    }

    // STEP 6 → AMENITIES
    if (step === 6) {
      updateData.amenities = req.body.amenities;
    }

    // STEP 7 → RULES
    if (step === 7) {
      updateData.rules = req.body.rules;
    }

    updateData.lastDraftSavedAt = new Date();

    updateData.onboardingStep = Math.max(
      listing.onboardingStep,
      step + 1
    );

    const updated = await Listing.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true }
    );

    res.json({
      success: true,
      stepCompleted: step,
      nextStep: updated.onboardingStep,
      data: updated,
    });
  } catch (error) {
    console.error("Update listing error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ================= UPLOAD PHOTOS =================
const uploadPhotos = async (req, res) => {
  try {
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

    // set cover automatically
    if (listing.photos.length === 0 && uploadedPhotos.length > 0) {
      uploadedPhotos[0].isCover = true;
    }

    listing.photos.push(...uploadedPhotos);

    // move step
    if (listing.onboardingStep < 4) {
      listing.onboardingStep = 4;
    }

    listing.lastDraftSavedAt = new Date();

    await listing.save();

    res.json({
      success: true,
      data: { photos: listing.photos },
    });

  } catch (error) {
    console.error("Upload photos error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ================= DELETE PHOTO =================
const deletePhoto = async (req, res) => {
  try {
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

  } catch (error) {
    console.error("Delete photo error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ================= SET COVER =================
const setCoverPhoto = async (req, res) => {
  try {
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

  } catch (error) {
    console.error("Set cover error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ================= AVAILABILITY =================
const setAvailability = async (req, res) => {
  try {
    const { id } = req.params;
    const { id: userId } = req.user;
    const { dates } = req.body;

    const listing = await Listing.findOne({ _id: id, hostId: userId });

    if (!listing) {
      return res.status(404).json({ success: false, message: "Listing not found" });
    }

    listing.availability = dates;

    if (listing.onboardingStep < 6) {
      listing.onboardingStep = 6;
    }

    listing.lastDraftSavedAt = new Date();

    await listing.save();

    res.json({
      success: true,
      message: "Availability saved",
      nextStep: listing.onboardingStep,
    });

  } catch (error) {
    console.error("Availability error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ================= PROGRESS =================
const getListingProgress = async (req, res) => {
  try {
    const { id } = req.params;
    const { id: userId } = req.user;

    const listing = await Listing.findOne({ _id: id, hostId: userId });

    if (!listing) {
      return res.status(404).json({ success: false });
    }

    res.json({
      success: true,
      currentStep: listing.onboardingStep,
      progress: {
        basics: !!listing.basics?.title,
        location: !!listing.location?.district,
        photos: listing.photos.length > 0,
        pricing: !!listing.pricing?.basePrice,
        availability: listing.availability?.length > 0,
        amenities: listing.amenities.length > 0,
        rules: !!listing.rules,
      },
    });

  } catch (error) {
    console.error("Progress error:", error);
    res.status(500).json({ success: false });
  }
};

// ================= GET MY LISTINGS =================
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
    res.status(500).json({ success: false });
  }
};

// ================= SUBMIT =================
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
        message: "Listing not found",
      });
    }

    if (listing.onboardingStep < 8) {
      return res.status(400).json({
        success: false,
        message: "Complete all steps",
      });
    }

    const kyc = await KYC.findOne({ userId });
    const payout = await PayoutAccount.findOne({ userId });

    if (!kyc || kyc.status !== "approved") {
      return res.status(400).json({ message: "KYC required" });
    }

    if (!payout || payout.status !== "approved") {
      return res.status(400).json({ message: "Payout required" });
    }

    if (
      !listing.propertyType ||
      !listing.basics?.title ||
      !listing.basics?.description ||
      !listing.location ||
      !listing.photos?.length ||
      !listing.pricing?.basePrice ||
      !listing.amenities?.length ||
      !listing.rules
    ) {
      return res.status(400).json({
        success: false,
        message: "Incomplete data",
      });
    }

    listing.status = "pending_review";
    listing.submittedAt = new Date();

    await listing.save();

    res.json({
      success: true,
      message: "Listing submitted successfully",
    });

  } catch (error) {
    console.error("Submit error:", error);
    res.status(500).json({ success: false });
  }
};

// ================= DELETE LISTING =================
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
      return res.status(404).json({ success: false });
    }

    listing.isDeleted = true;

    await listing.save();

    res.json({
      success: true,
      message: "Listing deleted",
    });

  } catch (error) {
    console.error("Delete listing error:", error);
    res.status(500).json({ success: false });
  }
};

// ================= EXPORT =================
module.exports = {
  createListing,
  updateListing,
  uploadPhotos,
  deletePhoto,
  setCoverPhoto,
  setAvailability,
  getListingProgress,
  getMyFarmhouseListings,
  submitListing,
  deleteFarmhouseListing,
};