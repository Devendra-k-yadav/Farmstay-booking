const { Listing } = require("../../models/listing");
const createS3Client = require("../../config/s3");
const { PutObjectCommand, DeleteObjectCommand } = require("@aws-sdk/client-s3");
const { randomString } = require("../../utils/stringUtils");
const { imageSize } = require("image-size");
const { KYC } = require("../../models/kyc");
const { PayoutAccount } = require("../../models/payoutAccount");
const {
  validateListingStep1,
  validateListingLocation,
  validateListingPricing,
  validateListingAmenities,
  validateListingRules,
} = require("../../validations/listing.validation");

// ✅ STEP ORDER (GLOBAL)
const STEP_ORDER = [
  "basics",
  "location",
  "photos",
  "pricing",
  "availability",
  "amenities",
  "rules",
  "review",
];

// ================= CREATE LISTING =================
const createListing = async (req, res) => {
  try {
    const { id: userId } = req.user;

    const listing = await Listing.create({
  hostId: userId,
  status: "draft",
  onboardingProgress: {
    currentStep: "basics",
    completedSteps: [],
    lastUpdatedStep: null,
  },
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
const updateListingStep = async (req, res) => {
  try {
    const { id, stepName } = req.params;
    const { id: userId } = req.user;

    const listing = await Listing.findOne({ _id: id, hostId: userId });

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: "Listing not found",
      });
    }


    const step = STEP_ORDER.indexOf(stepName);

if (step === -1) {
  return res.status(400).json({
    success: false,
    message: "Invalid step",
  });
}

 // ================= VALIDATION =================
    let validationError;

    if (stepName === "basics") validationError = validateListingStep1(req.body);
    if (stepName === "location") validationError = validateListingLocation(req.body);
    if (stepName === "pricing") validationError = validateListingPricing(req.body);
    if (stepName === "amenities") validationError = validateListingAmenities(req.body);
    if (stepName === "rules") validationError = validateListingRules(req.body);

    if (validationError?.error) {
      return res.status(400).json({
        success: false,
        message: validationError.error.details[0].message,
      });
    }
    //  STRICT FLOW (same logic)
    const completedSteps = listing.onboardingProgress?.completedSteps || [];

const currentStep = listing.onboardingProgress?.currentStep || "basics";

// allow if:
// 1. it's current step
// 2. OR already completed (edit allowed)

if (stepName !== currentStep && !completedSteps.includes(stepName)) {
  return res.status(400).json({
    success: false,
    message: `Complete '${currentStep}' first`,
  });
}

    const updateData = {};

    // ================= HANDLERS =================

    if (stepName === "basics") {
      updateData.propertyType = req.body.propertyType;
      updateData.basics = { ...listing.basics, ...req.body.basics };
    }

    if (stepName === "location") {
      const { lat, lng, ...rest } = req.body.location || {};

      const location = { ...rest };

      if (lat && lng) {
        location.locationPoint = {
          type: "Point",
          coordinates: [parseFloat(lng), parseFloat(lat)],
        };
      }

      if (location.locationPoint && !location.locationPoint.coordinates) {
        delete location.locationPoint;
      }

      updateData.location = location;
    }

    if (stepName === "pricing") {
      updateData.pricing = { ...listing.pricing, ...req.body.pricing };
    }

    if (stepName === "availability") {
      updateData.availability = req.body.dates;
    }

    if (stepName === "amenities") {
      updateData.amenities = req.body.amenities;
    }

    if (stepName === "rules") {
      updateData.rules = req.body.rules;
    }

    // ================= COMMON =================
    updateData.lastDraftSavedAt = new Date();

    const progress = listing.onboardingProgress || {
  currentStep: "basics",
  completedSteps: [],
  lastUpdatedStep: null,
};

// mark step completed
if (!progress.completedSteps.includes(stepName)) {
  progress.completedSteps.push(stepName);
}

// update last updated
progress.lastUpdatedStep = stepName;

// find next step
const currentIndex = STEP_ORDER.indexOf(stepName);
const nextStep = STEP_ORDER[currentIndex + 1] || "review";

progress.currentStep = nextStep;

updateData.onboardingProgress = progress;

    const updated = await Listing.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true }
    );

    res.json({
  success: true,
  message: `${stepName} updated`,
  onboardingProgress: updated.onboardingProgress,
  data: updated,
});

  } catch (error) {
    console.error("Update listing step error:", error);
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

    if (!listing.onboardingProgress.completedSteps.includes("photos")) {
  listing.onboardingProgress.completedSteps.push("photos");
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
    const progress = listing.onboardingProgress;

if (!progress.completedSteps.includes("photos")) {
  progress.completedSteps.push("photos");
}

progress.lastUpdatedStep = "photos";

const STEP_ORDER = [
  "basics",
  "location",
  "photos",
  "pricing",
  "availability",
  "amenities",
  "rules",
  "review",
];

const nextIndex = STEP_ORDER.indexOf("photos") + 1;
progress.currentStep = STEP_ORDER[nextIndex] || "review";

listing.onboardingProgress = progress;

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

    const progress = listing.onboardingProgress;

if (!progress.completedSteps.includes("availability")) {
  progress.completedSteps.push("availability");
}

progress.lastUpdatedStep = "availability";

const STEP_ORDER = [
  "basics",
  "location",
  "photos",
  "pricing",
  "availability",
  "amenities",
  "rules",
  "review",
];

const nextIndex = STEP_ORDER.indexOf("availability") + 1;
progress.currentStep = STEP_ORDER[nextIndex] || "review";

listing.onboardingProgress = progress;

    listing.lastDraftSavedAt = new Date();

    await listing.save();

    res.json({
      success: true,
      message: "Availability saved",
      onboardingProgress: listing.onboardingProgress,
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
      currentStep: listing.onboardingProgress?.currentStep,
completedSteps: listing.onboardingProgress?.completedSteps,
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

    const requiredSteps = [
  "basics",
  "location",
  "photos",
  "pricing",
  "availability",
  "amenities",
  "rules",
];

const isComplete = requiredSteps.every(step =>
  listing.onboardingProgress.completedSteps.includes(step)
);

if (!isComplete) {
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

    if (!listing.isReadyForReview()) {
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
  updateListingStep,
  uploadPhotos,
  deletePhoto,
  setCoverPhoto,
  setAvailability,
  getListingProgress,
  getMyFarmhouseListings,
  submitListing,
  deleteFarmhouseListing,
};