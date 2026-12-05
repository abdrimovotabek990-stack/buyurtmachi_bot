const { sanitizeDescription, sanitizeTitle } = require("../../utils/sanitize.utils.js");

const Product = require("../../models/product.model.js");
const Category = require("../../models/categories.model.js");
const ApiError = require("../../utils/ApiError.utils.js");
const { formatUploadedFiles, deleteFiles } = require("./product.service.js");

    
const createProduct = async (req, res, next) => {
    const uploadImages = req.files || [];
    try {
        const { title, description, price, categoryId, quantity = 0, isActive = true } = req.body;
        const tags = req.body.tags || [];

        const categoryExist = await Category.findById(categoryId);
        if (!categoryExist) {
            throw new ApiError(404, 'Ushbu turdagi kategoriya topilmadi');
        }

        if (uploadImages.length > 5) {
            throw new ApiError(400, '5 ta rasmgacha ruxsat berilgan');
        }
        
        const images = formatUploadedFiles(uploadImages);

        const product = await Product.create({
            title: sanitizeTitle(title),
            description: sanitizeDescription(description),
            price: Number(price),
            category: categoryId,
            quantity: Number(quantity),
            isActive: isActive,
            images,
        });

        await product.populate("category", "name")

        res.status(201).json({
            success: true,
            message: "Mahsulot muvaffaqiyatli yaratildi",
            data: product
        });
    } catch (error) {
        if (uploadImages.length > 0) {
            await deleteFiles(uploadImages);
        }
        res.status(500).json({
            success: false,
            message: error.message || 'Yangilik yaratishda xatolik yuz berdi'
        });
    }
};


const updateProduct = async (req, res) => {
    const uploadImages = req.files || [];
    try {
        const { id } = req.params;
        const { title, description, price, categoryId, quantity, isActive } = req.body;

        const product = await Product.findById(id)
        if (!product) {
            throw new ApiError(404, "Mahsulot topilmadi");
        }

        if (categoryId !== undefined) {
            const categoryExist = await Category.findById(categoryId);
            if (!categoryExist) {
                throw new ApiError(404, 'Ushbu turdagi kategoriya topilmadi');
            }
            product.category = categoryId;
        }

        if (title !== undefined) {
            product.title = sanitizeTitle(title);
        }

        if (description !== undefined) {
            product.description = sanitizeDescription(description);
        }

        if (price !== undefined) {
            product.price = Number(price);
        }

        if (quantity !== undefined) {
            product.quantity = Number(quantity);
        }

        if (isActive !== undefined) {
            product.isActive = isActive;
        }

        const removeImages = toArray(req.body.removeImages);

        const DeleteImages =  []

        if (removeImages.length > 0) {
            product.images = product.images.filter((img) => {
                if (removeImages.includes(img.filename)) {
                    DeleteImages.push(img);
                    return false;
                }
                return true;
            });
        }

        const newImages = formatUploadedFiles(uploadImages);
        if (product.images.length + newImages.length > 5) {
            throw new ApiError(400, "Mahsulotda ko'pi bilan 5 ta rasm bo'lishi mumkin");
        }
        product.images.push(...newImages);

        await product.save();

        if (DeleteImages.length > 0) {
            await deleteFiles(DeleteImages);
        }

        await product.populate("category", "name");

        res.status(200).json({
            success: true,
            message: "Mahsulot muvaffaqiyatli yangilandi",
            data: product,
        });
    } catch (error) {
        if (uploadImages.length > 0) {
            await deleteFiles(uploadImages);
        }
        next(error);
    }
}


const deleteProduct = async (req, res) => {
    try {
        const {id} = req.params

        const product = await Product.findById(id)
        if(!product){
            throw new ApiError(404, "Mahsulot topilmadi")
        }

        const isOwner = product.author.toString() === req.user._id.toString();
        const isAdmin = req.user.role === "ADMIN";
        if(!isAdmin && !isOwner){
            throw new ApiError(400, "Siz faqat o'zingiz yaratgan mahsulotni o'chira olasz")
        }
        const deleteImages = [...product.images];   

        await product.deleteOne()

        if (deleteImages.length >0){
            await deleteFiles(deleteImages)
        }

        res.status(200).json({
            success: true,
            message: "Mahsulot o'chirildi"
        })

    } catch (error) {
        throw error
    }
}

