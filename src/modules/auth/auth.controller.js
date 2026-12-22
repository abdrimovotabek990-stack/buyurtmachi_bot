const { loginSchema } = require("./auth.validate.js");
const cookieOptions = require("../../config/cookieOptions");
const dotenv = require('dotenv')
dotenv.config()

const {
  loginAdmin,
  logoutAdmin,
  refreshAdminToken,
} = require("./auth.service.js");

const login = async (req, res) => {
  try {
    const { error, value } = loginSchema.validate(req.body, { abortEarly: false });

    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details.map((mess) => mess.message),
      });
    }

    const result = await loginAdmin(value);  //login servesga yozildi(paarolni bcrypt bn solishtirhs va jwt orqali tekshirish)

    res.cookie("accessToken", result.accessToken, {
      ...cookieOptions,
      maxAge: 15 * 60 * 1000,
    });

    res.cookie("refreshToken", result.refreshToken, {
      ...cookieOptions,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      message: "Tizimga kirdingiz",
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
      user: result.user,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      message:
        error.message ||
        "Kirish jarayonida xatolik yuz berdi, iltimos qaytadan urinib ko'ring",
    });
  }
};

const logout = async (req, res) => {
  try {
    await logoutAdmin(req.cookies.refreshToken); //service

    res.clearCookie("accessToken", cookieOptions);
    res.clearCookie("refreshToken", cookieOptions);

    return res.status(200).json({ message: "Tizimdan muvaffaqiyatli chiqdingiz" });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      message: "Chiqishda xatolik yuz berdi, qaytadan urinib ko'ring",
      error: error.message,
    });
  }
};

const refreshToken = async (req, res) => {
  try {
    const tokens = await refreshAdminToken(req.cookies.refreshToken);

    res.cookie("accessToken", tokens.accessToken, {
      ...cookieOptions,
      maxAge: 15 * 60 * 1000,
    });

    res.cookie("refreshToken", tokens.refreshToken, {
      ...cookieOptions,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({ message: "Tokeningiz yangilandi" });
  } catch (error) {
    if (error.statusCode === 401) {
      res.clearCookie("accessToken", cookieOptions);
      res.clearCookie("refreshToken", cookieOptions);
    }

    return res.status(error.statusCode || 500).json({
      message:
        error.message ||
        "Tokenni yangilashda server xatoligi yuz berdi, qaytadan urinib ko'ring",
    });
  }
};

const getMe = async (req, res) => {
  const admin = req.user;
  return res.status(200).json({
    success: true,
    user: {
      id: admin._id,
      name: admin.name || admin.username || admin.email,
      username: admin.username,
      email: admin.email,
      role: admin.role || "ADMIN",
    },
  });
};

module.exports = {
  login,
  logout,
  refreshToken,
  getMe,
};