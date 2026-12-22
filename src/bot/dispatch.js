const orderModel = require("../models/order.model");
const courierModel = require("../models/courier.model");
const adminModel = require("../models/admin.model");
const { getChannelId } = require("./state");
const {
    buildOrderSummaryText,
    sendAdminChannelOrderLog,
    sendCourierOrderNotification,
    sendUserOrderStatusNotification,
} = require("./notify");



const statuslar = {
    NEW: "Yangi",
    CONFIRMED: "Tasdiqlandi",
    ASSIGNED: "Dastavkachiga biriktirildi",
    ON_WAY: "Yo'lda",
    DELIVERED: "Yetkazildi",
    CANCELLED: "Bekor qilindi",
};

const ACTIVE_COURIER_STATUSES = [statuslar.ASSIGNED, statuslar.ON_WAY];
const REMINDER_MS = 30 * 60 * 1000;

const loadOrder = (id) =>
    orderModel
        .findById(id)
        .populate("user", "firstname lastname phoneNumber telegramId location")
        .populate("courier", "firstname lastname phoneNumber telegramId")
        .lean();

const announce = async (bot, orderId) => {
    const order = await loadOrder(orderId);
    if (!order) return;

    const claimed = await orderModel.findOneAndUpdate(
        { _id: orderId, lastNotifiedStatus: { $ne: order.status } },
        { $set: { lastNotifiedStatus: order.status } },
        { timestamps: false }
    );
    if (!claimed) return;

    const shortId = String(order._id).slice(-6);

    switch (order.status) {
        case statuslar.CONFIRMED:
            if (!order.paidAt) {
                await sendUserOrderStatusNotification(
                    bot,
                    order,
                    `✅ <b>Buyurtmangiz (#${shortId}) tasdiqlandi.</b>`
                );
            }
            break;
        case statuslar.ASSIGNED:
            await sendCourierOrderNotification(bot, order);
            await sendUserOrderStatusNotification(bot, order);
            break;
        case statuslar.ON_WAY:
            await sendUserOrderStatusNotification(bot, order);
            break;
        case statuslar.DELIVERED:
            await sendUserOrderStatusNotification(bot, order);
            await sendAdminChannelOrderLog(bot, order, "DELIVERED");
            break;
        case statuslar.CANCELLED:
            await sendUserOrderStatusNotification(bot, order);
            break;
        default:
            break;
    }
};

const getAdminTelegramIds = async () => {
    const admins = await adminModel
        .find({ telegramId: { $exists: true, $ne: null } })
        .select("telegramId")
        .lean();

    const ids = new Set(admins.map((a) => String(a.telegramId)));
    [process.env.ADMIN_ID, process.env.ADMIN_TELEGRAM_ID]
        .filter(Boolean)
        .forEach((id) => ids.add(String(id).trim()));

    return [...ids];
};

const sendReceipt = async (bot, chatId, receipt, caption) => {
    if (!receipt?.fileId) return;
    const opts = { caption, parse_mode: "HTML" };
    if (receipt.fileType === "document") {
        await bot.sendDocument(chatId, receipt.fileId, opts).catch(() => {});
    } else {
        await bot.sendPhoto(chatId, receipt.fileId, opts).catch(() => {});
    }
};

const notifyNewPaidOrder = async (bot, orderId) => {
    const order = await loadOrder(orderId);
    if (!order) return;

    const shortId = String(order._id).slice(-6);
    const text = buildOrderSummaryText(order, "🆕 <b>YANGI BUYURTMA (CHEK YUBORILDI)</b>");
    const caption = `🧾 Buyurtma #${shortId} uchun to'lov cheki`;

    const adminIds = await getAdminTelegramIds();
    for (const id of adminIds) {
        await bot
            .sendMessage(id, text, { parse_mode: "HTML", disable_web_page_preview: true })
            .catch(() => {});
        await sendReceipt(bot, id, order.paymentReceipt, caption);
    }

    const channelId = await getChannelId();
    if (channelId) {
        await sendAdminChannelOrderLog(bot, order, "NEW_ORDER");
        await sendReceipt(bot, channelId, order.paymentReceipt, caption);
    }
};

