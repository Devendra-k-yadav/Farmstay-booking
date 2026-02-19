const router = require("express").Router();
const wishlistController = require("../controllers/wishlist.controller");
const authenticateUser = require("../middlewares/auth");
const validator = require("../middlewares/validator");
const { validateFarmhouseId } = require("../validations/farmhouse.validation");

router
  .route("/toggle")
  .post([authenticateUser, validator(validateFarmhouseId)], wishlistController.toggleWishlist);

router.route("/").get([authenticateUser], wishlistController.getMyWishlist);

module.exports = router;
