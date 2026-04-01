const { Listing } = require("../../models/listing");
const createS3Client = require("../../config/s3");
const { PutObjectCommand, DeleteObjectCommand } = require("@aws-sdk/client-s3");
const { randomString } = require("../../utils/stringUtils");
const { KYC } = require("../../models/kyc");
const { PayoutAccount } = require("../../models/payoutAccount");

// ================= CREATE =================
const createListing = async (req, res) => {
  const { id: userId } = req.user;

  const listing = await Listing.create({
    hostId: userId,
    status: "draft",
    onboardingProgress: {
      currentStep: "basics",
      completedSteps: [],
    },
  });

  res.status(201).json({
    success: true,
    data: listing,
  });
};

// ================= UPDATE STEP =================
const updateListingStep = async (req, res) => {
  let { id, stepName } = req.params;
  const { id: userId } = req.user;

  if (stepName === "photo-tour") stepName = "photo_tour";

  const listing = await Listing.findOne({
    _id: id,
    hostId: userId,
    isDeleted: false,
  });

  if (!listing) {
    return res.status(404).json({ success: false, message: "Listing not found" });
  }

  

  // ✅ STATUS RESTRICTION
  if (listing.status === "pending_review") {
    return res.status(400).json({
      success: false,
      message: "Cannot edit while under review",
    });
  }

  if (listing.status === "published") {
    const allowed = ["pricing", "rules", "amenities"];

    if (!allowed.includes(stepName)) {
      return res.status(400).json({
        success: false,
        message: `Cannot update '${stepName}' after publish`,
      });
    }
  }

  // ✅ STRICT STEP FLOW
  let currentStep = listing.onboardingProgress.currentStep;

if (!currentStep) {
  listing.onboardingProgress.currentStep = "basics";
  currentStep = "basics";
}
  const completedSteps = listing.onboardingProgress.completedSteps;

  if (stepName !== currentStep && !completedSteps.includes(stepName)) {
    return res.status(400).json({
      success: false,
      message: `Complete '${currentStep}' first`,
    });
  }

  const stepHandlers = {
    basics: () => {
      listing.propertyType = req.body.propertyType;
      listing.basics = { ...listing.basics, ...req.body.basics };
    },

    location: () => {
      const { lat, lng, ...rest } = req.body.location || {};

      listing.location = {
        ...rest,
        ...(lat && lng && {
          locationPoint: {
            type: "Point",
            coordinates: [parseFloat(lng), parseFloat(lat)],
          },
        }),
      };
    },

    photo_tour: async () => {
      const newSections = req.body.sections || [];

      const validSections = new Set(
        newSections.map((s) => `${s.category}-${s.label}`)
      );

      const imagesToKeep = [];
      const imagesToDelete = [];

      listing.images.forEach((img) => {
        const key = `${img.category}-${img.label}`;

        if (validSections.has(key)) {
          imagesToKeep.push(img);
        } else {
          imagesToDelete.push(img);
        }
      });

      if (imagesToDelete.length) {
        const s3 = createS3Client();

        await Promise.allSettled(
          imagesToDelete.map((img) => {
            const key = new URL(img.url).pathname.substring(1);

            return s3.send(
              new DeleteObjectCommand({
                Bucket: process.env.AWS_BUCKET_NAME,
                Key: key,
              })
            );
          })
        );
      }

      listing.images = imagesToKeep;

      // reorder per section
      const grouped = {};

      listing.images.forEach((img) => {
        const key = `${img.category}-${img.label}`;
        if (!grouped[key]) grouped[key] = [];
        grouped[key].push(img);
      });

      Object.values(grouped).forEach((group) => {
        group
          .sort((a, b) => a.order - b.order)
          .forEach((img, index) => {
            img.order = index;
          });
      });

      if (!listing.images.some((img) => img.isCover) && listing.images.length) {
  listing.images.sort((a, b) => a.order - b.order);
  listing.images[0].isCover = true;
}

      listing.photoTour = newSections;
    },

    amenities: () => {
      listing.amenities = req.body.amenities || [];
    },

    pricing: () => {
      listing.pricing = { ...listing.pricing, ...req.body.pricing };
    },

    availability: () => {
      const { dates = [] } = req.body;
      listing.availability.push(...dates);
    },

    rules: () => {
      listing.rules = { ...listing.rules, ...req.body.rules };
    },
  };

  const handler = stepHandlers[stepName];

  if (!handler) {
    return res.status(400).json({ success: false, message: "Invalid step" });
  }

  await handler();

  listing.completeStep(stepName);
  listing.lastDraftSavedAt = new Date();

  await listing.save();

  res.json({
    success: true,
    message: `${stepName} updated`,
    data: listing,
    nextStep: listing.onboardingProgress.currentStep,
  });
};

