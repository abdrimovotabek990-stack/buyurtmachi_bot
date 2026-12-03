const express = require("express");
const { login, logout, refreshToken } = require("./auth.controller");
const { default: rateLimiter } = require("../../middlewares/rateLimiter");
const router = express.Router();



router.post('/api/auth/login', rateLimiter, login);
router.post('/api/auth/logout', logout);
router.post('/api/auth/refresh', refreshToken); 

export default router;