const notifyAdminsText = async (bot, text) => {
    const adminIds = await getAdminTelegramIds();
    for (const id of adminIds) {
        await bot.sendMessage(id, text, { parse_mode: "HTML" }).catch(() => {});
    }
};

const pickCourier = async () => {
    const couriers = await courierModel
        .find({
            telegramId: { $exists: true, $ne: null },
            isConnected: true,
            isBlocked: { $ne: true },
        })
        .lean();

    if (couriers.length === 0) return null;

    const counts = await orderModel.aggregate([
        {
            $match: {
                courier: { $in: couriers.map((c) => c._id) },
                status: { $in: ACTIVE_COURIER_STATUSES },
            },
        },
        { $group: { _id: "$courier", n: { $sum: 1 } } },
    ]);

    const countMap = new Map(counts.map((c) => [String(c._id), c.n]));
    couriers.sort((a, b) => (countMap.get(String(a._id)) || 0) - (countMap.get(String(b._id)) || 0));
    return couriers[0];
};

const autoAssign = async (bot, orderId) => {
    const current = await orderModel.findById(orderId).select("status courier").lean();
    if (!current) return false;
    if (current.courier) return true;
    if (current.status !== statuslar.CONFIRMED) return false;

    const courier = await pickCourier();
    if (!courier) return false;

    const updated = await orderModel.findOneAndUpdate(
        { _id: orderId, status: statuslar.CONFIRMED, courier: null },
        { $set: { courier: courier._id, status: statuslar.ASSIGNED } },
        { returnDocument: "after" }
    );
    if (!updated) {
        // Boshqa jarayon (masalan, runTick) shu zahoti biriktirgan bo'lishi mumkin
        const fresh = await orderModel.findById(orderId).select("courier").lean();
        return Boolean(fresh?.courier);
    }

    await announce(bot, orderId);
    return true;
};

let tickRunning = false;

const runTick = async (bot) => {
    if (tickRunning) return;
    tickRunning = true;
    try {
        const assignGraceBefore = new Date(Date.now() - 5000);
        const pending = await orderModel
            .find({
                status: statuslar.CONFIRMED,
                courier: null,
                paidAt: { $ne: null, $lt: assignGraceBefore },
            })
            .select("_id")
            .sort({ createdAt: 1 })
            .limit(20)
            .lean();
        for (const o of pending) {
            const ok = await autoAssign(bot, o._id);
            if (!ok) break; 
        }

        const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const changed = await orderModel
            .find({
                updatedAt: { $gte: since },
                $expr: { $ne: ["$status", "$lastNotifiedStatus"] },
            })
            .select("_id")
            .limit(50)
            .lean();
        for (const o of changed) {
            await announce(bot, o._id);
        }

        const staleBefore = new Date(Date.now() - REMINDER_MS);
        const stale = await orderModel
            .find({
                status: { $in: ACTIVE_COURIER_STATUSES },
                courier: { $ne: null },
                updatedAt: { $lt: staleBefore },
                $or: [{ lastReminderAt: null }, { lastReminderAt: { $lt: staleBefore } }],
            })
            .select("_id")
            .limit(30)
            .lean();
        for (const o of stale) {
            const order = await loadOrder(o._id);
            if (order) await sendCourierOrderNotification(bot, order, true);
            await orderModel.updateOne(
                { _id: o._id },
                { $set: { lastReminderAt: new Date() } },
                { timestamps: false }
            );
        }
    } catch (err) {
        console.error("Davriy tekshiruvda xatolik:", err.message);
    } finally {
        tickRunning = false;
    }
};

module.exports = {
    statuslar,
    ST: statuslar,
    loadOrder,
    announce,
    notifyNewPaidOrder,
    notifyAdminsText,
    autoAssign,
    runTick,
};