// ================= ADD IMAGES =================
const uploadPhotos = async (req, res) => {
  const { id } = req.params;
  const { id: userId } = req.user;

  const listing = await Listing.findOne({ _id: id, hostId: userId });

  if (!listing) return res.status(404).json({ success: false });

  // ✅ LOCK WHEN UNDER REVIEW
  if (listing.status === "pending_review") {
    return res.status(400).json({ message: "Locked for review" });
  }

  // ✅ PHOTO TOUR REQUIRED
  if (!listing.photoTour.length) {
    return res.status(400).json({
      success: false,
      message: "Define photo tour sections first",
    });
  }

  const files = req.files || [];
  const { categories = [], labels = [] } = req.body;

  const catArr = Array.isArray(categories) ? categories : [categories];
  const labelArr = Array.isArray(labels) ? labels : [labels];

  if (files.length !== catArr.length || files.length !== labelArr.length) {
    return res.status(400).json({ message: "Mismatch data" });
  }

  // ✅ GLOBAL IMAGE LIMIT
  if (listing.images.length >= 30) {
    return res.status(400).json({
      message: "Max 30 images allowed",
    });
  }


  const s3 = createS3Client();

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const category = catArr[i];
    const label = labelArr[i];

    const isValid = listing.photoTour.some(
      (s) => s.category === category && s.label === label
    );

    if (!isValid) {
      return res.status(400).json({ message: "Invalid section" });
    }

    const count = listing.images.filter(
      (img) => img.category === category && img.label === label
    ).length;

    if (count >= 5) {
      return res.status(400).json({ message: "Max 5 images per section" });
    }

    const key = `listings/${id}/${randomString()}-${file.originalname}`;

    await s3.send(
      new PutObjectCommand({
        Bucket: process.env.AWS_BUCKET_NAME,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
      })
    );

    const url = `https://${process.env.AWS_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;

    listing.images.push({
      url,
      category,
      label,
      order: count,
    });
  }

  if (!listing.images.some((img) => img.isCover) && listing.images.length) {
  listing.images.sort((a, b) => a.order - b.order);
  listing.images[0].isCover = true;
}

  listing.completeStep("photo_tour");

  await listing.save();

  res.json({ success: true, data: listing.images });
};

// ================= DELETE IMAGE =================
const deletePhoto = async (req, res) => {
  const { id, photoId } = req.params;
  const { id: userId } = req.user;

  const listing = await Listing.findOne({ _id: id, hostId: userId });

  if (!listing) return res.status(404).json({ success: false });

  const image = listing.images.id(photoId);

  if (!image) return res.status(404).json({ success: false });

  if (listing.status === "pending_review") {
  return res.status(400).json({ message: "Locked for review" });
}

  // ✅ MIN IMAGE CHECK
  if (listing.images.length - 1 < 1) {
    return res.status(400).json({
      success: false,
      message: "At least one image required",
    });
  }

  const s3 = createS3Client();
  const key = new URL(image.url).pathname.substring(1);

  await s3.send(
    new DeleteObjectCommand({
      Bucket: process.env.AWS_BUCKET_NAME,
      Key: key,
    })
  );

  listing.images.pull(photoId);

  // ✅ REORDER PER SECTION
  const grouped = {};

  listing.images.forEach((img) => {
    const key = `${img.category}-${img.label}`;
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(img);
  });

  Object.values(grouped).forEach((group) => {
    group
      .sort((a, b) => a.order - b.order)
      .forEach((img, index) => {
        img.order = index;
      });
  });

  // ✅ ENSURE COVER
  if (!listing.images.some((img) => img.isCover) && listing.images.length) {
  listing.images.sort((a, b) => a.order - b.order);
  listing.images[0].isCover = true;
}

  await listing.save();

  res.json({
    success: true,
    message: "Image deleted successfully",
    data: listing.images,
  });
};

// ================= SET COVER =================
const setCoverPhoto = async (req, res) => {
  const { id, photoId } = req.params;
  const { id: userId } = req.user;

  const listing = await Listing.findOne({ _id: id, hostId: userId });

  if (!listing) return res.status(404).json({ success: false });

  if (listing.status === "pending_review") {
  return res.status(400).json({ message: "Locked for review" });
}

listing.images.forEach((img) => (img.isCover = false));

  const image = listing.images.id(photoId);
  if (image) image.isCover = true;

  await listing.save();

  res.json({ success: true, data: listing.images });
};

// ================= SET AVAILABILITY =================
const setAvailability = async (req, res) => {
  const { id } = req.params;
  const { dates } = req.body;
  const { id: userId } = req.user;

  const listing = await Listing.findOne({ _id: id, hostId: userId });

  if (!listing) return res.status(404).json({ success: false });

  // ✅ LOCK WHEN UNDER REVIEW
  if (listing.status === "pending_review") {
    return res.status(400).json({ message: "Locked for review" });
  }

  listing.availability.push(...dates);

  listing.completeStep("availability");

  await listing.save();

  res.json({ success: true });
};

// ================= PROGRESS =================
const getListingProgress = async (req, res) => {
  const { id } = req.params;
  const { id: userId } = req.user;

  const listing = await Listing.findOne({ _id: id, hostId: userId });

  if (!listing) return res.status(404).json({ success: false });

  res.json({
    success: true,
    currentStep: listing.onboardingProgress.currentStep,
    completedSteps: listing.onboardingProgress.completedSteps,
    isReadyForReview: listing.isReadyForReview(),
  });
};

// ================= GET MY LISTINGS =================
const getMyFarmhouseListings = async (req, res) => {
  const { id: userId } = req.user;

  const listings = await Listing.find({
    hostId: userId,
    isDeleted: false,
  }).sort({ createdAt: -1 });

  res.json({ success: true, data: listings });
};

// ================= DELETE =================
const deleteFarmhouseListing = async (req, res) => {
  const { id } = req.params;
  const { id: userId } = req.user;

  const listing = await Listing.findOne({ _id: id, hostId: userId });

  if (!listing) return res.status(404).json({ success: false });

  listing.isDeleted = true;
  listing.isActive = false;

  await listing.save();

  res.json({ success: true, message: "Deleted" });
};
// ================= Review =================
const getListingReview = async (req, res) => {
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

  const data = {
    propertyType: listing.propertyType,

    basics: listing.basics,

    location: listing.location,

    pricing: listing.pricing,

    amenities: listing.amenities,

    rules: listing.rules,

    photos: listing.images || listing.photos, // support both cases

    photoTour: listing.photoTour,

    availability: listing.availability,

    status: listing.status,

    isReadyForReview: listing.isReadyForReview(),
  };

  res.json({
    success: true,
    message: "Listing review fetched",
    data,
  });
};

// ================= SUBMIT =================
const submitListing = async (req, res) => {
  const { id } = req.params;
  const { id: userId } = req.user;

  const listing = await Listing.findOne({ _id: id, hostId: userId });

  if (!listing) return res.status(404).json({ success: false });

  if (!listing.isReadyForReview()) {
    return res.status(400).json({ message: "Incomplete data" });
  }

  const kyc = await KYC.findOne({ userId });
  const payout = await PayoutAccount.findOne({ userId });

  if (!kyc || kyc.status !== "approved") {
    return res.status(400).json({ message: "KYC required" });
  }

  if (!payout || payout.status !== "approved") {
    return res.status(400).json({ message: "Payout required" });
  }

  listing.status = "pending_review";
  listing.submittedAt = new Date();

  await listing.save();

  res.json({ success: true, message: "Submitted successfully" });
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
  deleteFarmhouseListing,
  getListingReview,
  submitListing,
};