export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new ApiError(403, "Bu amalni bajarish uchun sizda ruxsat yo'q"));
    }
    return next();
  };
};