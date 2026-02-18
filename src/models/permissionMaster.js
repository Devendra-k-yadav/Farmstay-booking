const mongoose = require("mongoose");

const permissionMasterSchema = new mongoose.Schema(
  {
    module: {
      type: String,
      required: true,
      uppercase: true,
    },

    roleType: {
      type: String,
      enum: ["sub-admin", "sub-host"],
      required: true,
    },

    actions: [
      {
        key: { type: String, required: true, uppercase: true },
        label: { type: String, required: true },
      },
    ],
  },
  { timestamps: true }
);

module.exports.PermissionMaster = mongoose.model("PermissionMaster", permissionMasterSchema);
