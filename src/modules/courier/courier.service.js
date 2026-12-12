const { getCoureir } = require("./courier.repo");


const getAllCourier = async (query) => {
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

    const { courier, totalCourier } = await getCoureir(
        filter,
        skip,
        limitNum
    );

    const totalPages = Math.ceil(totalCourier / limitNum) || 1;

    return {
        courier,
        meta: {
            page: pageNum,
            limit: limitNum,
            totalCourier,
            totalPages,
        },
    };
};

const blockCourierByTgId = async (telegramId, Admin) => {
    if (Admin?.telegramId && Admin.telegramId === telegramId) {
        throw new ApiError(400, "Admin o'zini o'zi bloklay olmaydi");
    }

    const courier = await findByTgId(telegramId);
    if (!courier) {
        throw new ApiError(404, "Courier topilmadi");
    }

    if (courier.isBlocked) {
        throw new ApiError(400, "Courier allaqachon bloklangan");
    }

    return await updateBlockStatus(telegramId, true);
};



const unblockCourierByTgId = async (telegramId) => {
    const courier = await findByTgId(telegramId);
    if(!courier){
        throw new ApiError(404, "Courier topilmadi");
    }
    if (!courier.isBlocked) {
        throw new ApiError(400, "Courier bloklanmagan");
    }
    return await updateBlockStatus(telegramId, false);
}

module.exports = {
    getAllCourier,
    blockCourierByTgId,
    unblockCourierByTgId
}