const deleteImages = async(req, res) => {
    try {
        const {id} = req.params
        const {removeImages} = req.body

        const product = await Product.findById(id)
        if(!product){
            throw new ApiError(404, "Mahsulot topilmadi")
        }

        const isOwner = product.author.toString() === req.user._id.toString();
        const isAdmin = req.user.role === "ADMIN";
        if(!isAdmin && !isOwner){
            throw new ApiError(400, "Siz faqat o'zingiz yaratgan mahsulotni o'chira olasz")
        }
        const deleteImg = product.images.filter((img) => 
            removeImages.includes(img.filename)
        )
        // console.log(deleteImg);
        
        if (deleteImg.length === 0){
            throw new ApiError(404, "Rasmlar topilmadi")
        }
        // *
        product.images = product.images.filter(
            (img) => !removeImages.includes(img.filename)
        ); //
        
        await product.save()
        // console.log(product);
        
        await deleteFiles(deleteImg)

        res.status(200).json({
            success: true,
            message: "Rasmlar o'chirildi",
            data: news.images
        })
    } catch (error) {
        throw error
    }
}

const getAllProducts = async (req, res) => {
    try {   
        const allproducts = await Product.find().sort({ created: -1})

        res.status(200).json({
        success: true,
        message: " Mahsulotlar ro'yhati ro'yhati",
        data: allproducts
    })
    } catch (error) {
        res.status(500).json({ message: 'Mahsulotlarni olishda xatolik yuz berdi' });
    }
}




const getMyProducts = async (req, res) => {
    try {
        
        const filter = {author: req.user._id}
        
        if(req.query.status && ['PENDING', 'PUBLISHED', 'REJECTED'].includes(req.query.status)){
            filter.status = req.query.status
        }

        const tartiblash = req.query.sort === 'oldest' ? 1 : -1;

        const myProducts = await Promise.all([ 
            Product.find(filter)
            .sort({ createdAt: tartiblash})
            .populate([
                { path: 'author', select: 'name' },
                { path: 'category', select: 'name slug' },
                { path: 'tags', select: 'name slug' }
            ]),
            Product.countDocuments(filter)
        ])

        
        res.status(200).json({
            success: true,
            message: "Shaxsiy mahsulotlaringiz olindi",
            data: myProducts
        })  
    } catch (error) {
        throw error
    }
}

const getProductByslug = async (req, res) => {
    try {
        const  {slug} = req.params

        const product = await Product.findOne({slug})
        .populate('author', 'name')
        .populate('category', 'name slug')
        .populate('tags', 'name slug')

        if(!product){
            return res.status(404).json({
                success: false,
                message: "Mahsulot topilmadi"
            })
        }

        if (product.status !== 'PUBLISHED') {
            const isAdmin = req.user?.role === 'ADMIN';
            const isAuthor =
                req.user && product.author._id.toString() === req.user._id.toString();

            if (!isAdmin && !isAuthor) {
                return res.status(404).json({
                    success: false,
                    message: 'Mahsulot topilmadi'
                });
            }
        }

        res.status(200).json({
            success: true,
            data: product
        });
    }catch (error) {
        res.status(500).json({ message: 'Mahsulotni olishda xatolik yuz berdi' });
    }
}
// *
const getProductBySearch = async (req, res) => {
    try {
        const { matn, tag, sort, page, limit } = req.query;

        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
        const skip = (pageNum - 1) * limitNum;

        const filter = { status: "PUBLISHED" };

        if (matn && matn.trim()) {
            filter.$text = { $search: matn.trim() };
        }

        if (tag) {
            const tagDoc = await Tag.findOne({ slug: tag }).select('_id');
            if (!tagDoc) {
                return res.status(200).json({
                    success: true,
                    data: [],
                    meta: {
                        page: pageNum,
                        limit: limitNum,
                        total: 0,
                        totalPages: 0,
                    },
                });
            }
            filter.tags = tagDoc._id;
        }

        const sortOption = sort === 'oldest' ? { createdAt: 1 } : { createdAt: -1 };

        const [products, total] = await Promise.all([
            Product.find(filter)
                .populate('author', 'name')
                .populate('category', 'name slug')
                .populate('tags', 'name slug')
                .sort(sortOption)
                .skip(skip)
                .limit(limitNum)
                .lean(),
            Product.countDocuments(filter),
        ]);

        const totalPages = Math.ceil(total / limitNum);

        return res.status(200).json({
            success: true,
            data: products,
            meta: {
                page: pageNum,
                limit: limitNum,
                total,
                totalPages,
            },
        });
    } catch (error) {
        throw error;
    }
}

module.exports = {
    createProduct,
    updateProduct,
    deleteProduct,
    deleteImages,
    getAllProducts,
    getMyProducts,
    getProductByslug,
    getProductBySearch
}