const { createCategory, deleteCategory, getAllCategories, getOneCategory, updateCategory } = require("./category.controller");

const express = require("express");

const router = express.Router();


router.post('/create', createCategory)
router.patch('/update/:id', updateCategory)
router.delete('/delete/:id', deleteCategory)
router.get('/all', getAllCategories)
router.get('/:id', getOneCategory)


module.exports = router