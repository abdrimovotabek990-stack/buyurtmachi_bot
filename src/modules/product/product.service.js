const fs = require("fs").promises;
const path = require("path");
const slugify = require("slugify");
const ApiError = require("../../utils/ApiError.utils.js");
const productRepo = require("./product.repo.js")
const categoryRepo = require("../../modules/category/category.repo.js")
// ***
const UPLOAD_PRODUCTS_DIR = path.resolve(
    process.env.UPLOAD_DIR || "uploads",
    "products"
);

const formatUploadedFiles = (files = []) => {
    return files.map((file) => ({
        url: `/uploads/products/${file.filename}`,
        filename: file.filename,
        mimetype: file.mimetype,
        size: file.size,
    }));
};

const deleteFiles = async (files = []) => {
    if (!Array.isArray(files) || files.length === 0) return;

    await Promise.all(
        files.map(async (file) => {
            try {
                let filePath;

                if (typeof file === "string") {
                    filePath = path.join(UPLOAD_PRODUCTS_DIR, file);
                } else if (file?.path) {
                    filePath = file.path;
                } else if (file?.filename) {
                    filePath = path.join(UPLOAD_PRODUCTS_DIR, file.filename);
                }

                if (filePath) {
                    await fs.unlink(filePath);
                }
            } catch (error) {
                if (error.code !== "ENOENT") {
                    console.error("Faylni o'chirishda xatolik:", error.message);
                }
            }
        })
    );
};

const generateUniqueSlug = async (title, excludeId = null) => {
    let slug = slugify(title, { lower: true, strict: true });
    const slugExists = await productRepo.findBySlug(slug, excludeId);

    if (slugExists) {
        const randomNum = Math.random().toString(36).substring(2, 6);
        slug = `${slug}-${randomNum}`;
    }

    return slug;
};


const createProductService = async ({ title, description, price, categoryId, quantity = 0, isActive = true }, files = []) => {
    try {
        const category = await categoryRepo.findById(categoryId)
        if (!category) {
            throw new ApiError(404, "Category topilmadi")
        }
        const trimmedTitle = title.trim();
        const slug = await generateUniqueSlug(trimmedTitle);
        const images = formatUploadedFiles(files);

        return await productRepo.create({
            title: trimmedTitle,
            slug,
            description: description?.trim(),
            price: Number(price),
            category: categoryId,
            quantity: Number(quantity) || 0,
            isActive: isActive === true || isActive === "true",
            images,
        });
    } catch (error) {
        await deleteFiles(files);
        throw error;
    }
}

const updateProductService = async (id, data, files = []) => {
    try {
        const product = await productRepo.findById(id);
        if (!product) {
            throw new ApiError(404, "Product topilmadi");
        }

        const updateData = {};

        if (data.title !== undefined) {
            const trimmedTitle = data.title.trim();
            updateData.title = trimmedTitle;

            if (trimmedTitle !== product.title) {
                updateData.slug = await generateUniqueSlug(trimmedTitle, id);
            }
        }

        if (data.categoryId !== undefined) {
            const category = await categoryRepo.findById(data.categoryId);
            if (!category) {
                throw new ApiError(404, "Kategoriya topilmadi");
            }
            updateData.category = data.categoryId;
        }

        if (data.description !== undefined) updateData.description = data.description.trim();
        if (data.price !== undefined) updateData.price = Number(data.price);
        if (data.quantity !== undefined) updateData.quantity = Number(data.quantity);
        if (data.isActive !== undefined) updateData.isActive = data.isActive === true || data.isActive === "true";

        if (files.length > 0) {
            const currentImages = Array.isArray(product.images) ? product.images : [];
            const newImages = formatUploadedFiles(files);
            if (data.replaceImages === "true" || data.replaceImages === true) {
                updateData.images = newImages;
            } else {
                const combined = [...currentImages, ...newImages];
                if (combined.length > 5) {
                    throw new ApiError(400, "Mahsulotda ko'pi bilan 5 ta rasm bo'lishi mumkin");
                }
                updateData.images = combined;
            }
        }

        const updatedProduct = await productRepo.updateById(id, updateData);

        if (files.length > 0 && (data.replaceImages === "true" || data.replaceImages === true) && product.images?.length > 0) {
            await deleteFiles(product.images);
        }

        return updatedProduct;
    } catch (error) {
        await deleteFiles(files);
        throw error;
    }
};

const deleteProductservice = async (id) => {
    try {
        const product = await productRepo.findById(id);
        if (!product) {
            throw new ApiError(404, "product topilmadi");
        }
        const deletedProduct = await productRepo.deleteById(id);

        if (product.images && product.images.length > 0) {
            await deleteFiles(product.images);
        }

        return deletedProduct;
    } catch (error) {
        throw error;
    }
}
const deleteImgProductservice = async (id, removeImages = []) => {
    // try {
    //     const product = await productRepo.findById(id);
    //     if (!product) {
    //         throw new ApiError(404, "Product topilmadi");
    //     }

    //     const removeImages = Array.isArray(removeImages)
    //         ? removeImages
    //         : [removeImages].filter(Boolean);

    //     if (removeImages.length === 0) {
    //         throw new ApiError(400, "O'chiriladigan rasmlar yuborilmadi");
    //     }

    //     const currentImages = Array.isArray(product.images) ? product.images : [];

    //     const deleteImg = currentImages.filter((img) =>
    //         removeImages.includes(img.filename)
    //     );

    //     if (deleteImg.length === 0) {
    //         throw new ApiError(404, "Rasmlar topilmadi");
    //     }

    //     const remainingImages = currentImages.filter(
    //         (img) => !removeImages.includes(img.filename)
    //     );

    //     const updatedProduct = await productRepo.updateById(id, { images: remainingImages });

    //     await deleteFiles(deleteImg);

    //     return updatedProduct;
    // } catch (error) {
    //     throw error;
    // }
    try {
        const product = await productRepo.findById(id);
        if (!product) {
            throw new ApiError(404, "Product topilmadi");
        }

        const targetImages = Array.isArray(removeImages)
            ? removeImages
            : [removeImages].filter(Boolean);

        if (targetImages.length === 0) {
            throw new ApiError(400, "O'chiriladigan rasmlar yuborilmadi");
        }

        const currentImages = Array.isArray(product.images) ? product.images : [];

        const deleteImg = currentImages.filter((img) =>
            targetImages.includes(img.filename)
        );

        if (deleteImg.length === 0) {
            throw new ApiError(404, "Rasmlar topilmadi");
        }

        const remainingImages = currentImages.filter(
            (img) => !targetImages.includes(img.filename)
        );

        const updatedProduct = await productRepo.updateById(id, { images: remainingImages });

        await deleteFiles(deleteImg);

        return updatedProduct;
    } catch (error) {
        throw error;
    }
};

const getAllProductsService = async () => {
    return productRepo.findAll();
};


const getOneProductsService = async (id) => {
    const product = await productRepo.findById(id);
    if (!product) {
        throw new ApiError(404, "Product topilmadi");
    }

    return product;
};


const getProductBySlug = async (slug) => {
    const product = await productRepo.findBySlug(slug);
    if (!product) {
        throw new ApiError(404, "Product topilmadi");
    }
    return product;
};

const getProductBySearch = async (searchTerm) => {
    const regex = new RegExp(searchTerm, "i");
    return productRepo.findBySearch(regex);
};

module.exports = {
    createProductService,
    updateProductService,
    deleteProductservice,
    deleteImgProductservice,
    getAllProductsService,
    getOneProductsService,
    getProductBySlug,
    getProductBySearch
};

