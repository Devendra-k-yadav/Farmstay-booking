const { PutObjectCommand, DeleteObjectCommand } = require("@aws-sdk/client-s3");
const { Farmhouse } = require("../../models/farmhouse");
const { randomString } = require("../../utils/stringUtils");
const createS3Client = require("../../config/s3");

const getMyFarmhouses = async (req, res) => {
  const { id: userId } = req.user;

  const farmhouses = await Farmhouse.find({ ownerId: userId });
  res.json({ success: true, data: farmhouses });
};

const createDraft = async (req, res) => {
  const { propertyType, basics } = req.body;
  const { id: userId } = req.user;

  const farmhouse = new Farmhouse({
    ownerId: userId,
    propertyType,
    basics,
    onboardingProgress: {
      currentStep: "property_details",
      completedSteps: [],
    },
  });

  farmhouse.completeStep("property_details");

  await farmhouse.save();

  res.status(201).json({
    success: true,
    message: "Draft created successfully",
    data: farmhouse,
    nextStep: farmhouse.onboardingProgress.currentStep,
    completionPercentage: farmhouse.completionPercentage,
  });
};

const updateStep = async (req, res) => {
  let { id, stepName } = req.params;
  let { id: userId } = req.user;

  if (stepName === "property-details") {
    stepName = "property_details";
  }

  const farmhouse = await Farmhouse.findOne({ _id: id, ownerId: userId, isDeleted: false });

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
      farmhouse.specialFeatures = req.body.specialFeatures || [];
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
    return res.status(400).json({ success: false, message: `Invalid step: ${stepName}` });
  }

  // ==================== EXECUTE ====================

  handler();

  // mark step complete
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

const addFarmhouseImages = async (req, res) => {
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

  if (!files.length) {
    return res.status(400).json({ success: false, message: "No images uploaded" });
  }

  const s3 = createS3Client();

  // captions from body (text)
  let captions = req.body.captions || [];

  if (!Array.isArray(captions)) {
    captions = [captions];
  }

  for (let i = 0; i < captions.length; i++) {
    if (captions[i] && captions[i].length > 100) {
      return res.status(400).json({
        success: false,
        message: `Caption at index ${i} exceeds 100 characters`,
      });
    }
  }

  const existingImagesCount = farmhouse.images.length;
  const uploadedImages = [];

  await Promise.all(
    files.map(async (file, index) => {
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
        caption: captions[index] || "",
        isPrimary: existingImagesCount === 0 && index === 0,
        displayOrder: existingImagesCount + index,
      });
    }),
  );

  farmhouse.images.push(...uploadedImages);

  // ensure only one primary image
  const primaryImages = farmhouse.images.filter((img) => img.isPrimary);

  if (primaryImages.length === 0 && farmhouse.images.length > 0) {
    farmhouse.images[0].isPrimary = true;
  }

  if (primaryImages.length > 1) {
    farmhouse.images.forEach((img, i) => {
      img.isPrimary = i === 0;
    });
  }

  // mark step complete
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

const removeFarmhouseImages = async (req, res) => {
  const { id: userId } = req.user;
  const { id: farmhouseId } = req.params;
  const { imageIds } = req.body;

  const farmhouse = await Farmhouse.findOne({ _id: farmhouseId, ownerId: userId, isDeleted: false });

  if (!farmhouse) {
    return res.status(404).json({ success: false, message: "Farmhouse not found or unauthorized" });
  }

  if (farmhouse.status === "pending_review") {
    return res.status(400).json({ success: false, message: "Cannot modify images while under review" });
  }

  const imagesToDelete = farmhouse.images.filter((img) => imageIds.includes(img._id.toString()));

  if (imagesToDelete.length === 0) {
    return res.status(404).json({ success: false, message: "No matching images found" });
  }

  if (farmhouse.images.length - imagesToDelete.length < 1) {
    return res.status(400).json({ success: false, message: "At least one image is required"});
  }

  const s3 = createS3Client();

  await Promise.all(
    imagesToDelete.map((img) => {
      const key = img.url.split(".amazonaws.com/")[1];
      return s3.send(
        new DeleteObjectCommand({
          Bucket: process.env.AWS_BUCKET_NAME,
          Key: key,
        }),
      );
    }),
  );

  farmhouse.images = farmhouse.images.filter((img) => !imageIds.includes(img._id.toString()));

  // ensure primary exists
  if (!farmhouse.images.some((img) => img.isPrimary)) {
    farmhouse.images[0].isPrimary = true;
  }

  await farmhouse.save();

  res.json({
    success: true,
    message: "Selected images deleted successfully",
    data: farmhouse.images,
  });
};

const setPrimaryFarmhouseImage = async (req, res) => {
  const { id: farmhouseId } = req.params;
  const { id: userId } = req.user;
  const { imageId } = req.body;

  const farmhouse = await Farmhouse.findOne({ _id: farmhouseId, ownerId: userId, isDeleted: false });

  if (!farmhouse)
    return res.status(404).json({ success: false, message: "Farmhouse not found or unauthorized" });

  const image = farmhouse.images.id(imageId);
  if (!image) return res.status(404).json({ success: false, message: "Image not found in this farmhouse" });

  farmhouse.images.forEach((img) => (img.isPrimary = false));
  image.isPrimary = true;

  await farmhouse.save();

  res.json({
    success: true,
    message: "Primary image updated successfully",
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

const updateFarmhouse = async (req, res) => {
  const { id } = req.params;
  const { id: userId } = req.user;

  const farmhouse = await Farmhouse.findOne({ _id: id, ownerId: userId, isDeleted: false });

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
    const ALLOWED_AFTER_PUBLISH = ["pricing", "rules", "amenities"];

    const invalidKeys = Object.keys(req.body).filter((key) => !ALLOWED_AFTER_PUBLISH.includes(key));

    if (invalidKeys.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot update fields after publish: ${invalidKeys.join(", ")}`,
      });
    }
  }

  if (req.body.propertyType) {
    farmhouse.propertyType = req.body.propertyType;
  }

  if (req.body.basics) {
    farmhouse.basics = {
      ...farmhouse.basics,
      ...req.body.basics,
    };
  }

  if (req.body.location) {
    farmhouse.location = {
      ...farmhouse.location,
      ...req.body.location,
    };
  }

  if (req.body.amenities) {
    farmhouse.amenities = req.body.amenities;
  }

  if (req.body.pricing) {
    farmhouse.pricing = {
      ...farmhouse.pricing,
      ...req.body.pricing,
    };
  }

  if (req.body.rules) {
    farmhouse.rules = {
      ...farmhouse.rules,
      ...req.body.rules,
    };
  }

  const stepMap = {
    propertyType: "property_details",
    basics: "property_details",
    location: "location",
    amenities: "amenities",
    pricing: "pricing",
    rules: "rules",
  };

  Object.keys(req.body).forEach((key) => {
    if (stepMap[key]) {
      farmhouse.completeStep(stepMap[key]);
    }
  });

  if (farmhouse.status === "rejected") {
    farmhouse.status = "draft";
  }

  await farmhouse.save();

  res.json({
    success: true,
    message: "Farmhouse updated successfully",
    data: farmhouse,
    nextStep: farmhouse.onboardingProgress.currentStep,
    isReadyForReview: farmhouse.isReadyForReview(),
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
  addFarmhouseImages,
  updateFarmhouse,
  setPrimaryFarmhouseImage,
  removeFarmhouseImages,
  deleteFarmhouse,
};