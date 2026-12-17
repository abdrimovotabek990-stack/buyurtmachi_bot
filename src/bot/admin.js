const adminModel = require("../models/admin.model");
const userModel = require("../models/user.model");
const orderModel = require("../models/order.model");
const { setState, getState, clearState, setChannelId, getChannelId } = require("./state");
const { adminPanelKeyboard, userMainKeyboard } = require("./keyboards");

let bcryptLib;
try {
    bcryptLib = require("bcryptjs");
} catch {
    bcryptLib = require("bcrypt");
}

const formatMoney = (num = 0) => Number(num).toLocaleString("uz-UZ") + " so'm";

const isAdminAuthorized = async (telegramId) => {
    const admin = await adminModel.findOne({ telegramId: String(telegramId) }).lean();
    return Boolean(admin);
};

const buildDashboardText = async () => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfYear = new Date(now.getFullYear(), 0, 1);

    const [
        totalUsers,
        active24hUsers,
        newTodayUsers,
        blockedUsers,
        totalOrdersCount,
        todayOrdersCount,
        cancelledOrdersCount,
        deliveredOrdersCount,
        monthlyOrders,
        yearlyOrders,
        allOrders,
    ] = await Promise.all([
        userModel.countDocuments({}),
        userModel.countDocuments({
            $or: [{ updatedAt: { $gte: last24h } }, { lastActiveAt: { $gte: last24h } }],
        }),
        userModel.countDocuments({ createdAt: { $gte: startOfToday } }),
        userModel.countDocuments({ isBlocked: true }),
        orderModel.countDocuments({}),
        orderModel.countDocuments({ createdAt: { $gte: startOfToday } }),
        orderModel.countDocuments({ status: "Bekor qilindi" }),
        orderModel.countDocuments({ status: "Yetkazildi" }),
        orderModel.find({ createdAt: { $gte: startOfMonth }, status: { $ne: "Bekor qilindi" } }).lean(),
        orderModel.find({ createdAt: { $gte: startOfYear }, status: { $ne: "Bekor qilindi" } }).lean(),
        orderModel.find({ status: { $ne: "Bekor qilindi" } }).lean(),
    ]);

    const monthlySum = monthlyOrders.reduce((acc, o) => acc + (o.totalAmount || 0), 0);
    const yearlySum = yearlyOrders.reduce((acc, o) => acc + (o.totalAmount || 0), 0);
    const totalSum = allOrders.reduce((acc, o) => acc + (o.totalAmount || 0), 0);

    return (
        `📊 Bot statistikasi:\n` +
        `👥 Barcha userlar: ${totalUsers} ta\n` +
        `🟢 So'nggi 24 soatda faol: ${active24hUsers} ta\n` +
        `🆕 Bugun qo'shilganlar: ${newTodayUsers} ta\n` +
        `🚫 Bloklangan userlar: ${blockedUsers} ta\n` +
        `🍴 umumiy buyurtmalar soni: ${totalOrdersCount} ta\n` +
        `🍽️ bugungi buyurtmalar soni: ${todayOrdersCount} ta\n` +
        `🫗 bekor qilingan buyurtmalar soni: ${cancelledOrdersCount} ta\n` +
        `🚖 yetkazilgan buyurtmalar soni: ${deliveredOrdersCount} ta\n\n` +
        `📅 <b>Oylik buyurtmalar:</b> ${monthlyOrders.length} ta | <b>Tushum:</b> ${formatMoney(monthlySum)}\n` +
        `📆 <b>Yillik buyurtmalar:</b> ${yearlyOrders.length} ta | <b>Tushum:</b> ${formatMoney(yearlySum)}\n` +
        `💰 <b>Umumiy tushgan summa:</b> ${formatMoney(totalSum)}`
    );
};

const handlePanelCommand = async (bot, msg) => {
    const chatId = msg.chat.id;
    const telegramId = String(msg.from.id);
    clearState(telegramId);

    const authorized = await isAdminAuthorized(telegramId);
    if (authorized) {
        return bot.sendMessage(chatId, "🛠 Admin panel:", adminPanelKeyboard());
    }

    setState(telegramId, { step: "ADMIN_LOGIN_USERNAME" });
    return bot.sendMessage(chatId, "Admin login (username) ni kiriting:");
};

const handleAdminMessage = async (bot, msg) => {
    const chatId = msg.chat.id;
    const telegramId = String(msg.from.id);
    const text = msg.text;
    if (!text) return false;

    const state = getState(telegramId);

    if (state?.step === "ADMIN_LOGIN_USERNAME") {
        setState(telegramId, { step: "ADMIN_LOGIN_PASSWORD", username: text.trim() });
        await bot.sendMessage(chatId, "Parolni kiriting:");
        return true;
    }

    if (state?.step === "ADMIN_LOGIN_PASSWORD") {
        const admin = await adminModel.findOne({ username: state.username });
        const isMatch = admin && (await bcryptLib.compare(text, admin.password));

        if (!isMatch) {
            clearState(telegramId);
            await bot.sendMessage(chatId, "❌ Login yoki parol noto'g'ri.");
            return true;
        }

        admin.telegramId = telegramId;
        await admin.save();
        clearState(telegramId);

        await bot.sendMessage(chatId, "✅ Admin panelga kirdingiz!", adminPanelKeyboard());
        return true;
    }

    const authorized = await isAdminAuthorized(telegramId);
    if (!authorized) return false;

    if (state?.step === "SET_CHANNEL") {
        const channelInput = text.trim();
        await setChannelId(channelInput);
        clearState(telegramId);
        await bot.sendMessage(
            chatId,
            `✅ Kanal muvaffaqiyatli ulandi: <b>${channelInput}</b>\n\nBotning kanalga xabar yubora olishi uchun botni shu kanalga admin qilib qo'shing.`,
            { parse_mode: "HTML", ...adminPanelKeyboard() }
        );
        return true;
    }

    if (text === "🔙 Orqaga") {
        clearState(telegramId);
        await bot.sendMessage(chatId, "Asosiy menyu:", userMainKeyboard());
        return true;
    }

    if (text === "dashboard") {
        const dashboardText = await buildDashboardText();
        await bot.sendMessage(chatId, dashboardText, { parse_mode: "HTML", ...adminPanelKeyboard() });
        return true;
    }

    if (text === "kanal") {
        const currentChannel = await getChannelId();
        setState(telegramId, { step: "SET_CHANNEL" });
        await bot.sendMessage(
            chatId,
            `Hozirgi ulangan kanal: <b>${currentChannel || "Ulanmagan"}</b>\n\nYangi kanal @username yoki -100... ID sini yuboring:`,
            { parse_mode: "HTML" }
        );
        return true;
    }

    return false;
};

module.exports = {
    handlePanelCommand,
    handleAdminMessage,
};