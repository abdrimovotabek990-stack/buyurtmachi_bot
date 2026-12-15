const express = require("express");
const { getAllOrder, getOneOrder, editOrderStatus, addOrder, assignCourierToOrder } = require("./order.controller");
const { authenticate } = require("../../middlewares/auth");


const router = express.Router();

router.use(authenticate);

router.post("/add", addOrder);
router.put("/edit-status/:id", editOrderStatus);
router.put("/assign-courier/:id", assignCourierToOrder);
router.get("/getOne/:id", getOneOrder);
router.get("/getAllOrder", getAllOrder);

module.exports = router;