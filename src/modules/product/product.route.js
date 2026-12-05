const express = require("express");
const { authenticate } = require("../../middlewares/auth");
const { parseNewsBody, uploadNewsImages } = require("../../middlewares/upload");
const {
  createProduct,
  deleteImages,
  deleteProduct,
  getAllProducts,
  getMyProducts,
  getProductBySearch,
  getProductByslug,
  updateProduct,
} = require("./product.controller");

const router = express.Router();

router.post("/create", authenticate, uploadNewsImages, parseNewsBody, createProduct);
router.patch("/:id", authenticate, uploadNewsImages, parseNewsBody, updateProduct);
router.delete("/delete/:id", authenticate, deleteImages);
router.delete("/:id", authenticate, deleteProduct);
router.get("/", getAllProducts);
router.get("/my", authenticate, getMyProducts);
router.get("/search", getProductBySearch);
router.get("/:slug", getProductByslug);

module.exports = router;