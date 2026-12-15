const express = require("express");
const { getCart, addToCart, editCartItem, deleteCartItem, clearCart } = require("./card.controller");

const { authenticate } = require("../../middlewares/auth");

const router = express.Router();

router.use(authenticate);

router.get("/getCart/:userId", getCart);
router.post("/addCard", addToCart);
router.put("/editCard/:userId/items/:itemId", editCartItem);
router.delete("/deleteCard/:userId/items/:itemId", deleteCartItem);
router.delete("/clearCard/:userId", clearCart);

module.exports = router;    