const express = require("express");
const router = express.Router();

const authenticateUser = require("../../middlewares/auth");
const authorizeRole = require("../../middlewares/authorizeRole");
const authorizePermission = require("../../middlewares/authorizePermission");
const validateMongoId = require("../../middlewares/validateMongoId");


const controller = require("../../controllers/admin/host.controller");

router.get(
"/",
[authenticateUser,authorizeRole("admin","sub-admin"),authorizePermission()],
controller.getAllHosts
);

router.get(
"/:hostId",
[authenticateUser,authorizeRole("admin","sub-admin"),authorizePermission(),validateMongoId("hostId")],
controller.getHostDetails
);

router.get(
"/:hostId/properties",
[authenticateUser,authorizeRole("admin","sub-admin"),authorizePermission(),validateMongoId("hostId")],
controller.getHostProperties
);

router.get(
"/:hostId/reviews",
[authenticateUser,authorizeRole("admin","sub-admin"),authorizePermission(),validateMongoId("hostId")],
controller.getHostReviews
);

router.patch(
"/:hostId/status",
[authenticateUser,authorizeRole("admin","sub-admin"),authorizePermission(),validateMongoId("hostId")],
controller.updateHostStatus
);

router.patch(
"/property/:propertyId/status",
[authenticateUser,authorizeRole("admin","sub-admin"),authorizePermission(),validateMongoId("propertyId")],
controller.updatePropertyStatus
);

module.exports = router;