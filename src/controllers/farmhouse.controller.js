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

const updateFarmhouse = async (req, res) => {
  const { id: farmhouseId } = req.params;
  const { id: userId } = req.user;

  const farmhouse = await Farmhouse.findOne({ _id: farmhouseId, ownerId: userId, isDeleted: false }).lean();
  if (!farmhouse) {
    return res.status(404).json({ success: false, message: "Farmhouse not found or unauthorized" });
  }

  if (req.body.location?.coordinates) {
    farmhouse.location.coordinates = {
      ...farmhouse.location.coordinates,
      ...req.body.location.coordinates,
    };

    delete req.body.location.coordinates;
  }

  if (req.body.location) {
    farmhouse.location = {
      ...farmhouse.location,
      ...req.body.location,
    };

    delete req.body.location;
  }

  Object.assign(farmhouse, req.body);
  const updateFarmhouse = await Farmhouse.findByIdAndUpdate(farmhouseId, { $set: farmhouse }, { new: true });

  res.json({
    success: true,
    message: "Farmhouse updated successfully",
    data: updateFarmhouse,
  });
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
  deleteFarmhouse,
  getMyFarmhouses,
};
