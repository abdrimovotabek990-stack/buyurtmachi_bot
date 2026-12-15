const cartModel = require("../../models/cart.model");

const findCartByUserId = async (userId) => {
    return await cartModel.findOne({ user: userId }).populate("items.product");
};

const createCart = async (data) => {
    return await cartModel.create(data);
};

const saveCartDoc = async (cart) => {
    return await cart.save();
};

const clearCartByUserId = async (userId) => {
    return await cartModel.findOneAndUpdate(
        { user: userId },
        { $set: { items: [] } },
        { new: true }
    );
};

module.exports = {
    findCartByUserId,
    createCart,
    saveCartDoc,
    clearCartByUserId,
};