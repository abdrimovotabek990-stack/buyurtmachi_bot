const adminModel = require("../../models/admin.model");

const findByEmail = (email) => {
  return adminModel.findOne({ email });
};

module.exports = {
  findByEmail,
};