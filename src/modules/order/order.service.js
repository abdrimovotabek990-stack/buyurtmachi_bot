const ApiError = require("../../utils/ApiError.utils");
const userModel = require("../../models/user.model");
const courierModel = require("../../models/courier.model");
const { findCartByUserId, clearCartByUserId } = require("../card/cart.repo");
const {
    createOrder,
    getOrders,
    findOrderByIdLean,
    updateOrderById,
} = require("./order.repo");

const getAllOrderService = async (query) => {
    const { page = 1, limit = 10, status, userId, courierId } = query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const filter = {};
    if (status) filter.status = status;
    if (userId) filter.user = userId;
    if (courierId) filter.courier = courierId;

    const { orders, totalOrder } = await getOrders(filter, skip, limitNum);
    const totalPages = Math.ceil(totalOrder / limitNum) || 1;

    return {
        orders,
        meta: {
            page: pageNum,
            limit: limitNum,
            totalOrder,
            totalPages,
        },
    };
};

const getOneOrderService = async (id) => {
    const order = await findOrderByIdLean(id);
    if (!order) {
        throw new ApiError(404, "Buyurtma topilmadi");
    }
    return order;
};

const addOrderService = async (data) => {
    const { userId, location } = data;

    const user = await userModel.findById(userId).lean();
    if (!user) {
        throw new ApiError(404, "Mijoz topilmadi");
    }
    if (user.isBlocked) {
        throw new ApiError(403, "Bloklangan mijoz buyurtma bera olmaydi");
    }

    const cart = await findCartByUserId(userId);
    if (!cart || !cart.items || cart.items.length === 0) {
        throw new ApiError(400, "Savat bo'sh, buyurtma berib bo'lmaydi");
    }

    const orderItems = cart.items.map((item) => {
        const price = item.product?.price || 0;
        return {
            product: item.product._id,
            name: item.product.name,
            price,
            quantity: item.quantity,
            subtotal: price * item.quantity,
        };
    });

    const totalAmount = orderItems.reduce((sum, item) => sum + item.subtotal, 0);
    const orderLocation = location || user.location;

    if (!orderLocation) {
        throw new ApiError(400, "Lokatsiya kiritilishi shart");
    }

    const created = await createOrder({
        user: userId,
        items: orderItems,
        totalAmount,
        location: orderLocation,
        status: "Yangi",
        courier: null,
        orderedAt: new Date(),
    });

    await clearCartByUserId(userId);

    return await findOrderByIdLean(created._id);
};

const editOrderStatusService = async (id, data) => {
    const { status } = data;

    const order = await findOrderByIdLean(id);
    if (!order) {
        throw new ApiError(404, "Buyurtma topilmadi");
    }

    if (status === "Bekor qilindi" && !["Yangi", "Tasdiqlandi"].includes(order.status)) {
        throw new ApiError(400, "Bu holatdagi buyurtmani bekor qilib bo'lmaydi");
    }

    await updateOrderById(id, { status });
    return await findOrderByIdLean(id);
};

const assignCourierToOrderService = async (id, data) => {
    const { courierId } = data;

    const order = await findOrderByIdLean(id);
    if (!order) {
        throw new ApiError(404, "Buyurtma topilmadi");
    }

    if (order.status !== "Tasdiqlandi") {
        throw new ApiError(400, "Dastavkachi faqat 'Tasdiqlandi' holatidagi buyurtmaga biriktiriladi");
    }

    const courier = await courierModel.findById(courierId).lean();
    if (!courier) {
        throw new ApiError(404, "Dastavkachi topilmadi");
    }

    if (!courier.telegramId) {
        throw new ApiError(400, "Dastavkachi hali Telegram botga ulanmagan");
    }

    await updateOrderById(id, {
        courier: courierId,
        status: "Dastavkachiga biriktirildi",
    });

    return await findOrderByIdLean(id);
};

module.exports = {
    getAllOrderService,
    getOneOrderService,
    addOrderService,
    editOrderStatusService,
    assignCourierToOrderService,
};