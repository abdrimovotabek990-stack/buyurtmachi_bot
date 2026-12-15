const asyncHandler = require("../../utils/asyncHandler.utils");
const {
    getAllOrderService,
    getOneOrderService,
    addOrderService,
    editOrderStatusService,
    assignCourierToOrderService,
} = require("./order.service");

const getAllOrder = asyncHandler(async (req, res) => {
    const order = await getAllOrderService(req.query);

    res.status(200).json({
        success: true,
        message: "Buyurtmalar ro'yhati",
        data: order,
    });
});

const getOneOrder = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const order = await getOneOrderService(id);

    res.status(200).json({
        success: true,
        message: "Buyurtma ma'lumotlari",
        data: order,
    });
});

const addOrder = asyncHandler(async (req, res) => {
    const order = await addOrderService(req.body);

    res.status(201).json({
        success: true,
        message: "Buyurtma muvaffaqiyatli yaratildi",
        data: order,
    });
});

const editOrderStatus = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const order = await editOrderStatusService(id, req.body);

    res.status(200).json({
        success: true,
        message: "Buyurtma holati yangilandi",
        data: order,
    });
});

const assignCourierToOrder = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const order = await assignCourierToOrderService(id, req.body);

    res.status(200).json({
        success: true,
        message: "Dastavkachi buyurtmaga biriktirildi",
        data: order,
    });
});

module.exports = {
    getAllOrder,
    getOneOrder,
    addOrder,
    editOrderStatus,
    assignCourierToOrder,
};