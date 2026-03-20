const express = require("express");
const router = express.Router();

const authorizeRole = require("../../middlewares/authorizeRole");
const authorizePermission = require("../../middlewares/authorizePermission");
const validateMongoId = require("../../middlewares/validateMongoId");
const authenticateUser = require("../../middlewares/auth");

// ✅ FIXED PATH
const userController = require("../../controllers/admin/user.controller");

// ==============================
// GET ALL USERS
// ==============================
router.get(
  "/",
  [authenticateUser, authorizeRole("admin", "sub-admin"), authorizePermission()],
  userController.getAllUsers
);

// ==============================
// GET USER DETAILS
// ==============================
router.get(
  "/:userId",
  [
    authenticateUser,
    authorizeRole("admin", "sub-admin"),
    authorizePermission(),
    validateMongoId("userId"),
  ],
  userController.getUserDetails
);

// ==============================
// GET USER REVIEWS
// ==============================
router.get(
  "/:userId/reviews",
  [
    authenticateUser,
    authorizeRole("admin", "sub-admin"),
    authorizePermission(),
    validateMongoId("userId"),
  ],
  userController.getUserReviews
);

// ==============================
// GET USER BOOKINGS
// ==============================
router.get(
  "/:userId/bookings",
  [
    authenticateUser,
    authorizeRole("admin", "sub-admin"),
    authorizePermission(),
    validateMongoId("userId"),
  ],
  userController.getUserBookings
);

// ==============================
// GET USER ORDERS
// ==============================
router.get(
  "/:userId/orders",
  [
    authenticateUser,
    authorizeRole("admin", "sub-admin"),
    authorizePermission(),
    validateMongoId("userId"),
  ],
  userController.getUserOrders
);

// ==============================
// UPDATE USER STATUS
// ==============================
router.patch(
  "/:userId/status",
  [
    authenticateUser,
    authorizeRole("admin", "sub-admin"),
    authorizePermission(),
    validateMongoId("userId"),
  ],
  userController.updateUserStatus
);

// ==============================
// GET MY PROFILE
// ==============================
router.get(
  "/me",
  [authenticateUser, authorizeRole("admin", "sub-admin")],
  userController.getMyProfile
);

module.exports = router;