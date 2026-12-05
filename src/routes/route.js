const express = require('express');
const router = express.Router();


const authRoutes = require('../modules/auth/auth.route');
const productRoutes = require('../modules/product/product.route');
const categoriesRoutes = require('../modules/category/category.route')

router.use('/auth', authRoutes);
router.use('/categories', categoriesRoutes)
router.use('/products', productRoutes);

module.exports = router;