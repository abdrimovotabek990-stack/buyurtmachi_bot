const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const dotenv = require('dotenv')
dotenv.config()
const {
  findByEmail,
  findById,
  incrementTokenVersion,
} = require("./auth.repo.js");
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

const logoutAdmin = async (refreshToken) => {
  if (!refreshToken) return;

  try {
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    await incrementTokenVersion(decoded.userId);
  } catch (err) {
    return;
  }
};

const refreshAdminToken = async (refreshToken) => {
  if (!refreshToken) {
    throw new ApiError(401, "Refresh token topilmadi");
  }

  let decoded;
  try {
    decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
  } catch (err) {
    throw new ApiError(401, "Refresh token muddati tugagan yoki yaroqsiz");
  }

  const user = await findById(decoded.userId);

  if (!user || (user.tokenVersion ?? 0) !== (decoded.tokenVersion ?? 0)) {
    throw new ApiError(401, "Token yaroqsizligi uchun bekor qilingan, qaytadan kiring");
  }

  const tokens = await generateToken(user);

  return {
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  };
};

module.exports = {
  loginAdmin,
  logoutAdmin,
  refreshAdminToken,
};