const asyncHandler = require("../../utils/asyncHandler.utils");
const { getAllCourier, blockCourierByTgId, unblockCourierByTgId, addCourierService, editCourierService, deleteCourierService, getOneCourierService } = require("./courier.service");

const addCrourier = asyncHandler(async (req, res) => {
    const courier = await addCourierService(req.body);

    res.status(201).json({
        success: true,
        message: "Courier muvaffaqiyatli qo'shildi",
        data: courier,
    });
})

const editCrourier = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const courier = await editCourierService(id, req.body);

    res.status(200).json({
        success: true,
        message: "Courier ma'lumotlari yangilandi",
        data: courier,
    });
})

const deleteCrourier = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const courier = await deleteCourierService(id);

    res.status(200).json({
        success: true,
        message: "Courier o'chirildi",
        data: { _id: courier._id },
    });
})


const getAllCrourier = asyncHandler(async (req, res) => {

    const courier = await getAllCourier(req.query)

    res.status(200).json({
        success: true,
        message: `Courierlar ro'yhati`,
        data: courier,
    });
})

const blockCrourier = asyncHandler(async (req, res) => {
    const { telegramId } = req.params;
    const courier = await blockCourierByTgId(telegramId, req.courier);

    res.status(200).json({
        success: true,
        message: "Courier bloklandi",
        data: {
            _id: courier._id,
            firstname: courier.firstname,
            lastname: courier.lastname,
            phoneNumber: courier.phoneNumber,
            telegramId: courier.telegramId,
            isBlocked: courier.isBlocked,
        },
    });
});

const unblockCrourier = asyncHandler(async (req, res) => {
    const { telegramId } = req.params;
    const courier = await unblockCourierByTgId(telegramId, req.courier);

    res.status(200).json({
        success: true,
        message: "Courier blokdan chiqarildi",
        data: {
            _id: courier._id,
            firstname: courier.firstname,
            lastname: courier.lastname,
            phoneNumber: courier.phoneNumber,
            telegramId: courier.telegramId,
            isBlocked: courier.isBlocked,
        },
    });
})

const getOneCrourier = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const courier = await getOneCourierService(id);

    res.status(200).json({
        success: true,
        message: "Courier ma'lumotlari",
        data: courier,
    });
})

module.exports = {
    getAllCrourier,
    blockCrourier,
    unblockCrourier,
    addCrourier,
    editCrourier,
    deleteCrourier,
    getOneCrourier,
}