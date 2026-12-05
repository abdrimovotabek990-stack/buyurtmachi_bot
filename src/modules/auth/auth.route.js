const express = require("express");
const { login, logout, refreshToken } = require("./auth.controller");
const rateLimiter = require("../../middlewares/rateLimiter");

const router = express.Router();

router.post("/login", rateLimiter, login);
router.post("/logout", logout);
router.post("/refresh", refreshToken);

module.exports = router; 

