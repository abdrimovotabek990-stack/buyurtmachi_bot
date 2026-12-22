const { Router } = require("express");
const { getAllUsers, blockUser, unblockUser } = require("./user.controller");
const { authenticate } = require("../../middlewares/auth");

const router = Router();

router.use(authenticate);

router.get('/getAll', getAllUsers);
router.patch('/block/:telegramId', blockUser);
router.patch('/unblock/:telegramId', unblockUser);

module.exports = router;