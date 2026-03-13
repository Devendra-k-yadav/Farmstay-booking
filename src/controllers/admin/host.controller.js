const { User } = require("../../models/user");
const { Farmhouse } = require("../../models/farmhouse");
const { FarmhouseReview } = require("../../models/farmhouseReview");

exports.getAllHosts = async (req,res)=>{

const hosts = await User.find({ roles:"host" })
.select("firstName lastName email phone isHostVerified createdAt");

res.json({success:true,data:hosts});

};


exports.getHostDetails = async (req,res)=>{

const host = await User.findById(req.params.hostId);

res.json({success:true,data:host});

};


exports.getHostProperties = async (req,res)=>{

const properties = await Farmhouse.find({
ownerId:req.params.hostId,
isDeleted:false
});

res.json({success:true,data:properties});

};


exports.getHostReviews = async (req,res)=>{

const properties = await Farmhouse.find({
ownerId:req.params.hostId
}).select("_id");

const ids = properties.map(p=>p._id);

const reviews = await FarmhouseReview.find({
farmhouseId:{ $in: ids }
});

res.json({success:true,data:reviews});

};


exports.updateHostStatus = async (req,res)=>{

const host = await User.findByIdAndUpdate(
req.params.hostId,
{ isActive:req.body.isActive },
{ new:true }
);

res.json({success:true,data:host});

};


exports.updatePropertyStatus = async (req,res)=>{

const property = await Farmhouse.findByIdAndUpdate(
req.params.propertyId,
{ status:req.body.status },
{ new:true }
);

res.json({success:true,data:property});

};