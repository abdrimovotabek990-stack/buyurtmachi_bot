const { RateLimiterMemory } = require("rate-limiter-flexible");

const limiter = new RateLimiterMemory({
  points: 5, // 5 ta urinish
  duration: 15 * 60, // 15 daqiqa (soniyalarda)
});

const rateLimiter = async (req, res, next) => {
  try {
    await limiter.consume(req.ip);
    next();
  } catch (rejRes) {
    return res.status(429).json({
      success: false,
      message: "Juda ko'p urinish qildingiz, 15 daqiqadan keyin qayta urinib ko'ring",
    });
  }
};

module.exports = rateLimiter;