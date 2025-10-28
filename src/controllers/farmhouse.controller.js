const { PutObjectCommand, DeleteObjectCommand } = require("@aws-sdk/client-s3");
const { randomString } = require("../utils/stringUtils");
const { Farmhouse } = require("../models/farmhouse");
const createS3Client = require("../config/s3");

const getMyFarmhouses = async (req, res) => {
  const { id: userId } = req.user;

  const farmhouses = await Farmhouse.find({ ownerId: userId });
  res.json({ success: true, data: farmhouses });
};

const createFarmhouse = async (req, res) => {
  const { files } = req;
  const { id: userId } = req.user;

  if (!files || files.length === 0) {
    return res.status(400).json({ success: false, message: "At least one image is required" });
  }

  const images = [];
  const s3 = createS3Client();

  await Promise.all(
    files.map((file) => {
      const imageName = `farmhouse/images/${randomString()}-${file.originalname}`;
      const params = {
        Bucket: process.env.AWS_BUCKET_NAME,
        Key: imageName,
        Body: file.buffer,
        ContentType: file.mimetype,
        ACL: "public-read",
      };

      const imageUrl = `https://${params.Bucket}.s3.${process.env.AWS_REGION}.amazonaws.com/${params.Key}`;
      images.push({ url: imageUrl });

      return s3.send(new PutObjectCommand(params));
    })
  );

  const farmhouse = await Farmhouse.create({
    ...req.body,
    ownerId: userId,
    images,
  });

  res.status(201).json({
    success: true,
    message: "Farmhouse created successfully",
    data: farmhouse,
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

const updateFarmhouse = async (req, res) => {
  const { id: farmhouseId } = req.params;
  const { id: userId } = req.user;

  const farmhouse = await Farmhouse.findOne({ _id: farmhouseId, ownerId: userId, isDeleted: false }).lean();

  if (!farmhouse) {
    return res.status(404).json({ success: false, message: "Farmhouse not found or unauthorized" });
  }

  const updatedData = { ...farmhouse };

  if (req.body.location) {
    const { location } = req.body;

    if (location.coordinates) {
      updatedData.location = {
        ...updatedData.location,
        coordinates: {
          ...updatedData.location?.coordinates,
          ...location.coordinates,
        },
      };

      delete location.coordinates;
    }

    updatedData.location = {
      ...updatedData.location,
      ...location,
    };

    delete req.body.location;
  }

  Object.assign(updatedData, req.body);

  const updatedFarmhouse = await Farmhouse.findByIdAndUpdate(
    farmhouseId,
    { $set: updatedData },
    { new: true }
  );

  res.json({
    success: true,
    message: "Farmhouse updated successfully",
    data: updatedFarmhouse,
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
      const key = `farmhouse/images/${randomString()}-${file.originalname}`;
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

  if (farmhouse.images && farmhouse.images.length > 0) {
    const s3 = createS3Client();

    await Promise.all(
      farmhouse.images.map((img) => {
        const key = img.url.split(".amazonaws.com/")[1];

        return s3.send(
          new DeleteObjectCommand({
            Bucket: process.env.AWS_BUCKET_NAME,
            Key: key,
          })
        );
      })
    );
  }

  await farmhouse.deleteOne();

  res.status(200).json({
    success: true,
    message: "Farmhouse and all associated images deleted successfully",
  });
};

module.exports = {
  createFarmhouse,
  updateFarmhouse,
  addFarmhouseImages,
  removeFarmhouseImages,
  setPrimaryFarmhouseImage,
  deleteFarmhouse,
  getMyFarmhouses,
};
