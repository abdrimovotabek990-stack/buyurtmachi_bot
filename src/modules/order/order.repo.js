const orderModel = require("../../models/order.model");

const createOrder = async (data) => {
    return await orderModel.create(data);
};

const getOrders = async (filter, skip, limit) => {
    const [orders, totalOrder] = await Promise.all([
        orderModel
            .find(filter)
            .populate("user", "firstname lastname phoneNumber telegramId")
            .populate("courier", "firstname lastname phoneNumber telegramId")
            .populate("items.product", "title price images")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),
        orderModel.countDocuments(filter),
    ]);

    return { orders, totalOrder };
};

const findOrderById = async (id) => {
    return await orderModel
        .findById(id)
        .populate("user", "firstname lastname phoneNumber telegramId location")
        .populate("courier", "firstname lastname phoneNumber telegramId")
        .populate("items.product", "title price images");
};

const findOrderByIdLean = async (id) => {
    return await orderModel
        .findById(id)
        .populate("user", "firstname lastname phoneNumber telegramId location")
        .populate("courier", "firstname lastname phoneNumber telegramId")
        .populate("items.product", "title price images")
        .lean();
};

const updateOrderById = async (id, updateData) => {
    return await orderModel.findByIdAndUpdate(id, updateData, {
        new: true,
        runValidators: true,
    });
};

module.exports = {
    createOrder,
    getOrders,
    findOrderById,
    findOrderByIdLean,
    updateOrderById,
};