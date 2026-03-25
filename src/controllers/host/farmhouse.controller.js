const { PutObjectCommand, DeleteObjectCommand } = require("@aws-sdk/client-s3");
const { Farmhouse } = require("../../models/farmhouse");
const { randomString } = require("../../utils/stringUtils");
const createS3Client = require("../../config/s3");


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

const addFarmhouseImages = async (req, res) => {
  const { id: farmhouseId } = req.params;
  const { id: userId } = req.user;
  const { files } = req;

  const farmhouse = await Farmhouse.findOne({ _id: farmhouseId, ownerId: userId, isDeleted: false });
  if (!farmhouse) {
    return res.status(404).json({ success: false, message: "Farmhouse not found or unauthorized" });
  }

  if (!files?.length) {
    return res.status(400).json({ success: false, message: "At least one image is required" });
  }

  const s3 = createS3Client();
  const uploadedImages = [];

  await Promise.all(
    files.map(async (file) => {
      const key = `farmhouses/${farmhouseId}/images/${randomString()}-${file.originalname.replace(/\s+/g, "-")}`;
      const params = {
        Bucket: process.env.AWS_BUCKET_NAME,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
        ACL: "public-read",
      };

      const imageUrl = `https://${params.Bucket}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;
      uploadedImages.push({ url: imageUrl });

      await s3.send(new PutObjectCommand(params));
    })
  );

  farmhouse.images.push(...uploadedImages);
  await farmhouse.save();

  res.json({ success: true, message: "Images added successfully", data: farmhouse });
};

const removeFarmhouseImages = async (req, res) => {
  const { id: userId } = req.user;
  const { id: farmhouseId } = req.params;
  const { imageIds } = req.body

  const farmhouse = await Farmhouse.findOne({ _id: farmhouseId, ownerId: userId, isDeleted: false });

  if (!farmhouse) {
    return res.status(404).json({ success: false, message: "Farmhouse not found or unauthorized" });
  }

  const s3 = createS3Client();

  const imagesToDelete = farmhouse.images.filter((img) => imageIds.includes(img._id.toString()));

  if (imagesToDelete.length === 0) {
    return res.status(404).json({ success: false, message: "No matching images found" });
  }

  await Promise.all(
    imagesToDelete.map((img) => {
      const key = img.url.split(".amazonaws.com/")[1];
      return s3.send(
        new DeleteObjectCommand({
          Bucket: process.env.AWS_BUCKET_NAME,
          Key: key,
        })
      );
    })
  );

  farmhouse.images = farmhouse.images.filter((img) => !imageIds.includes(img._id.toString()));
  await farmhouse.save();

  res.json({ success: true, message: "Selected images deleted successfully", data: farmhouse });
};

const deleteFarmhouse = async (req, res) => {
  const { id: farmhouseId } = req.params;
  const { id: userId } = req.user;

  const farmhouse = await Farmhouse.findOne({ _id: farmhouseId, ownerId: userId });
  if (!farmhouse) {
    return res.status(404).json({ success: false, message: "Farmhouse not found or unauthorized" });
  }

  farmhouse.isDeleted = true;
  await farmhouse.save();

  res.json({ success: true, message: "Farmhouse deleted successfully" });
};

const getMyFarmhouses = async (req, res) => {
  const { id: userId } = req.user;

  const farmhouses = await Farmhouse.find({ ownerId: userId });
  res.json({ success: true, data: farmhouses });
};

// ==================== new ==================== //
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

  // normalize step name
  if (stepName === "property-details") {
    stepName = "property_details";
  }

  const farmhouse = await Farmhouse.findOne({
    _id: id,
    ownerId: userId,
    isDeleted: false,
  });

  if (!farmhouse) {
    return res.status(404).json({
      success: false,
      message: "Property not found",
    });
  }

  if (farmhouse.status === "published") {
    return res.status(400).json({
      success: false,
      message: "Cannot edit published property",
    });
  }

  // STEP HANDLER MAP (cleaner than switch)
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
  console.log(handler, stepName);

  if (!handler) {
    return res.status(400).json({
      success: false,
      message: `Invalid step: ${stepName}`,
    });
  }

  // execute step logic
  handler();

  console.log(farmhouse.location);

  // mark step complete
  farmhouse.completeStep(stepName);

  await farmhouse.save();

  res.json({
    success: true,
    message: `${stepName} updated successfully`,
    data: farmhouse,
    nextStep: farmhouse.onboardingProgress.currentStep,
    isReadyForReview: farmhouse.isReadyForReview(),
  });
};

const uploadImages = async (req, res) => {
  const { id } = req.params;
  const { id: userId } = req.user;

  const farmhouse = await Farmhouse.findOne({
    _id: id,
    ownerId: userId,
    isDeleted: false,
  });

  if (!farmhouse) {
    return res.status(404).json({
      success: false,
      message: "Property not found",
    });
  }

  if (farmhouse.status === "published") {
    return res.status(400).json({
      success: false,
      message: "Cannot modify published property",
    });
  }

  // ✅ FIX: files from multer.fields()
  const files = req.files?.images || [];

  if (!files.length) {
    return res.status(400).json({
      success: false,
      message: "No images uploaded",
    });
  }

  const s3 = createS3Client();

  // ✅ captions from body (text)
  let captions = req.body.captions || [];

  // handle single caption case
  if (!Array.isArray(captions)) {
    captions = [captions];
  }

  // validate captions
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

  // ✅ append images
  farmhouse.images.push(...uploadedImages);

  // ✅ ensure only one primary image
  const primaryImages = farmhouse.images.filter((img) => img.isPrimary);

  if (primaryImages.length === 0 && farmhouse.images.length > 0) {
    farmhouse.images[0].isPrimary = true;
  }

  if (primaryImages.length > 1) {
    farmhouse.images.forEach((img, i) => {
      img.isPrimary = i === 0;
    });
  }

  // ✅ mark step complete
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

const submitForReview = async (req, res) => {
  const farmhouse = await Farmhouse.findOne({
    _id: req.params.id,
    ownerId: req.user.id,
    isDeleted: false,
  });

  if (!farmhouse) {
    return res.status(404).json({
      success: false,
      message: "Property not found",
    });
  }

  // ❌ prevent invalid states
  if (farmhouse.status === "published") {
    return res.status(400).json({
      success: false,
      message: "Property is already published",
    });
  }

  if (farmhouse.status === "pending_review") {
    return res.status(400).json({
      success: false,
      message: "Property is already submitted for review",
    });
  }

  // 🔥 image validation
  if (farmhouse.images.length < 5) {
    return res.status(400).json({
      success: false,
      message: "Minimum 5 images required",
    });
  }

  // 🔥 step completion validation
  if (!farmhouse.isReadyForReview()) {
    return res.status(400).json({
      success: false,
      message: "Please complete all required steps before submitting",
      completedSteps: farmhouse.onboardingProgress.completedSteps,
    });
  }

  // ✅ submit
  const submitted = farmhouse.submitForReview();

  if (!submitted) {
    return res.status(400).json({
      success: false,
      message: "Unable to submit property",
    });
  }

  await farmhouse.save();

  res.json({
    success: true,
    message: "Property submitted for review successfully",
    data: farmhouse,
  });
};

const updateFarmhouse = async (req, res) => {
  try {
    const farmhouse = await Farmhouse.findOne({
      _id: req.params.id,
      ownerId: req.user._id,
      isDeleted: false,
    });

    if (!farmhouse) {
      return res.status(404).json({ success: false, error: "Not found" });
    }

    const allowedUpdates = [
      "propertyType", // ✅ added
      "basics",
      "location",
      "amenities",
      "specialFeatures",
      "images",
      "pricing",
      "rules",
      "isActive",
      "blockedDates",
    ];

    allowedUpdates.forEach((field) => {
      if (req.body[field] !== undefined) {
        farmhouse[field] = req.body[field];
      }
    });

    await farmhouse.save();

    res.json({
      success: true,
      message: "Updated successfully",
      data: farmhouse,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  updateFarmhouse,
  setPrimaryFarmhouseImage,
  addFarmhouseImages,
  removeFarmhouseImages,
  deleteFarmhouse,
  getMyFarmhouses,

  // ---- new --//
  createDraft,
  updateStep,
  submitForReview,
  uploadImages,
};