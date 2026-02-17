const { Farmhouse } = require("../models/farmhouse");

const searchFarmhouses = async (req, res) => {
  let {
    lat,
    lng,
    radius = 25,
    minPrice,
    maxPrice,
    city = "",
    area = "",
    page = 1,
    limit = 20,
  } = req.query;

  lat = lat !== undefined ? Number(lat) : undefined;
  lng = lng !== undefined ? Number(lng) : undefined;
  radius = Number(radius);
  page = Number(page);
  limit = Math.min(Number(limit), 50);

  // -------------------------------
  // COMMON FILTERS (PUBLIC ONLY)
  // -------------------------------
  const filters = {
    status: "active",
    isDeleted: false,
  };

  if (city.trim()) {
    filters["location.city"] = {
      $regex: `^${city.trim()}$`,
      $options: "i",
    };
  }

  if (area.trim()) {
    filters["location.area"] = {
      $regex: `^${area.trim()}$`,
      $options: "i",
    };
  }

  if (minPrice || maxPrice) {
    filters.pricePerNight = {};
    if (minPrice) filters.pricePerNight.$gte = Number(minPrice);
    if (maxPrice) filters.pricePerNight.$lte = Number(maxPrice);
  }

  // -------------------------------
  // MODE 1: LOCATION-BASED SEARCH
  // -------------------------------
  if (lat !== undefined && lng !== undefined) {
    if (
      Number.isNaN(lat) ||
      Number.isNaN(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid latitude and longitude are required",
      });
    }

    const userLocation = {
      type: "Point",
      coordinates: [lng, lat],
    };

    const result = await Farmhouse.aggregate([
      {
        $geoNear: {
          near: userLocation,
          distanceField: "distance",
          maxDistance: radius * 1000,
          spherical: true,
          query: filters,
        },
      },
      { $sort: { distance: 1 } },
      {
        $facet: {
          data: [{ $skip: (page - 1) * limit }, { $limit: limit }],
          totalCount: [{ $count: "count" }],
        },
      },
    ]);

    const farmhouses = result[0].data;
    const totalItems = result[0].totalCount[0]?.count || 0;
    const totalPages = Math.ceil(totalItems / limit);

    return res.json({
      success: true,
      data: farmhouses,
      pagination: {
        totalItems,
        currentPage: page,
        totalPages,
        hasPrev: page > 1,
        hasNext: page < totalPages,
      },
      searchMode: "location",
    });
  }

  // -------------------------------
  // MODE 2: CITY / AREA SEARCH
  // -------------------------------
  if (city || area) {
    const totalItems = await Farmhouse.countDocuments(filters);
    const totalPages = Math.ceil(totalItems / limit);

    const farmhouses = await Farmhouse.find(filters)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    return res.json({
      success: true,
      data: farmhouses,
      pagination: {
        totalItems,
        currentPage: page,
        totalPages,
        hasPrev: page > 1,
        hasNext: page < totalPages,
      },
      searchMode: "city",
    });
  }

  // -------------------------------
  // MODE 3: DEFAULT SEARCH (NO LOCATION / CITY)
  // -------------------------------
  const totalItems = await Farmhouse.countDocuments(filters);
  const totalPages = Math.ceil(totalItems / limit);

  const farmhouses = await Farmhouse.find(filters)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();

  res.json({
    success: true,
    data: farmhouses,
    pagination: {
      totalItems,
      currentPage: page,
      totalPages,
      hasPrev: page > 1,
      hasNext: page < totalPages,
    },
    searchMode: "default",
  });
};;


module.exports = {
  searchFarmhouses,
};
