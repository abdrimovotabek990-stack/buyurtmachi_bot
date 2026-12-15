const asyncHandler = require("../../utils/asyncHandler.utils");
const {
    getCartService,
    addToCartService,
    editCartItemService,
    deleteCartItemService,
    clearCartService,
} = require("./cart.service");

const getCart = asyncHandler(async (req, res) => {
    const { userId } = req.params;
    const cart = await getCartService(userId);

    res.status(200).json({
        success: true,
        message: "Savat ma'lumotlari",
        data: cart,
    });
});

const addToCart = asyncHandler(async (req, res) => {
    const cart = await addToCartService(req.body);

    res.status(201).json({
        success: true,
        message: "Mahsulot savatga muvaffaqiyatli qo'shildi",
        data: cart,
    });
});

const editCartItem = asyncHandler(async (req, res) => {
    const { userId, itemId } = req.params;
    const cart = await editCartItemService(userId, itemId, req.body);

    res.status(200).json({
        success: true,
        message: "Savatdagi mahsulot ma'lumotlari yangilandi",
        data: cart,
    });
});

const deleteCartItem = asyncHandler(async (req, res) => {
    const { userId, itemId } = req.params;
    const cart = await deleteCartItemService(userId, itemId);

    res.status(200).json({
        success: true,
        message: "Mahsulot savatdan o'chirildi",
        data: { _id: itemId, cart },
    });
});

const clearCart = asyncHandler(async (req, res) => {
    const { userId } = req.params;
    const cart = await clearCartService(userId);

    res.status(200).json({
        success: true,
        message: "Savat tozalandi",
        data: cart,
    });
});

module.exports = {
    getCart,
    addToCart,
    editCartItem,
    deleteCartItem,
    clearCart,
};