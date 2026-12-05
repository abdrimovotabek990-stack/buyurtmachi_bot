const jwt = require("jsonwebtoken");
const { loginSchema } = require("./auth.validate.js");
const { cookieOptions } = require("../../config/cookieOptions");
const User = require("../../models/admin.model.js");
const { loginAdmin } = require("./auth.service.js");
const  generateToken  = require("../../utils/tokens.utils.js");
const Admin = require('../../models/admin.model.js')

const login = async (req, res) => {
  try {
    const {error, value} = loginSchema.validate(req.body, {abortEarly: false})

    if(error) {
      return res.status(400).json({
        success: false,
        message: error.details.map(mess => mess.message)
      })
    }

    const result = await loginAdmin(value);

    res.cookie('accessToken', result.accessToken, {
      ...cookieOptions,
      maxAge: 15 * 60 * 1000,    
    });

    res.cookie('refreshToken', result.refreshToken, {
      ...cookieOptions,
      maxAge: 7 * 24 * 60 * 60 * 1000, 
    });
    
    return res.status(200).json({
      message: "Tizimga kiridingiz",
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
      user: result.user,
    });
    
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      message: error.message || "Kirish jarayonida xatolik yuz berdi, iltimos qaytadan urinib ko'ring",
    });
  }
};

const logout = async (req, res) => {
  try {
    res.clearCookie('accessToken', cookieOptions);
    res.clearCookie('refreshToken', cookieOptions);

    return res.status(200).json({ message: "Tizimdan muvaffaqiyatli chiqdingiz" });
  } catch (error) {
    return res.status(500).json({
      message: "Chiqishda xatolik yuz berdi, qaytadan urinib ko'ring",
      error: error.message,
    });
  }
};

const refreshToken = async (req, res) => {
  try {
    const checkRefreshToken = req.cookies.refreshToken;

    if (!checkRefreshToken) {
      return res.status(401).json({ message: "Refresh token topilmadi" });
    }

    let decoded;
    try {
      decoded = jwt.verify(checkRefreshToken, process.env.JWT_REFRESH_SECRET);
    } catch (err) {
      res.clearCookie('accessToken', cookieOptions);
      res.clearCookie('refreshToken', cookieOptions);
      return res.status(401).json({ message: "Refresh token muddati tugagan yoki yaroqsiz" });
    }

    const user = await Admin.findById(decoded.userId);

    if (!user || user.tokenVersion !== decoded.tokenVersion) {
      res.clearCookie('accessToken', cookieOptions);
      res.clearCookie('refreshToken', cookieOptions);
      return res.status(401).json({ message: "Token yaroqsizlig uchun bekor qilingan, qaytadan kiring" });
    }

    const tokens = await generateToken(user)

    res.cookie('accessToken', tokens.accessToken, {
      ...cookieOptions,
      maxAge: 15 * 60 * 1000, // 15 minut ishlaydi
    });

    res.cookie('refreshToken', tokens.refreshToken, {
      ...cookieOptions,
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 kun ishlaydi
    });

    return res.status(200).json({ message: "Tokeningiz yangilandi" });
  } catch (error) {
    return res.status(500).json({
      message: "Tokenni yangilashda server xatoligi yuz berdi, qaytadan urinib ko'ring",
      error: error.message,
    });
  }
};

module.exports = {
  login,
  logout,
  refreshToken,
};
  