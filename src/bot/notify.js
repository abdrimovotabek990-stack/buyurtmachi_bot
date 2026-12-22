const { getChannelId } = require("./state");
const { courierOrderInlineKeyboard } = require("./keyboards");

const formatMoney = (num = 0) => Number(num).toLocaleString("uz-UZ") + " so'm";

const buildOrderSummaryText = (order, title) => {
    const customer = order.user || {};
    const courier = order.courier || {};
    const itemsText = (order.items || [])
        .map((i) => `• ${i.name} x ${i.quantity} (${formatMoney(i.subtotal || i.price * i.quantity)})`)
        .join("\n");

    let locText = "Ko'rsatilmagan";
    if (order.location?.latitude && order.location?.longitude) {
        locText = `<a href="https://maps.google.com/?q=${order.location.latitude},${order.location.longitude}">Xaritada ko'rish</a>`;
    } else if (typeof order.location === "string" && order.location) {
        locText = order.location;
    }

    const courierLine = courier.firstname
        ? `\n🚖 Dastavkachi: <b>${courier.firstname} ${courier.lastname || ""}</b>`
        : "";

    return (
        `${title}\n\n` +
        `🆔 Buyurtma: <b>#${String(order._id).slice(-6)}</b>\n` +
        `📌 Holat: <b>${order.status}</b>\n` +
        `👤 Mijoz: <b>${customer.firstname || ""} ${customer.lastname || ""}</b> (${customer.phoneNumber || ""})\n` +
        `📍 Lokatsiya: ${locText}${courierLine}\n\n` +
        `📦 Mahsulotlar:\n${itemsText}\n\n` +
        `💰 Summa: <b>${formatMoney(order.totalAmount)}</b>`
    );
};

const sendAdminChannelOrderLog = async (bot, order, type = "NEW_ORDER") => {
    const channelId = await getChannelId();
    if (!bot || !channelId || !order) return;

    const title =
        type === "DELIVERED"
            ? "✅ <b>YETKAZILGAN BUYURTMA</b>"
            : "🆕 <b>YANGI BUYURTMA (CHEK YUBORILDI)</b>";

    const text = buildOrderSummaryText(order, title);
    await bot
        .sendMessage(channelId, text, {
            parse_mode: "HTML",
            disable_web_page_preview: true,
        })
        .catch(() => {});
};

const sendCourierOrderNotification = async (bot, order, isReminder = false) => {
    const tgId = order?.courier?.telegramId;
    if (!bot || !tgId) return;

    const header = isReminder
        ? "⏰ <b>ESLATMA: Buyurtma holatini yangilang!</b>"
        : "🚚 <b>Sizga yangi buyurtma biriktirildi!</b>";

    const text = buildOrderSummaryText(order, header);

    await bot
        .sendMessage(tgId, text, {
            parse_mode: "HTML",
            disable_web_page_preview: true,
            ...courierOrderInlineKeyboard(order._id, order.status),
        })
        .catch(() => {});

    if (!isReminder && order.location?.latitude && order.location?.longitude) {
        await bot
            .sendLocation(tgId, order.location.latitude, order.location.longitude)
            .catch(() => {});
    }
};

const sendUserOrderStatusNotification = async (bot, order, customText = null) => {
    const tgId = order?.user?.telegramId;
    if (!bot || !tgId) return;

    const shortId = String(order._id).slice(-6);
    const defaultMessages = {
        "Dastavkachiga biriktirildi": `🚚 <b>Buyurtmangiz (#${shortId}) dastavkachiga biriktirildi!</b>`,
        "Yo'lda": `🛵 <b>Buyurtmangiz (#${shortId}) yo'lga chiqdi!</b>`,
        Yetkazildi: `🎉 <b>Buyurtmangiz (#${shortId}) yetkazildi!</b> Xaridingiz uchun rahmat.`,
        "Bekor qilindi": `❌ <b>Buyurtmangiz (#${shortId}) bekor qilindi.</b>`,
    };

    const text = customText || defaultMessages[order.status];
    if (text) {
        await bot.sendMessage(tgId, text, { parse_mode: "HTML" }).catch(() => {});
    }
};

module.exports = {
    buildOrderSummaryText,
    sendAdminChannelOrderLog,
    sendCourierOrderNotification,
    sendUserOrderStatusNotification,
};