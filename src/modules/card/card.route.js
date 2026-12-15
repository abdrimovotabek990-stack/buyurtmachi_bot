const express = require("express");
const { getCart, addToCart, editCartItem, deleteCartItem, clearCart } = require("./card.controller");

const { authenticate } = require("../../middlewares/auth");

const router = express.Router();

router.use(authenticate);

router.get("/:userId", getCart);
router.post("/add", addToCart);
router.put("/edit/:userId/items/:itemId", editCartItem);
router.delete("/delete/:userId/items/:itemId", deleteCartItem);
router.delete("/clear/:userId", clearCart);

module.exports = router;