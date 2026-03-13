const { User } = require("../../models/user");
const { FarmhouseBooking } = require("../../models/farmhouseBooking");
const { FarmhouseReview } = require("../../models/farmhouseReview");

exports.getAllUsers = async (req,res)=>{

const { page=1, limit=10 } = req.query;
const skip = (page-1)*limit;

const users = await User.find({ roles:"user" })
.select("-password")
.skip(skip)
.limit(Number(limit))
.sort({createdAt:-1});

const total = await User.countDocuments({roles:"user"});

res.json({
success:true,
data:users,
pagination:{
total,
page:Number(page),
pages:Math.ceil(total/limit)
}
});

};


exports.getUserDetails = async (req,res)=>{

const { userId } = req.params;

const user = await User.findById(userId).select("-password");

res.json({
success:true,
data:user
});

};


exports.getUserReviews = async (req,res)=>{

const { userId } = req.params;

const reviews = await FarmhouseReview.find({ userId })
.populate("farmhouseId","name location")
.sort({createdAt:-1});

res.json({
success:true,
data:reviews
});

};


exports.getUserBookings = async (req,res)=>{

const { userId } = req.params;

const bookings = await FarmhouseBooking.find({ userId })
.populate("farmhouseId","name location pricePerNight")
.sort({createdAt:-1});

res.json({
success:true,
data:bookings
});

};


exports.getUserOrders = async (req,res)=>{

const { userId } = req.params;

const bookings = await FarmhouseBooking.find({ userId })
.select("paymentStatus paymentId paymentMethod finalAmount paidAt");

res.json({
success:true,
data:bookings
});

};


exports.updateUserStatus = async (req,res)=>{

const { userId } = req.params;
const { isActive } = req.body;

const user = await User.findByIdAndUpdate(
userId,
{ isActive },
{ new:true }
);

res.json({
success:true,
message:"User status updated",
data:user
});

};