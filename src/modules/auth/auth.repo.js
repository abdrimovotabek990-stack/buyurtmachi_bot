const adminModel = require("../../models/admin.model.js");

const findByEmail = (email) => {
  return adminModel.findOne({ email });
};

const findById = (id) => {
  return adminModel.findById(id);
};

const incrementTokenVersion = (id) => {
  return adminModel.findByIdAndUpdate(
    id,
    { $inc: { tokenVersion: 1 } },
    { new: true }
  );
};

module.exports = {
  findByEmail,
  findById,
  incrementTokenVersion,
};