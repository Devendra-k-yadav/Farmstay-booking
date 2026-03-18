const express = require("express");
const router = express.Router();

const authenticateUser = require("../../middlewares/auth");
const authorizeRole = require("../../middlewares/authorizeRole");
const authorizePermission = require("../../middlewares/authorizePermission");
const validateMongoId = require("../../middlewares/validateMongoId");
const authenticateUser = require("../../middlewares/auth");
const authorizeRole = require("../../middlewares/authorizeRole");
const userController = require("../../controllers/admin/user.controller");


const controller = require("../../controllers/admin/user.controller");

router.get(
  "/",
  [authenticateUser, authorizeRole("admin","sub-admin"), authorizePermission()],
  controller.getAllUsers
);

router.get(
  "/:userId",
  [authenticateUser, authorizeRole("admin","sub-admin"), authorizePermission(), validateMongoId("userId")],
  controller.getUserDetails
);

router.get(
  "/:userId/reviews",
  [authenticateUser, authorizeRole("admin","sub-admin"), authorizePermission(), validateMongoId("userId")],
  controller.getUserReviews
);

router.get(
  "/:userId/bookings",
  [authenticateUser, authorizeRole("admin","sub-admin"), authorizePermission(), validateMongoId("userId")],
  controller.getUserBookings
);

router.get(
  "/:userId/orders",
  [authenticateUser, authorizeRole("admin","sub-admin"), authorizePermission(), validateMongoId("userId")],
  controller.getUserOrders
);

router.patch(
  "/:userId/status",
  [authenticateUser, authorizeRole("admin","sub-admin"), authorizePermission(), validateMongoId("userId")],
  controller.updateUserStatus
);

router.route("/me").get([authenticateUser, authorizeRole("admin", "sub-admin")], userController.getMyProfile);

module.exports = router;
