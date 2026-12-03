import { asyncHandler } from "../../utils/asyncHandler.utils.js";

const Category = require("../../models/categories.model.js");

const ApiError = require("../../utils/ApiError.js");
const slugify = require("slugify");

export const createCategory = asyncHandler(async (req, res) => {
        const { name, description } = req.body;

        const existingCategory = await Category.findOne({ name: name.trim() });    
        
        if (existingCategory) {
            throw new ApiError(409, "Allaqachon mavjud")
        }


        let slug = slugify(name, { lower: true, strict: true }); 

        const slugExists = await Category.findOne({ slug });
        if (slugExists) {
            const randomNum = Math.random().toString(36).substring(2, 6);
            slug = `${slug}-${randomNum}`;
        }

        
        const category = await Category.create({ name: name.trim()});
    
        res.status(201).json({
            success: true,
            message: 'Kategoriya yaratildi',
            data: category
        });  
})