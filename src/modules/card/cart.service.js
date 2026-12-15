const ApiError = require("../../utils/ApiError.utils.js");
const productModel = require("../../models/product.model.js");
const userModel = require("../../models/user.model.js");
const {
    findCartByUserId,
    createCart,
    saveCartDoc,
    clearCartByUserId,
} = require("./cart.repo");

const calculateTotalAmount = (cart) => {
    if (!cart || !Array.isArray(cart.items)) return 0;
    return cart.items.reduce((sum, item) => {
        const price = item.product?.price || 0;
        return sum + price * item.quantity;
    }, 0);
};

const getCartService = async (userId) => {
    const user = await userModel.findById(userId).lean();
    if (!user) {
        throw new ApiError(404, "Mijoz topilmadi");
    }

    let cart = await findCartByUserId(userId);
    if (!cart) {
        await createCart({ user: userId, items: [] });
        cart = await findCartByUserId(userId);
    }

    return {
        cart,
        totalAmount: calculateTotalAmount(cart),
    };
};

const addToCartService = async (data) => {
    const { userId, productId, quantity = 1 } = data;

    const user = await userModel.findById(userId).lean();
    if (!user) {
        throw new ApiError(404, "Mijoz topilmadi");
    }
    if (user.isBlocked) {
        throw new ApiError(403, "Mijoz bloklangan");
    }

    const product = await productModel.findById(productId).lean();
    if (!product) {
        throw new ApiError(404, "Mahsulot topilmadi");
    }
    if (product.isActive === false || product.inStock === false) {
        throw new ApiError(400, "Mahsulot hozirda mavjud emas");
    }

    let cart = await findCartByUserId(userId);
    if (!cart) {
        await createCart({
            user: userId,
            items: [{ product: productId, quantity }],
        });
    } else {
        const idx = cart.items.findIndex(
            (item) =>
                item.product?._id?.toString() === productId ||
                item.product?.toString() === productId
        );
        if (idx > -1) {
            cart.items[idx].quantity += quantity;
        } else {
            cart.items.push({ product: productId, quantity });
        }
        await saveCartDoc(cart);
    }

    const updatedCart = await findCartByUserId(userId);
    return {
        cart: updatedCart,
        totalAmount: calculateTotalAmount(updatedCart),
    };
};

const editCartItemService = async (userId, itemId, data) => {
    const cart = await findCartByUserId(userId);
    if (!cart) {
        throw new ApiError(404, "Savat topilmadi");
    }

    const item = cart.items.id(itemId);
    if (!item) {
        throw new ApiError(404, "Savatda bunday mahsulot topilmadi");
    }

    item.quantity = data.quantity;
    await saveCartDoc(cart);

    const updatedCart = await findCartByUserId(userId);
    return {
        cart: updatedCart,
        totalAmount: calculateTotalAmount(updatedCart),
    };
};

const deleteCartItemService = async (userId, itemId) => {
    const cart = await findCartByUserId(userId);
    if (!cart) {
        throw new ApiError(404, "Savat topilmadi");
    }

    const item = cart.items.id(itemId);
    if (!item) {
        throw new ApiError(404, "Savatda bunday mahsulot topilmadi");
    }

    item.deleteOne();
    await saveCartDoc(cart);

    const updatedCart = await findCartByUserId(userId);
    return {
        cart: updatedCart,
        totalAmount: calculateTotalAmount(updatedCart),
    };
};

const clearCartService = async (userId) => {
    const cart = await clearCartByUserId(userId);
    if (!cart) {
        throw new ApiError(404, "Savat topilmadi");
    }
    return { cart, totalAmount: 0 };
};

module.exports = {
    getCartService,
    addToCartService,
    editCartItemService,
    deleteCartItemService,
    clearCartService,
};