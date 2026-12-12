const userModel = require("../../models/user.model");



const getUsers = async (filter, skip, limit) => {
    const [users, totalUsers] = await Promise.all([
        userModel
            .find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),
        userModel.countDocuments(filter),
    ]);

    return { users, totalUsers };
};

const findByTgId = async (telegramId) => {
    return await userModel.findOne({ telegramId })
}

const updateBlockStatus = async (telegramId, isBlocked) => {
    return await userModel.findOneAndUpdate(
        { telegramId },
        { isBlocked },
        { new: true }
    );
};


module.exports = {
    getUsers,
    findByTgId,
    updateBlockStatus   
}

