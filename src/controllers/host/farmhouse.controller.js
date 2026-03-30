const { PutObjectCommand, DeleteObjectCommand } = require("@aws-sdk/client-s3");
const { Farmhouse } = require("../../models/farmhouse");
const { randomString } = require("../../utils/stringUtils");
const createS3Client = require("../../config/s3");
const { KYC } = require("../../models/kyc");
const { PayoutAccount } = require("../../models/payoutAccount");

const getMyFarmhouses = async (req, res) => {
  const { id: userId } = req.user;

  const farmhouses = await Farmhouse.find({ ownerId: userId });
  res.json({ success: true, data: farmhouses });
};

const createDraft = async (req, res) => {
  const { id: userId } = req.user;

  const farmhouse = new Farmhouse({
    ownerId: userId,
    status: "draft",
    onboardingProgress: {
      currentStep: "property_details",
      completedSteps: [],
    },
  });

  await farmhouse.save();

  res.status(201).json({
    success: true,
    message: "Draft created successfully",
    data: farmhouse,
    nextStep: farmhouse.onboardingProgress.currentStep,
  });
};

const updateStep = async (req, res) => {
  let { id, stepName } = req.params;
  let { id: userId } = req.user;

  if (stepName === "property-details") {
    stepName = "property_details";
  }

  if (stepName === "photo-tour") {
    stepName = "photo_tour";
  }

  const farmhouse = await Farmhouse.findOne({
    _id: id,
    ownerId: userId,
    isDeleted: false,
  });

  if (!farmhouse) {
    return res.status(404).json({ success: false, message: "Property not found" });
  }

  if (farmhouse.status === "pending_review") {
    return res.status(400).json({
      success: false,
      message: "Cannot update property while under review",
    });
  }

  if (farmhouse.status === "published") {
    const ALLOWED_STEPS_AFTER_PUBLISH = ["pricing", "rules", "amenities"];

    if (!ALLOWED_STEPS_AFTER_PUBLISH.includes(stepName)) {
      return res.status(400).json({
        success: false,
        message: `Cannot update '${stepName}' after property is published`,
      });
    }
  }

  const stepHandlers = {
    property_details: () => {
      if (req.body.propertyType) {
        farmhouse.propertyType = req.body.propertyType;
      }

      if (req.body.basics) {
        farmhouse.basics = {
          ...farmhouse.basics,
          ...req.body.basics,
        };
      }
    },

    location: () => {
      farmhouse.location = {
        ...farmhouse.location,
        ...req.body.location,
      };
    },

    amenities: () => {
      farmhouse.amenities = req.body.amenities || [];
    },

    // UPDATED PHOTO TOUR HANDLER
    photo_tour: async () => {
      const newSections = req.body.sections || [];

      // build valid section set
      const validSections = new Set(
        newSections.map((s) => `${s.category}-${s.label}`)
      );

      const imagesToKeep = [];
      const imagesToDelete = [];

      farmhouse.images.forEach((img) => {
        const key = `${img.category}-${img.label}`;

        if (validSections.has(key)) {
          imagesToKeep.push(img);
        } else {
          imagesToDelete.push(img);
        }
      });

      if (imagesToDelete.length > 0) {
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

      farmhouse.images = imagesToKeep;

      // fix order per section
      const grouped = {};

      farmhouse.images.forEach((img) => {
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

      // ensure cover exists
      if (!farmhouse.images.some((img) => img.isCover) && farmhouse.images.length > 0) {
        farmhouse.images[0].isCover = true;
      }

      farmhouse.photoTour = newSections;
    },

    pricing: () => {
      farmhouse.pricing = {
        ...farmhouse.pricing,
        ...req.body.pricing,
      };
    },

    rules: () => {
      farmhouse.rules = {
        ...farmhouse.rules,
        ...req.body.rules,
      };
    },
  };

  const handler = stepHandlers[stepName];

  if (!handler) {
    return res.status(400).json({
      success: false,
      message: `Invalid step: ${stepName}`,
    });
  }

  // ==================== EXECUTE ====================

  await handler();  // async support

  farmhouse.completeStep(stepName);

  if (farmhouse.status === "rejected") {
    farmhouse.status = "draft";
  }

  await farmhouse.save();

  res.json({
    success: true,
    message: `${stepName} updated successfully`,
    data: farmhouse,
    nextStep: farmhouse.onboardingProgress.currentStep,
    isReadyForReview: farmhouse.isReadyForReview(),
  });
};

const addImages = async (req, res) => {
  const { id } = req.params;
  const { id: userId } = req.user;

  const farmhouse = await Farmhouse.findOne({ _id: id, ownerId: userId, isDeleted: false });

  if (!farmhouse) {
    return res.status(404).json({ success: false, message: "Property not found" });
  }

  if (farmhouse.status === "published") {
    return res.status(400).json({ success: false, message: "Cannot modify published property" });
  }

  const files = req.files?.images || [];
  const { categories = [], labels = [] } = req.body;

  const categoryArr = Array.isArray(categories) ? categories : [categories];
  const labelArr = Array.isArray(labels) ? labels : [labels];

  if (!files.length) {
    return res.status(400).json({ success: false, message: "No images uploaded" });
  }

  if (files.length !== categoryArr.length || files.length !== labelArr.length) {
    return res.status(400).json({ success: false, message: "Images, categories, labels count mismatch" });
  }

  const s3 = createS3Client();
  const uploadedImages = [];

  // sequential loop (safe)
  for (let index = 0; index < files.length; index++) {
    const file = files[index];
    const category = categoryArr[index];
    const label = labelArr[index];

    // validate section exists in photoTour
    const isValidSection = farmhouse.photoTour.some((s) => s.category === category && s.label === label);

    if (!isValidSection) {
      return res.status(400).json({ success: false, message: `Invalid section: ${category} - ${label}` });
    }

    // count existing images in section
    const count = farmhouse.images.filter((img) => img.category === category && img.label === label).length;

    if (count >= 5) {
      return res.status(400).json({ success: false, message: `Max 5 images allowed for ${label}` });
    }

    const imageName = `farmhouses/${userId}/images/${randomString()}-${file.originalname.replace(/\s+/g, "-")}`;

    const params = {
      Bucket: process.env.AWS_BUCKET_NAME,
      Key: imageName,
      Body: file.buffer,
      ContentType: file.mimetype,
      ACL: "public-read",
    };

    await s3.send(new PutObjectCommand(params));

    const imageUrl = `https://${params.Bucket}.s3.${process.env.AWS_REGION}.amazonaws.com/${params.Key}`;

    uploadedImages.push({
      url: imageUrl,
      category,
      label,
      order: count,
    });
  }

  if (!farmhouse.images.some((img) => img.isCover) && uploadedImages.length > 0) {
    uploadedImages[0].isCover = true;
  }

  farmhouse.images.push(...uploadedImages);
  farmhouse.completeStep("images");

  await farmhouse.save();

  res.json({
    success: true,
    message: "Images uploaded successfully",
    data: farmhouse,
    nextStep: farmhouse.onboardingProgress.currentStep,
    isReadyForReview: farmhouse.isReadyForReview(),
  });
};

const removeImages = async (req, res) => {
  const { id: userId } = req.user;
  const { id: farmhouseId } = req.params;
  const { imageIds } = req.body;

  const farmhouse = await Farmhouse.findOne({ _id: farmhouseId, ownerId: userId, isDeleted: false });

  if (!farmhouse) {
    return res.status(404).json({ success: false, message: "Farmhouse not found or unauthorized" });
  }

  // if (["pending_review", "published"].includes(farmhouse.status)) {
  //   return res.status(400).json({
  //     success: false,
  //     message: "Cannot modify images at this stage",
  //   });
  // }

  const imagesToDelete = farmhouse.images.filter((img) => imageIds.includes(img._id.toString()));

  if (imagesToDelete.length === 0) {
    return res.status(404).json({ success: false, message: "No matching images found" });
  }

  if (farmhouse.images.length - imagesToDelete.length < 1) {
    return res.status(400).json({ success: false, message: "At least one image is required" });
  }

  const s3 = createS3Client();

  await Promise.allSettled(
    imagesToDelete.map((img) => {
      const key = new URL(img.url).pathname.substring(1);

      return s3.send(
        new DeleteObjectCommand({
          Bucket: process.env.AWS_BUCKET_NAME,
          Key: key,
        }),
      );
    }),
  );

  farmhouse.images = farmhouse.images.filter((img) => !imageIds.includes(img._id.toString()));

  // fix order per section
  const grouped = {};

  farmhouse.images.forEach((img) => {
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

  // ensure cover exists
  if (!farmhouse.images.some((img) => img.isCover) && farmhouse.images.length > 0) {
    farmhouse.images[0].isCover = true;
  }

  await farmhouse.save();

  res.json({
    success: true,
    message: "Selected images deleted successfully",
    data: farmhouse.images,
  });
};

const reorderImages = async (req, res) => {
  const { id: farmhouseId } = req.params;
  const { id: userId } = req.user;
  const { updates } = req.body;

  const farmhouse = await Farmhouse.findOne({ _id: farmhouseId, ownerId: userId, isDeleted: false });

  if (!farmhouse) {
    return res.status(404).json({ success: false, message: "Farmhouse not found or unauthorized" });
  }

  const updateMap = new Map(updates.map(({ imageId, order }) => [imageId, order]));

  // group images by section
  const grouped = {};

  farmhouse.images.forEach((img) => {
    const key = `${img.category}-${img.label}`;
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(img);
  });

  // apply reorder per section
  Object.values(grouped).forEach((group) => {
    // check if updates belong to this group
    const relevantUpdates = group.filter((img) =>
      updateMap.has(img._id.toString()),
    );

    if (relevantUpdates.length === 0) return;

    // ensure all images in section are included
    if (relevantUpdates.length !== group.length) {
      throw new Error("Partial reorder not allowed within a section");
    }

    // apply new order
    group.forEach((img) => {
      const newOrder = updateMap.get(img._id.toString());
      if (newOrder !== undefined) {
        img.order = newOrder;
      }
    });

    // normalize order (0,1,2...)
    group
      .sort((a, b) => a.order - b.order)
      .forEach((img, index) => {
        img.order = index;
      });
  });

  await farmhouse.save();

  res.json({
    success: true,
    message: "Image order updated successfully",
    data: farmhouse.images,
  });
};

const setCoverImage = async (req, res) => {
  const { id: farmhouseId } = req.params;
  const { id: userId } = req.user;
  const { imageId } = req.body;

  if (!imageId) {
    return res.status(400).json({ success: false, message: "imageId is required" });
  }

  const farmhouse = await Farmhouse.findOne({ _id: farmhouseId, ownerId: userId, isDeleted: false });

  if (!farmhouse) {
    return res.status(404).json({ success: false, message: "Farmhouse not found or unauthorized" });
  }

  const image = farmhouse.images.id(imageId);

  if (!image) {
    return res.status(404).json({ success: false, message: "Image not found in this farmhouse" });
  }

  farmhouse.images.forEach((img) => {
    img.isCover = img._id.toString() === imageId;
  });

  await farmhouse.save();

  res.json({
    success: true,
    message: "Cover image updated successfully",
    data: farmhouse,
  });
};

const submitForReview = async (req, res, next) => {
  const { id } = req.params;
  const { id: userId } = req.user;

  const farmhouse = await Farmhouse.findOne({ _id: id, ownerId: userId, isDeleted: false });

  if (!farmhouse) {
    return res.status(404).json({ success: false, message: "Property not found" });
  }

  const invalidStatusMap = {
    published: "Property is already published",
    pending_review: "Property is already submitted for review",
  };

  if (invalidStatusMap[farmhouse.status]) {
    return res.status(400).json({ success: false, message: invalidStatusMap[farmhouse.status] });
  }

  if (farmhouse.images.length < 1) {
    return res.status(400).json({
      success: false,
      message: "Minimum 1 image required",
    });
  }

  if (!farmhouse.isReadyForReview()) {
    return res.status(400).json({
      success: false,
      message: "Please complete all required steps before submitting",
      completedSteps: farmhouse.onboardingProgress.completedSteps,
    });
  }

  farmhouse.submitForReview();

  await farmhouse.save();

  res.json({
    success: true,
    message: "Property submitted for review successfully",
    data: farmhouse,
  });
};

const deleteFarmhouse = async (req, res) => {
  const { id: farmhouseId } = req.params;
  const { id: userId } = req.user;

  const farmhouse = await Farmhouse.findOne({ _id: farmhouseId, ownerId: userId, isDeleted: false });

  if (!farmhouse) {
    return res.status(404).json({
      success: false,
      message: "Farmhouse not found or unauthorized",
    });
  }

  const ALLOWED_DELETE_STATUSES = ["draft", "rejected", "unlisted"];

  if (!ALLOWED_DELETE_STATUSES.includes(farmhouse.status)) {
    return res.status(400).json({
      success: false,
      message: `Cannot delete farmhouse in '${farmhouse.status}' status`,
    });
  }

  farmhouse.isDeleted = true;
  farmhouse.isActive = false;

  await farmhouse.save();

  res.json({
    success: true,
    message: "Farmhouse deleted successfully",
  });
};


module.exports = {
  getMyFarmhouses,
  createDraft,
  updateStep,
  submitForReview,
  addImages,
  setCoverImage,
  reorderImages,
  removeImages,
  deleteFarmhouse,
};