const express = require("express");
const { login, logout, refreshToken, getMe } = require("./auth.controller");
const rateLimiter = require("../../middlewares/rateLimiter");
const { authenticate } = require("../../middlewares/auth");

const router = express.Router();

router.post("/login", rateLimiter, login);
router.post("/logout", logout);
router.post("/refresh", refreshToken);
router.get("/me", authenticate, getMe);

module.exports = router;

