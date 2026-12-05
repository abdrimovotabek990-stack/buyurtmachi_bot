const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { findByEmail } = require("./auth.repo.js");
const ApiError = require("../../utils/ApiError.utils.js");
const generateToken = require("../../utils/tokens.utils.js");

const loginAdmin = async ({ email, password }) => {
  const admin = await findByEmail(email);

  if (!admin) {
    throw new ApiError(401, "Email yoki parol noto'g'ri");
  }

  const isPassword = await bcrypt.compare(password, admin.password);

  if (!isPassword) {
    throw new ApiError(401, "Email yoki parol noto'g'ri");
  }

  const { accessToken, refreshToken } = await generateToken(admin);

  return {
    accessToken,
    refreshToken,
    user: {
      id: admin._id,
    },
  };
};


module.exports = { loginAdmin };