const express = require("express");
const router = express.Router();

const farmhouseController = require("../controllers/farmhouse.controller");

router.route("/search").get(farmhouseController.searchFarmhouses);

module.exports = router;
