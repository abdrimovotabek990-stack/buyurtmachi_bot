const orderModel = require("../models/order.model");
const dispatch = require("./dispatch");
const { buildOrderSummaryText } = require("./notify");
const {
    courierMainKeyboard,
    courierOrderInlineKeyboard,
    phoneKeyboard,
} = require("./keyboards");

const { statuslar } = dispatch;
const OBJECT_ID = /^[0-9a-fA-F]{24}$/;

const formatMoney = (num = 0) => Number(num).toLocaleString("uz-UZ") + " so'm";

const formatDate = (date) =>
    new Date(date).toLocaleString("ru-RU", {
        timeZone: "Asia/Tashkent",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });

const showActiveOrders = async (bot, chatId, courierDoc) => {
    const orders = await orderModel
        .find({
            courier: courierDoc._id,
            status: { $in: [statuslar.ASSIGNED, statuslar.ON_WAY] },
        })
        .populate("user", "firstname lastname phoneNumber telegramId location")
        .populate("courier", "firstname lastname phoneNumber telegramId")
        .sort({ createdAt: 1 })
        .limit(20)
        .lean();

    if (orders.length === 0) {
        return bot.sendMessage(
            chatId,
            "Hozircha sizga biriktirilgan faol buyurtmalar yo'q.",
            courierMainKeyboard()
        );
    }

    for (const order of orders) {
        const text = buildOrderSummaryText(order, "🚚 <b>Biriktirilgan buyurtma</b>");
        await bot.sendMessage(chatId, text, {
            parse_mode: "HTML",
            disable_web_page_preview: true,
            ...courierOrderInlineKeyboard(order._id, order.status),
        });

        if (order.location?.latitude != null && order.location?.longitude != null) {
            await bot
                .sendLocation(chatId, order.location.latitude, order.location.longitude)
                .catch(() => {});
        }
    }
};

const showDeliveredOrders = async (bot, chatId, courierDoc) => {
    const orders = await orderModel
        .find({
            courier: courierDoc._id,
            status: statuslar.DELIVERED,
        })
        .sort({ updatedAt: -1 })
        .limit(15)
        .lean();

    if (orders.length === 0) {
        return bot.sendMessage(
            chatId,
            "Hozircha yetkazilgan buyurtmalar tarixi bo'sh.",
            courierMainKeyboard()
        );
    }

    const lines = orders.map(
        (o) =>
            `• #${String(o._id).slice(-6)} | ${formatDate(o.updatedAt || o.orderedAt || o.createdAt)} | ${formatMoney(o.totalAmount)}`
    );

    return bot.sendMessage(
        chatId,
        `📜 <b>Yetkazilgan buyurtmalar:</b>\n\n${lines.join("\n")}`,
        { parse_mode: "HTML", ...courierMainKeyboard() }
    );
};

const handleCourierMessage = async (bot, msg, courierDoc) => {
    const chatId = msg.chat.id;
    const text = (msg.text || "").trim();

    if (!courierDoc || courierDoc.isBlocked) {
        return bot.sendMessage(
            chatId,
            "Bloklangansiz, botni qayta ishlatmoqchi bo'lsangiz adminga yozing."
        );
    }

    switch (text) {
        case "🚚 Mening buyurtmalarim":
            return showActiveOrders(bot, chatId, courierDoc);

        case "📜 Yetkazilgan buyurtmalar":
            return showDeliveredOrders(bot, chatId, courierDoc);

        case "📱 Raqamni qayta bog'lash":
            return bot.sendMessage(
                chatId,
                "Telefon raqamingizni qayta bog'lash uchun tugma orqali kontakt yuboring:",
                phoneKeyboard()
            );

        default:
            return bot.sendMessage(
                chatId,
                "Dastavkachi menyusidan tanlang:",
                courierMainKeyboard()
            );
    }
};

const handleCourierCallback = async (bot, q, courierDoc) => {
    const chatId = q.message?.chat?.id;
    const messageId = q.message?.message_id;

    if (!courierDoc || courierDoc.isBlocked) {
        return bot.answerCallbackQuery(q.id, {
            text: "Sizda ruxsat yo'q yoki bloklangansiz",
            show_alert: true,
        });
    }

    const parts = (q.data || "").split(":");
    const orderId = parts[1];
    const nextStatus = parts.slice(2).join(":");

    if (!OBJECT_ID.test(orderId || "")) {
        return bot.answerCallbackQuery(q.id, { text: "Buyurtma topilmadi", show_alert: true });
    }

    const allowedStatuses = [statuslar.ON_WAY, statuslar.DELIVERED];
    if (!allowedStatuses.includes(nextStatus)) {
        return bot.answerCallbackQuery(q.id, { text: "Noto'g'ri holat", show_alert: true });
    }

    const order = await orderModel
        .findOne({ _id: orderId, courier: courierDoc._id })
        .populate("user", "firstname lastname phoneNumber telegramId location")
        .populate("courier", "firstname lastname phoneNumber telegramId");

    if (!order) {
        return bot.answerCallbackQuery(q.id, {
            text: "Buyurtma topilmadi yoki sizga biriktirilmagan",
            show_alert: true,
        });
    }

    if (order.status === statuslar.DELIVERED || order.status === statuslar.CANCELLED) {
        return bot.answerCallbackQuery(q.id, {
            text: `Buyurtma allaqachon "${order.status}" holatida`,
            show_alert: true,
        });
    }

    // Ketma-ket holat o'tishi: Biriktirildi -> Yo'lda -> Yetkazildi
    if (order.status === statuslar.ASSIGNED && nextStatus !== statuslar.ON_WAY) {
        return bot.answerCallbackQuery(q.id, {
            text: "Avval '🛵 Yo'lda' tugmasini bosing",
            show_alert: true,
        });
    }
    if (order.status === statuslar.ON_WAY && nextStatus !== statuslar.DELIVERED) {
        return bot.answerCallbackQuery(q.id, {
            text: "Endi '✔️ Yetkazildi' tugmasini bosing",
            show_alert: true,
        });
    }

    order.status = nextStatus;
    await order.save();

    const updatedObj = order.toObject();
    const header =
        nextStatus === statuslar.DELIVERED
            ? "✅ <b>Buyurtma yetkazildi!</b>"
            : "🛵 <b>Buyurtma yo'lda</b>";

    await bot.answerCallbackQuery(q.id, { text: `Holat yangilandi: ${nextStatus}` });

    if (chatId && messageId) {
        await bot
            .editMessageText(buildOrderSummaryText(updatedObj, header), {
                chat_id: chatId,
                message_id: messageId,
                parse_mode: "HTML",
                disable_web_page_preview: true,
                ...courierOrderInlineKeyboard(order._id, nextStatus),
            })
            .catch(() => {});
    }

    await dispatch.announce(bot, order._id);
};

module.exports = {
    handleCourierMessage,
    handleCourierCallback,
};
