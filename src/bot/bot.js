
process.env.NTBA_FIX_350 = process.env.NTBA_FIX_350 || "1";

const TelegramBot = require("node-telegram-bot-api");

const courierModel = require("../models/courier.model");
const auth = require("./auth");
const admin = require("./admin");
const user = require("./user");
const courier = require("./courier");
const dispatch = require("./dispatch");
const { getState } = require("./state");

const TICK_INTERVAL_MS = 20 * 1000;

const logError = (where, err) => console.error(`[bot] ${where}:`, err?.message || err);

const routeMessage = async (bot, msg) => {
    if (!msg.from || msg.chat.type !== "private") return;

    const chatId = msg.chat.id;
    const telegramId = String(msg.from.id);
    const text = (msg.text || "").trim();

    if (msg.contact) {
        if (msg.contact.user_id && String(msg.contact.user_id) !== telegramId) {
            return bot.sendMessage(chatId, "Iltimos, faqat o'zingizning kontaktingizni yuboring.");
        }
        if (getState(telegramId)?.step === "PROFILE_PHONE") {
            return user.handleProfilePhone(bot, msg);
        }
        return auth.handleContact(bot, msg);
    }

    if (/^\/start(@\w+)?(\s|$)/.test(text)) return auth.handleStart(bot, msg);
    if (/^\/courier(@\w+)?$/.test(text)) return auth.handleCourierCommand(bot, msg);
    if (/^\/panel(@\w+)?$/.test(text)) return admin.handlePanelCommand(bot, msg);

    if (await admin.handleAdminMessage(bot, msg)) return;

    const courierDoc = await courierModel.findOne({ telegramId }).lean();
    if (courierDoc) return courier.handleCourierMessage(bot, msg, courierDoc);

    return user.handleUserMessage(bot, msg);
};

const routeCallback = async (bot, q) => {
    const data = q.data || "";

    if (data === "noop") return bot.answerCallbackQuery(q.id);

    if (data.startsWith("courier_status:")) {
        const courierDoc = await courierModel.findOne({ telegramId: String(q.from.id) }).lean();
        return courier.handleCourierCallback(bot, q, courierDoc);
    }

    return user.handleUserCallback(bot, q);
};

const startTelegramBot = () => {
    const token = process.env.BOT_TOKEN;
    if (!token) {
        console.log("BOT_TOKEN .env faylida topilmadi, Telegram bot ishga tushmadi");
        return null;
    }

    const bot = new TelegramBot(token, { polling: true });

    bot.on("message", async (msg) => {
        try {
            await routeMessage(bot, msg);
        } catch (err) {
            logError("message", err);
            bot.sendMessage(msg.chat.id, "⚠️ Xatolik yuz berdi, birozdan keyin qayta urinib ko'ring.").catch(() => {});
        }
    });

    bot.on("callback_query", async (q) => {
        try {
            await routeCallback(bot, q);
        } catch (err) {
            logError("callback_query", err);
            bot.answerCallbackQuery(q.id, { text: "⚠️ Xatolik yuz berdi", show_alert: true }).catch(() => {});
        }
    });

    bot.on("polling_error", (err) => logError("polling", err));

    bot.getMe()
        .then((me) => console.log(`Telegram bot ishga tushdi: @${me.username}`))
        .catch((err) => logError("getMe", err));

    const timer = setInterval(() => dispatch.runTick(bot), TICK_INTERVAL_MS);
    timer.unref?.();

    const stopPolling = () => {
        clearInterval(timer);
        bot.stopPolling().catch(() => {});
    };
    process.once("SIGINT", stopPolling);
    process.once("SIGTERM", stopPolling);
    process.once("SIGUSR2", stopPolling);

    return bot;
};

module.exports = { startTelegramBot };