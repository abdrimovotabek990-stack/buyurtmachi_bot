const { createCategory, deleteCategory, getAllCategories, getOneCategory, updateCategory } = require("./category.controller");
const { authenticate } = require("../../middlewares/auth");

const express = require("express");

const router = express.Router();


router.post('/create', authenticate, createCategory)
router.patch('/update/:id', authenticate, updateCategory)
router.delete('/delete/:id', authenticate, deleteCategory)
router.get('/all', getAllCategories)
router.get('/:id', getOneCategory)


module.exports = router