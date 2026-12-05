import { authenticate } from "../../middlewares/auth";
import { parseNewsBody, uploadNewsImages } from "../../middlewares/upload";
import { createProduct, deleteImages, deleteProduct, getAllProducts, getMyProducts, getProductBySearch, getProductByslug, updateProduct } from "./product.controller";

const express = require("express");


const router = express.Router();

router.post('/api/products',authenticate, uploadNewsImages, parseNewsBody, createProduct);
router.patch('/api/products/:id', authenticate, uploadNewsImages, parseNewsBody, updateProduct);
router.delete('/api/products/:id',authenticate, deleteProduct)
router.delete('/api/products/delete/:id', authenticate, deleteImages)
router.get('/api/products', getAllProducts)
router.get('/api/products/my',authenticate, getMyProducts)
router.get('/api/products/search', getProductBySearch)
router.get('/api/products/:slug', getProductByslug)

export default router;    