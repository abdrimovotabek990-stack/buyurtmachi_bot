const bcrypt = require("bcrypt");
const { findByEmail } = require("../repositories/admin.repository");
const ApiError = require("../utils/ApiError");
const { generateToken } = require("../utils/generateToken");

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