const Category = require('../../models/categories.model.js');
const asyncHandler = require('../../utils/asyncHandler.utils.js')
const ApiError = require("../../utils/ApiError.utils.js");
const slugify = require("slugify");
const News = require('../../');
const productModel = require('../../models/product.model.js');
const { createCategoryService } = require('./category.service.js');


const createCategory = asyncHandler(async (req, res) => {
        // const { name } = req.body;

        // const existingCategory = await Category.findOne({ name: name.trim() });    
        
        // if (existingCategory) {
        //     throw new ApiError(409, "Allaqachon mavjud")
        // }


        // let slug = slugify(name, { lower: true, strict: true }); 

        // const slugExists = await Category.findOne({ slug });
        // if (slugExists) {
        //     const randomNum = Math.random().toString(36).substring(2, 6);
        //     slug = `${slug}-${randomNum}`;
        // }

        // const category = await Category.create({ name: name.trim(), slug });

        const category = await createCategoryService(req.body.name);

        res.status(201).json({
            success: true,
            message: 'Kategoriya yaratildi',
            data: category
        });   
    })

const updateCategory = asyncHandler(async (req, res) => {
        // const { id } = req.params;
        // const { name } = req.body;

        // const category = await Category.findById(id);
        // if (!category) {
        //     throw new ApiError(404, 'Kategoriya topilmadi');
        // }

        // const trimmedName = name.trim();
        // if (name && name.trim() !== category.name) {
        //     const existingCategory = await Category.findOne({ name: trimmedName, _id: { $ne: id } });   

        //     if (existingCategory) {
        //         throw new ApiError(409, 'Ushbu nomdagi kategoriya oldindan mavjud');
        //     }
        // }

        // let slug = slugify(trimmedName, { lower: true, strict: true });
        // const slugExists = await Category.findOne({ slug, _id: { $ne: id } });
        // if (slugExists) {
        //     const randomNum = Math.random().toString(36).substring(2, 6);
        //     slug = `${slug}-${randomNum}`;
        // }

        // category.name = trimmedName;
        // category.slug = slug;


        // await category.save();

        const category = await updateCategoryService(req.params.id, req.body.name);

        res.status(200).json({
            success: true,
            message: 'Kategoriya yangilandi',
            data: category
        }); 
})

const deleteCategory = asyncHandler(async (req, res) => {

        // const { id } = req.params;

        // const category = await Category.findById(id);
        // if (!category) {
        //     throw new ApiError(404, 'Kategoriya topilmadi');
        // }

        // const categoryCount = await productModel.countDocuments({ category: id });
        
        // if (categoryCount > 0) {
        //     throw new ApiError(400, 'Bu kategoriyada mahsulotlar mavjud bo\'lganligi sababli uni o\'chirish mumkin emas');
        // }

        // await category.deleteOne();

        const category = await deleteCategoryService(req.params.id);    

        res.status(200).json({
            success: true,
            message: 'Kategoriya o\'chirildi',
            data: category
        });
})


const getAllCategories = asyncHandler(async (req, res) => {
    // const categories = await Category.find().sort({ created: -1 });

    const categories = await getAllCategoriesService();

    res.status(200).json({
        success: true,
        message: " Kategoriyalar ro'yhati",
        data: categories
    });
});

const getOneCategory = asyncHandler(async (req, res) => {
    // const {id} = req.params

    // const category = await Category.findById(id)

    // if (!category) {
    //     throw new ApiError(404, "Kategoriya topilmadii")
    // }

    const category = await getOneCategoryService(req.params.id);

    res.status(200).json({
        success: true,
        message: "Kategoriya topildi",
        data: category
    })
})

module.exports = {
    createCategory,
    updateCategory,
    deleteCategory,
    getAllCategories,
    getOneCategory
}