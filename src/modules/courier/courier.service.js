const ApiError = require("../../utils/ApiError.utils");
const { getCoureir, findCourierById, findCourierByTgId, updateCourierBlockStatus, findCourierByPhoneOrPersonalId, createCourier, updateCourierById, deleteCourierById } = require("./courier.repo");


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

    const { couriers, totalCourier } = await getCoureir(
        filter,
        skip,
        limitNum
    );

    const totalPages = Math.ceil(totalCourier / limitNum) || 1;

    return {
        couriers,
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

    const courier = await findCourierByTgId(telegramId);
    if (!courier) {
        throw new ApiError(404, "Courier topilmadi");
    }

    if (courier.isBlocked) {
        throw new ApiError(400, "Courier allaqachon bloklangan");
    }

    return await updateCourierBlockStatus(telegramId, true);
};

const unblockCourierByTgId = async (telegramId) => {
    const courier = await findCourierByTgId(telegramId);
    if (!courier) {
        throw new ApiError(404, "Courier topilmadi");
    }
    if (!courier.isBlocked) {
        throw new ApiError(400, "Courier bloklanmagan");
    }
    return await updateCourierBlockStatus(telegramId, false);
}



const addCourierService = async (data) => {
    const { firstname, lastname, phoneNumber, personalId } = data;

    const existingCourier = await findCourierByPhoneOrPersonalId(phoneNumber, personalId);
    if (existingCourier) {
        if (existingCourier.phoneNumber === phoneNumber) {
            throw new ApiError(400, "Bu telefon no'mer bilan courier allaqachon ro'yhatdan o'tgan");
        }
        if (existingCourier.personalId === personalId) {
            throw new ApiError(400, "Bu PERSONALID bilan courier allaqachon ro'yhatdan o'tgan");
        }
    }

    return await createCourier({
        firstname,
        lastname,
        phoneNumber,
        personalId,
    });
};


const getOneCourierService = async (id) => {
    const courier = await findCourierById(id);
    if (!courier) {
        throw new ApiError(404, "Courier topilmadi");
    }
    return courier;
};


const editCourierService = async (id, data) => {
    const courier = await findCourierById(id);
    if (!courier) {
        throw new ApiError(404, "Courier topilmadi");
    }

    const { phoneNumber, personalId } = data;
    if (phoneNumber || personalId) {
        const duplicate = await findCourierByPhoneOrPersonalId(phoneNumber, personalId, id);
        if (duplicate) {
            if (phoneNumber && duplicate.phoneNumber === phoneNumber) {
                throw new ApiError(400, "Bu telefon raqamidan boshqa courier ro'yhatdan o'tgan");
            }
            if (personalId && duplicate.personalId === personalId) {
                throw new ApiError(400, "Bu personalId boshqa courier tamonidan ro'yhatdan o'tgan");
            }
        }
    }

    return await updateCourierById(id, data);
};

const deleteCourierService = async (id) => {
    const courier = await deleteCourierById(id);
    if (!courier) {
        throw new ApiError(404, "Courier topilmadi");
    }
    return courier;
};


module.exports = {
    getAllCourier,
    blockCourierByTgId,
    unblockCourierByTgId,
    addCourierService,
    getOneCourierService,
    editCourierService,
    deleteCourierService,
}
