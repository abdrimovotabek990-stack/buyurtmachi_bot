const { Router } = require("express");
const { getAllUsers, blockUser, unblockUser } = require("./user.controller");

const router = Router();

router.get('/getAll', getAllUsers);
router.patch('/block/:id', blockUser)
router.patch('/unblock/:id', unblockUser)

module.exports = router;