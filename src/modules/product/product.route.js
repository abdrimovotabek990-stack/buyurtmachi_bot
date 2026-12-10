const express = require("express");
const { authenticate } = require("../../middlewares/auth");
const { uploadProductImages, parseProductBody } = require("../../middlewares/upload");
const { createProduct, updateProduct, deleteImages, deleteProduct, getAllProducts, getProductByslug } = require("./product.controller");
const { getProductBySearch } = require("./product.service");


const router = express.Router();

router.post("/create", authenticate, uploadProductImages, parseProductBody, createProduct);
router.patch("/update/:id", authenticate, uploadProductImages, parseProductBody, updateProduct);
router.delete("/deleteimg/:id", authenticate, deleteImages);
router.delete("/delete/:id", authenticate, deleteProduct);
router.get("/allproducts", getAllProducts);
router.get("/:slug", getProductByslug);
router.get("/search", getProductBySearch);

module.exports = router;