const express = require('express');
const router = express.Router();


const authRoutes = require('../modules/auth/auth.route');
const productRoutes = require('../modules/product/product.route');
const categoriesRoutes = require('../modules/category/category.route')
const userRoutes = require("../modules/user/user.route");

router.use('/auth', authRoutes);
router.use('/categories', categoriesRoutes)
router.use('/products', productRoutes);
router.use("/users", userRoutes);

module.exports = router;