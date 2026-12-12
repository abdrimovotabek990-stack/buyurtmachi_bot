
const ApiError = require('../../utils/ApiError.utils.js');
const { findByTgId, updateBlockStatus, getUsers } = require('./user.repo.js');

const getAllUser = async (query) => {
    const { page = 1, limit = 10, search, isBlocked } = query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const filter = {};

    if (isBlocked !== undefined) {
        filter.isBlocked = isBlocked === "true";
    }

    if (search) {
        filter.$or = [
            { firstname: { $regex: search, $options: "i" } },
            { lastname: { $regex: search, $options: "i" } },
            { phoneNumber: { $regex: search, $options: "i" } },
            { telegramId: { $regex: search, $options: "i" } },
        ];
    }

    const { users, totalUsers } = await getUsers(
        filter,
        skip,
        limitNum
    );

    const totalPages = Math.ceil(totalUsers / limitNum) || 1;

    return {
        users,
        meta: {
            page: pageNum,
            limit: limitNum,
            totalUsers,
            totalPages,
        },
    };
};



const blockUserByTgId = async (telegramId, Admin) => {
    if (Admin?.telegramId && Admin.telegramId === telegramId) {
        throw new ApiError(400, "Admin o'zini o'zi bloklay olmaydi");
    }

    const user = await findByTgId(telegramId);
    if (!user) {
        throw new ApiError(404, "Foydalanuvchi topilmadi");
    }

    if (user.isBlocked) {
        throw new ApiError(400, "Foydalanuvchi allaqachon bloklangan");
    }

    return await updateBlockStatus(telegramId, true);
};



const unblockUserByTgId = async (telegramId) => {
    const user = await findByTgId(telegramId);
    if(!user){
        throw new ApiError(404, "Foydalanuvchi topilmadi");
    }
    if (!user.isBlocked) {
        throw new ApiError(400, "Foydalanuvchi bloklanmagan");
    }
    return await updateBlockStatus(telegramId, false);
}


module.exports = {
    getAllUser,
    blockUserByTgId,
    unblockUserByTgId,
}