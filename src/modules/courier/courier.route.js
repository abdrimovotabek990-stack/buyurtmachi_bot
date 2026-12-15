const express = require("express");

const { authenticate } = require("../../middlewares/auth");
const { addCrourier, getAllCrourier, getOneCrourier, editCrourier, deleteCrourier, blockCrourier, unblockCrourier } = require("./courier.controller");

const router = express.Router();

router.use(authenticate);

router.post("/add", addCrourier);
router.put("/edit/:id", editCrourier);
router.delete("/delete/:id", deleteCrourier);
router.get("/", getAllCrourier);
router.get("/getOne/:id",  getOneCrourier);
router.patch("/block/:telegramId", blockCrourier);
router.patch("/unblock/:telegramId", unblockCrourier);

module.exports = router;