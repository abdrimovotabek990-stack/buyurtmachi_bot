const express = require('express');
const router = express.Router();


const authRoutes = require('../modules/auth/auth.route');
const productRoutes = require('../modules/product/product.route');
const categoriesRoutes = require('../modules/category/category.route')
const userRoutes = require("../modules/user/user.route");
const courierRoutes = require('../modules/courier/courier.route')
const cardRoutes = require('../modules/card/card.route')
const orderRoutes = require('../modules/order/order.route') 

router.use('/auth', authRoutes);
router.use('/categories', categoriesRoutes)
router.use('/products', productRoutes);
router.use("/users", userRoutes);
router.use('/courier', courierRoutes)
router.use('/card', cardRoutes)
router.use('/order', orderRoutes)

module.exports = router;