const courierModel = require("../../models/courier.model");


const createCourier = async (data) => {
    return await courierModel.create(data);
};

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

const findCourierById = async (id) => {
    return await courierModel.findById(id).lean();
};

const updateCourierBlockStatus = async (telegramId, isBlocked) => {
    return await courierModel.findOneAndUpdate(
        { telegramId },
        { isBlocked },
        { new: true }
    );
};

const findCourierByPhoneOrPersonalId = async (phoneNumber, personalId, excludeId = null) => {
    const orConditions = [];
    if (phoneNumber) orConditions.push({ phoneNumber });
    if (personalId) orConditions.push({ personalId });

    if (orConditions.length === 0) return null;

    const filter = { $or: orConditions };
    if (excludeId) {
        filter._id = { $ne: excludeId };
    }

    return await courierModel.findOne(filter).lean();
};

const updateCourierById = async (id, updateData) => {
    return await courierModel.findByIdAndUpdate(
        id,
        updateData,
        { new: true, runValidators: true }
    );
};

const deleteCourierById = async (id) => {
    return await courierModel.findByIdAndDelete(id);
};

module.exports = {
    createCourier,
    getCoureir,
    findCourierByTgId,
    findCourierById,
    updateCourierBlockStatus,
    updateCourierById,
    deleteCourierById,
    findCourierByPhoneOrPersonalId,
}