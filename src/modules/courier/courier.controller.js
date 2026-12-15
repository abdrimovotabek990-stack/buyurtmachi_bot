const asyncHandler = require("../../utils/asyncHandler.utils");
const { getAllCourier, blockCourierByTgId, unblockCourierByTgId } = require("./courier.service");

const addCrourier = asyncHandler(async (req, res) => {

})

const editCrourier = asyncHandler(async (req, res) => {

})

const deleteCrourier = asyncHandler(async (req, res) => {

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
})

const getOneCrourier = asyncHandler(async (req, res) => {

})

module.exports = {
    getAllCrourier,
    blockCrourier,
    unblockCrourier,
}