const userModel = require("../../models/user.model");
const asyncHandler = require("../../utils/asyncHandler.utils");
const { getAllUser, blockUserByTgId, unblockUserId } = require("./user.service");

const getAllUsers = asyncHandler(async (req, res) => {

    const users = await getAllUser(req.query);

    res.status(200).json({
        success: true,
        data: users,
    });
});

// const {
//     page = 1,
//     limit = 10,
//     search,
//     isBlocked
// } = req.query //service // res

// const pageNum = Math.max(1, parseInt(page, 10) || 1);
// const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
// const skip = (pageNum - 1) * limitNum;

// const filter = {}

// if (isBlocked !== undefined) {
//     filter.isBlocked = isBlocked === 'true';
// }

// if (search) {
//     filter.$or = [
//         // { name: { $regex: search, $options: 'i' } },
//         // { email: { $regex: search, $options: 'i' } }
//     ]
// }

// const [users, userTolal] = await Promise.all([
//     userModel.find(filter).select('-password').sort({ createdAt: -1 }).skip(skip).limit(limitNum).lean(),// repo/find
//     userModel.countDocuments(filter)
// ])

// const totalPages = Math.ceil(userTolal / limitNum) || 1;

// res.status(200).json({ //service // res
//     success: true,
//     data: users,
//     meta: {
//         page: pageNum,
//         limit: limitNum,
//         totalUsers: userTolal,
//         totalPages
// }
// })
// })


const blockUser = asyncHandler(async (req, res) => {
    const { telegramId } = req.params;
    const user = await blockUserByTgId(telegramId, req.user);

    res.status(200).json({
        success: true,
        message: "Foydalanuvchi bloklandi",
        data: {
            _id: user._id,
            firstname: user.firstname,
            lastname: user.lastname,
            phoneNumber: user.phoneNumber,
            telegramId: user.telegramId,
            isBlocked: user.isBlocked,
        },
    });
}); 


//     const { telegramId } = req.params;

//     if (!telegramId) {
//         throw new ApiError(400, "Telegram ID kiritilmagan");
//     }

//     if (req.user._id.toString() === id) {
//         throw new ApiError(400, "Admin o'zini o'zi bloklay olmaydi");
//     }

//     const user = await userModel.findById(id);
//     if (!user) {
//         throw new ApiError(404, 'Foydalanuvchi topilmadi');
//     }

//     if (user.role === 'ADMIN') {
//         throw new ApiError(403, 'Admin akkountini bloklash mumkin emas');
//     }

//     if (user.isBlocked) {
//         throw new ApiError(400, 'Foydalanuvchi allaqachon bloklangan');
//     }


//     user.isBlocked = true;

//     await user.save();

//     res.status(200).json({
//         success: true,
//         message: 'Foydalanuvchi bloklandi',
//         data: {
//             _id: user._id,
//             firstname: user.firstname,
//             telegramId: user.telegramId,
//             isBlocked: user.isBlocked,
//         }
//     });
// })

const unblockUser = asyncHandler(async (req, res) => {
    const { telegramId } = req.params;
    const user = await unblockUserId(telegramId);

    res.status(200).json({
        success: true,
        message: "Foydalanuvchi blokdan chiqarildi",
        data: {
            _id: user._id,
            firstname: user.firstname,
            lastname: user.lastname,
            phoneNumber: user.phoneNumber,
            telegramId: user.telegramId,
            isBlocked: user.isBlocked,
        },
    });
}); 

//     const { telegramId } = req.params;

//     if (!telegramId) {
//         throw new ApiError(400, "Telegram ID kiritilmagan");
//     }

//     const user = await userModel.findById(id);
//     if (!user) {
//         throw new ApiError(404, 'Foydalanuvchi topilmadi');
//     }

//     if (!user.isBlocked) {
//         throw new ApiError(400, 'Foydalanuvchi bloklanmagan');
//     }

//     user.isBlocked = false;
//     await user.save();

//     res.status(200).json({
//         success: true,
//         message: 'Foydalanuvchi blokdan chiqarildi',
//         data: {
//             _id: user._id,
//             firstname: user.firstname,
//             telegramId: user.telegramId,
//             isBlocked: user.isBlocked,
//         }
//     });
// })

module.exports = {
    blockUser,
    unblockUser,
    getAllUsers
}   