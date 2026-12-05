const express = require('express');
const router = express.Router();


const authRoutes = require('../modules/auth/auth.route');
const productRoutes = require('../modules/product/product.route');
const categoriesRoutes = require('../modules/category/category.route')

router.use('/auth', authRoutes);
router.use('/products', productRoutes);
router.use('/categories', categoriesRoutes)

module.exports = router;