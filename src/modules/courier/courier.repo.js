const courierModel = require("../../models/courier.model");


const getCoureir = async (filter, skip, limit) => {
    const [couriers, totalCourier] = await Promise.all([
        courierModel
            .find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),
        courierModel.countDocuments(filter),
    ]);

    return { couriers, totalCourier };
};

const findCourierByTgId = async (telegramId) => {
    return await courierModel.findOne({ telegramId })
}

const updateCourierBlockStatus = async (telegramId, isBlocked) => {
    return await courierModel.findOneAndUpdate(
        { telegramId },
        { isBlocked },
        { new: true }
    );
};

module.exports = {
    getCoureir,
    findCourierByTgId,
    updateCourierBlockStatus,
}