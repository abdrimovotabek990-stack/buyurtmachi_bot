const fs = require("fs");
const path = require("path");

const userModel = require("../models/user.model");
const categoryModel = require("../models/categories.model");
const productModel = require("../models/product.model");
const cartModel = require("../models/cart.model");
const orderModel = require("../models/order.model");

const { setState, getState, clearState } = require("./state");
const {
    userMainKeyboard,
    userProfileKeyboard,
    phoneKeyboard,
    locationKeyboard,
    categoriesKeyboard,
    productInlineKeyboard,
    productCarouselKeyboard,
    cartInlineKeyboard,
    paymentActionKeyboard,
} = require("./keyboards");
const dispatch = require("./dispatch");

const { ST } = dispatch;
const OBJECT_ID = /^[0-9a-fA-F]{24}$/;
const MAX_PRODUCTS_PER_CATEGORY = 30;

const formatMoney = (num = 0) => Number(num).toLocaleString("uz-UZ") + " so'm";

const escapeHtml = (value = "") =>
    String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const productName = (p) => p?.title || p?.name || "Mahsulot";

const shortId = (id) => String(id).slice(-6);

const formatDate = (date) =>
    new Date(date).toLocaleString("ru-RU", {
        timeZone: "Asia/Tashkent",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });

const hasLocation = (loc) =>
    Boolean(loc && typeof loc === "object" && loc.latitude != null && loc.longitude != null);

const isProductAvailable = (p) => Boolean(p) && p.isActive !== false && Number(p.quantity) > 0;

const touchUser = (telegramId) =>
    userModel
        .updateOne({ telegramId: String(telegramId) }, { $set: { lastActiveAt: new Date() } }, { timestamps: false })
        .catch(() => { });

const getRegisteredUser = async (telegramId) => {
    const user = await userModel.findOne({ telegramId: String(telegramId) });
    if (!user || !user.isRegister) return { user: null, reason: "NOT_REGISTERED" };
    if (user.isBlocked) return { user: null, reason: "BLOCKED" };
    return { user, reason: null };
};

const MAX_PRODUCT_IMAGES = 5;
const imageFileIdCache = new Map();

const productImagePaths = (product) => {
    const imgs = Array.isArray(product?.images) ? product.images.slice(0, MAX_PRODUCT_IMAGES) : [];
    const seen = new Set();
    const paths = [];

    for (const img of imgs) {
        if (!img?.filename) continue;
        const safeName = path.basename(String(img.filename));
        if (!safeName || seen.has(safeName)) continue;
        const filePath = path.resolve(process.env.UPLOAD_DIR || "uploads", "products", safeName);
        if (fs.existsSync(filePath)) {
            seen.add(safeName);
            paths.push({ filename: safeName, filePath });
        }
    }

    return paths;
};

const getMimeType = (filePath) => {
    const ext = path.extname(filePath).toLowerCase();
    if (ext === ".png") return "image/png";
    if (ext === ".webp") return "image/webp";
    return "image/jpeg";
};

const getFileOptions = (filePath) => ({
    filename: path.basename(filePath),
    contentType: getMimeType(filePath),
});

const cachePhotoFileId = (filename, telegramMsg) => {
    const photos = telegramMsg?.photo;
    if (filename && Array.isArray(photos) && photos.length > 0) {
        imageFileIdCache.set(filename, photos[photos.length - 1].file_id);
    }
};

const loadCart = (userId) => cartModel.findOne({ userId }).populate("products.productId");

const buildCartView = (cart) => {
    const items = (cart?.products || []).filter((i) => i.productId);
    if (items.length === 0) {
        return { items, text: "🛍 Savatingiz bo'sh.", total: 0 };
    }

    let total = 0;
    const lines = items.map((item, idx) => {
        const p = item.productId;
        const price = p.price || 0;
        const subtotal = price * item.quantity;
        total += subtotal;
        return `${idx + 1}. <b>${escapeHtml(productName(p))}</b>\n    ${item.quantity} x ${formatMoney(price)} = ${formatMoney(subtotal)}`;
    });

    return {
        items,
        total,
        text: `🛍 <b>Savatingiz:</b>\n\n${lines.join("\n")}\n\n💰 <b>Jami: ${formatMoney(total)}</b>`,
    };
};

const toKeyboardItems = (items) =>
    items.map((i) => ({
        product: { _id: i.productId._id, name: productName(i.productId) },
        quantity: i.quantity,
    }));

const renderCart = async (bot, chatId, userId, messageId = null) => {
    const cart = await loadCart(userId);
    const view = buildCartView(cart);
    const keyboard =
        view.items.length > 0
            ? cartInlineKeyboard(toKeyboardItems(view.items))
            : { reply_markup: { inline_keyboard: [] } };

    if (messageId) {
        try {
            return await bot.editMessageText(view.text, {
                chat_id: chatId,
                message_id: messageId,
                parse_mode: "HTML",
                ...keyboard,
            });
        } catch (err) {
            if (String(err.message).includes("message is not modified")) return;
        }
    }
    return bot.sendMessage(chatId, view.text, { parse_mode: "HTML", ...keyboard });
};

const showCategories = async (bot, chatId, telegramId) => {
    const categories = await categoryModel.find({}).sort({ name: 1 }).lean();
    if (categories.length === 0) {
        return bot.sendMessage(chatId, "Hozircha kategoriyalar mavjud emas.", userMainKeyboard());
    }
    setState(telegramId, { step: "CATALOG" });
    return bot.sendMessage(chatId, "Kategoriyani tanlang:", categoriesKeyboard(categories));
};

const sendProductCard = async (
    bot,
    chatId,
    category,
    products,
    index = 0,
    sourceMessage = null,
    imageIndex = 0
) => {
    const safeIndex = ((index % products.length) + products.length) % products.length;
    const product = products[safeIndex];
    const images = productImagePaths(product);
    const safeImgIndex =
        images.length > 0 ? ((imageIndex % images.length) + images.length) % images.length : 0;

    const caption =
        `<b>${escapeHtml(productName(product))}</b>\n\n` +
        `${escapeHtml(product.description || "")}\n\n` +
        `💰 Narxi: <b>${formatMoney(product.price)}</b>`;

    const keyboard =
        typeof productCarouselKeyboard === "function"
            ? productCarouselKeyboard(
                  product._id,
                  category._id,
                  safeIndex,
                  products.length,
                  safeImgIndex,
                  images.length
              )
            : productInlineKeyboard(product._id);

    const sourceMessageId = sourceMessage?.message_id || null;
    const sourceIsPhoto = Boolean(sourceMessage?.photo?.length);

    // Bitta xabar ichida joyida yangilash (pastdan yangi xabar chiqmaydi va o'chib ketish effekti bo'lmaydi)
    if (images.length > 0) {
        const { filename, filePath } = images[safeImgIndex];
        const cachedFileId = imageFileIdCache.get(filename);

        if (sourceMessageId && sourceIsPhoto) {
            const mediaPayload = cachedFileId
                ? {
                      type: "photo",
                      media: cachedFileId,
                      caption,
                      parse_mode: "HTML",
                  }
                : {
                      type: "photo",
                      media: `attach://${filePath}`,
                      fileOptions: getFileOptions(filePath),
                      caption,
                      parse_mode: "HTML",
                  };

            try {
                const edited = await bot.editMessageMedia(mediaPayload, {
                    chat_id: chatId,
                    message_id: sourceMessageId,
                    ...keyboard,
                });
                cachePhotoFileId(filename, edited);
                return edited;
            } catch (err) {
                if (String(err?.message).includes("message is not modified")) return;
                if (cachedFileId) {
                    imageFileIdCache.delete(filename);
                    try {
                        const retryEdited = await bot.editMessageMedia(
                            {
                                type: "photo",
                                media: `attach://${filePath}`,
                                fileOptions: getFileOptions(filePath),
                                caption,
                                parse_mode: "HTML",
                            },
                            { chat_id: chatId, message_id: sourceMessageId, ...keyboard }
                        );
                        cachePhotoFileId(filename, retryEdited);
                        return retryEdited;
                    } catch (retryErr) {
                        console.error(
                            "[bot] editMessageMedia retry xatolik:",
                            retryErr?.response?.body || retryErr?.message || retryErr
                        );
                    }
                } else {
                    console.error(
                        "[bot] editMessageMedia xatolik:",
                        err?.response?.body || err?.message || err
                    );
                }
            }
        }

        try {
            const sentPhoto = await bot.sendPhoto(
                chatId,
                cachedFileId || fs.createReadStream(filePath),
                { caption, parse_mode: "HTML", ...keyboard },
                cachedFileId ? {} : getFileOptions(filePath)
            );
            cachePhotoFileId(filename, sentPhoto);
            return sentPhoto;
        } catch (err) {
            console.error(
                "[bot] sendPhoto xatolik:",
                err?.response?.body || err?.message || err
            );
            if (cachedFileId) {
                imageFileIdCache.delete(filename);
                try {
                    const retry = await bot.sendPhoto(
                        chatId,
                        fs.createReadStream(filePath),
                        { caption, parse_mode: "HTML", ...keyboard },
                        getFileOptions(filePath)
                    );
                    cachePhotoFileId(filename, retry);
                    return retry;
                } catch (retryErr) {
                    console.error(
                        "[bot] sendPhoto retry xatolik:",
                        retryErr?.response?.body || retryErr?.message || retryErr
                    );
                }
            }
        }
    }

    if (sourceMessageId && !sourceIsPhoto) {
        try {
            return await bot.editMessageText(caption, {
                chat_id: chatId,
                message_id: sourceMessageId,
                parse_mode: "HTML",
                ...keyboard,
            });
        } catch (err) {
            if (String(err?.message).includes("message is not modified")) return;
        }
    }

    return bot.sendMessage(chatId, caption, {
        parse_mode: "HTML",
        ...keyboard,
    });
};

const showCategoryProducts = async (bot, chatId, category) => {
    const products = await productModel
        .find({ category: category._id, isActive: { $ne: false }, quantity: { $gt: 0 } })
        .sort({ createdAt: -1 })
        .limit(MAX_PRODUCTS_PER_CATEGORY)
        .lean();

    if (products.length === 0) {
        return bot.sendMessage(chatId, `"${category.name}" kategoriyasida hozircha mahsulot yo'q.`);
    }

    return sendProductCard(bot, chatId, category, products, 0);
};

const showProfile = async (bot, chatId, user) => {
    const text =
        `👤 <b>Profil</b>\n\n` +
        `Ism: <b>${escapeHtml(user.firstname)}</b>\n` +
        `Familiya: <b>${escapeHtml(user.lastname || "-")}</b>\n` +
        `Telefon: <b>${escapeHtml(user.phoneNumber)}</b>\n` +
        `Lokatsiya: <b>${hasLocation(user.location) ? "saqlangan ✅" : "yo'q"}</b>`;
    return bot.sendMessage(chatId, text, { parse_mode: "HTML", ...userProfileKeyboard() });
};

const showOrderHistory = async (bot, chatId, user) => {
    const orders = await orderModel.find({ user: user._id }).sort({ createdAt: -1 }).limit(10).lean();
    if (orders.length === 0) {
        return bot.sendMessage(chatId, "Hozircha buyurtmalaringiz yo'q.", userMainKeyboard());
    }

    const lines = orders.map(
        (o) =>
            `#${shortId(o._id)} | ${formatDate(o.orderedAt || o.createdAt)}\n` +
            `   ${o.status} | ${formatMoney(o.totalAmount)}`
    );
    await bot.sendMessage(chatId, `📜 <b>So'nggi buyurtmalaringiz:</b>\n\n${lines.join("\n\n")}`, {
        parse_mode: "HTML",
        ...userMainKeyboard(),
    });

    for (const o of orders.filter((x) => x.status === ST.NEW && !x.paidAt)) {
        await bot.sendMessage(
            chatId,
            `⏳ #${shortId(o._id)} buyurtma to'lov kutmoqda (${formatMoney(o.totalAmount)}):`,
            paymentActionKeyboard(o._id)
        );
    }
};

const createOrderFromCart = async (bot, chatId, user, location) => {
    const cart = await loadCart(user._id);
    const cartItems = (cart?.products || []).filter((i) => i.productId);

    if (cartItems.length === 0) {
        clearState(user.telegramId);
        return bot.sendMessage(chatId, "Savatingiz bo'sh.", userMainKeyboard());
    }

    const problems = [];
    const orderItems = cartItems.map((item) => {
        const p = item.productId;
        if (!isProductAvailable(p)) {
            problems.push(`"${productName(p)}" hozirda mavjud emas`);
        } else if (p.quantity < item.quantity) {
            problems.push(`"${productName(p)}" omborda faqat ${p.quantity} ta qolgan`);
        }
        const price = p.price || 0;
        return {
            product: p._id,
            name: productName(p),
            price,
            quantity: item.quantity,
            subtotal: price * item.quantity,
        };
    });

    if (problems.length > 0) {
        clearState(user.telegramId);
        await bot.sendMessage(
            chatId,
            `⚠️ Buyurtma berib bo'lmadi:\n- ${problems.join("\n- ")}\n\nSavatni yangilang.`,
            userMainKeyboard()
        );
        return renderCart(bot, chatId, user._id);
    }

    const totalAmount = orderItems.reduce((sum, i) => sum + i.subtotal, 0);

    const order = await orderModel.create({
        user: user._id,
        items: orderItems,
        totalAmount,
        location,
        status: ST.NEW,
        lastNotifiedStatus: ST.NEW,
        orderedAt: new Date(),
    });

    await cartModel.updateOne({ userId: user._id }, { $set: { products: [] } });

    if (!hasLocation(user.location) && hasLocation(location)) {
        await userModel.updateOne({ _id: user._id }, { $set: { location } });
    }

    clearState(user.telegramId);

    const itemsText = orderItems
        .map((i) => `• ${escapeHtml(i.name)} x ${i.quantity} = ${formatMoney(i.subtotal)}`)
        .join("\n");

    await bot.sendMessage(
        chatId,
        `✅ <b>Buyurtmangiz qabul qilindi (#${shortId(order._id)})</b>\n\n${itemsText}\n\n💰 Jami: <b>${formatMoney(totalAmount)}</b>\n\nBuyurtmani yakunlash uchun to'lovni amalga oshiring.`,
        { parse_mode: "HTML", ...userMainKeyboard() }
    );
    return bot.sendMessage(chatId, "To'lov qilish yoki bekor qilish:", paymentActionKeyboard(order._id));
};

const askForReceipt = async (bot, chatId, user, order) => {
    setState(user.telegramId, { step: "AWAIT_RECEIPT", orderId: String(order._id) });

    const card = process.env.PAYMENT_CARD ? `\n💳 Karta: <code>${escapeHtml(process.env.PAYMENT_CARD)}</code>` : "";
    return bot.sendMessage(
        chatId,
        `💳 To'lov summasi: <b>${formatMoney(order.totalAmount)}</b>${card}\n\n` +
        `To'lovni amalga oshirib, <b>chek rasmini</b> (skrinshot) shu yerga yuboring.`,
        {
            parse_mode: "HTML",
            reply_markup: { keyboard: [["🔙 Orqaga"]], resize_keyboard: true },
        }
    );
};

const handleReceipt = async (bot, msg, user, state) => {
    const chatId = msg.chat.id;

    let receipt = null;
    if (msg.photo?.length) {
        receipt = { fileId: msg.photo[msg.photo.length - 1].file_id, fileType: "photo" };
    } else if (msg.document && /^(image\/|application\/pdf)/.test(msg.document.mime_type || "")) {
        receipt = { fileId: msg.document.file_id, fileType: "document" };
    }

    if (!receipt) {
        return bot.sendMessage(chatId, "Iltimos, to'lov chekini rasm ko'rinishida yuboring (yoki 🔙 Orqaga).");
    }

    const order = await orderModel.findOneAndUpdate(
        { _id: state.orderId, user: user._id, status: ST.NEW, paidAt: null },
        {
            $set: {
                paymentReceipt: receipt,
                paidAt: new Date(),
                status: ST.CONFIRMED,
            },
        },
        { returnDocument: "after" }
    );

    clearState(user.telegramId);

    if (!order) {
        return bot.sendMessage(chatId, "Bu buyurtma uchun to'lov qabul qilib bo'lmaydi.", userMainKeyboard());
    }

    await bot.sendMessage(
        chatId,
        `✅ Chek qabul qilindi. Buyurtmangiz (#${shortId(order._id)}) tayyorlanmoqda.\nHolati o'zgarganda sizga xabar beramiz.`,
        userMainKeyboard()
    );

    await dispatch.notifyNewPaidOrder(bot, order._id);

    const assigned = await dispatch.autoAssign(bot, order._id);
    if (!assigned) {
        const freshOrder = await orderModel.findById(order._id).select("status courier").lean();
        if (freshOrder && !freshOrder.courier && freshOrder.status === ST.CONFIRMED) {
            await dispatch.notifyAdminsText(
                bot,
                `⚠️ Buyurtma <b>#${shortId(order._id)}</b> uchun bo'sh dastavkachi topilmadi. Dastavkachi ulanishi bilan avtomatik biriktiriladi.`
            );
        }
    }
};

const cancelOrder = async (bot, q, user, orderId) => {
    const order = await orderModel.findOneAndUpdate(
        { _id: orderId, user: user._id, status: ST.NEW, paidAt: null },
        { $set: { status: ST.CANCELLED } },
        { returnDocument: "after" }
    );

    if (!order) {
        return bot.answerCallbackQuery(q.id, {
            text: "Bu buyurtmani endi bekor qilib bo'lmaydi",
            show_alert: true,
        });
    }

    clearState(user.telegramId);
    await bot.answerCallbackQuery(q.id, { text: "Buyurtma bekor qilindi" });
    await bot
        .editMessageText(`❌ Buyurtma #${shortId(order._id)} bekor qilindi.`, {
            chat_id: q.message.chat.id,
            message_id: q.message.message_id,
        })
        .catch(() => { });
    await dispatch.announce(bot, order._id);
    return bot.sendMessage(q.message.chat.id, "Asosiy menyu:", userMainKeyboard());
};

const handleRegistrationStep = async (bot, msg, state) => {
    const chatId = msg.chat.id;
    const telegramId = String(msg.from.id);
    const text = (msg.text || "").trim();

    if (text.length < 2 || text.length > 50) {
        await bot.sendMessage(chatId, "Iltimos, 2 dan 50 gacha belgidan iborat matn kiriting:");
        return true;
    }

    if (state.step === "REG_FIRSTNAME") {
        setState(telegramId, { step: "REG_LASTNAME", phoneNumber: state.phoneNumber, firstname: text });
        await bot.sendMessage(chatId, "Familiyangizni kiriting:");
        return true;
    }

    let user =
        (await userModel.findOne({ telegramId })) ||
        (await userModel.findOne({ phoneNumber: state.phoneNumber }));

    if (user?.isBlocked) {
        clearState(telegramId);
        await bot.sendMessage(chatId, "Siz botdan foydalana olmaysiz");
        return true;
    }

    if (user) {
        user.firstname = state.firstname;
        user.lastname = text;
        user.phoneNumber = state.phoneNumber;
        user.telegramId = telegramId;
        user.isRegister = true;
        await user.save();
    } else {
        user = await userModel.create({
            firstname: state.firstname,
            lastname: text,
            phoneNumber: state.phoneNumber,
            telegramId,
            isRegister: true,
        });
    }

    clearState(telegramId);
    await bot.sendMessage(chatId, "Muvaffaqiyatli ro'yxatdan o'tdingiz! Asosiy menyu:", userMainKeyboard());
    return true;
};

const handleUserMessage = async (bot, msg) => {
    const chatId = msg.chat.id;
    const telegramId = String(msg.from.id);
    const text = (msg.text || "").trim();
    const state = getState(telegramId);

    if (state?.step === "REG_FIRSTNAME" || state?.step === "REG_LASTNAME") {
        if (!msg.text) return bot.sendMessage(chatId, "Iltimos, matn yuboring:");
        return handleRegistrationStep(bot, msg, state);
    }

    const { user, reason } = await getRegisteredUser(telegramId);
    if (reason === "BLOCKED") {
        return bot.sendMessage(chatId, "Bloklangansiz, Botni ishlata olmaysiz");
    }
    if (reason === "NOT_REGISTERED") {
        return bot.sendMessage(chatId, "Ro'yxatdan o'tish uchun /start ni bosing.");
    }
    touchUser(telegramId);

    if (msg.location) {
        const location = { latitude: msg.location.latitude, longitude: msg.location.longitude };

        if (state?.step === "ORDER_LOCATION") {
            return createOrderFromCart(bot, chatId, user, location);
        }
        if (state?.step === "PROFILE_LOCATION") {
            user.location = location;
            await user.save();
            clearState(telegramId);
            await bot.sendMessage(chatId, "✅ Lokatsiya saqlandi.");
            return showProfile(bot, chatId, user);
        }
        return bot.sendMessage(chatId, "Lokatsiyani buyurtma berish yoki profil bo'limida yuboring.", userMainKeyboard());
    }

    if (state?.step === "AWAIT_RECEIPT" && text !== "🔙 Orqaga") {
        return handleReceipt(bot, msg, user, state);
    }

    if (text === "🔙 Orqaga") {
        clearState(telegramId);
        return bot.sendMessage(chatId, "Asosiy menyu:", userMainKeyboard());
    }

    if (text === "📌 Saqlangan lokatsiyani tanlash" && state?.step === "ORDER_LOCATION") {
        if (!hasLocation(user.location)) {
            return bot.sendMessage(chatId, "Saqlangan lokatsiya yo'q. Joylashuvingizni yuboring.", locationKeyboard(false));
        }
        return createOrderFromCart(bot, chatId, user, {
            latitude: user.location.latitude,
            longitude: user.location.longitude,
        });
    }

    if (state?.step === "PROFILE_FIRSTNAME" && msg.text) {
        if (text.length < 2 || text.length > 50) {
            return bot.sendMessage(chatId, "Ism 2 dan 50 gacha belgidan iborat bo'lishi kerak:");
        }
        setState(telegramId, { step: "PROFILE_LASTNAME", firstname: text });
        return bot.sendMessage(chatId, "Yangi familiyangizni kiriting:");
    }
    if (state?.step === "PROFILE_LASTNAME" && msg.text) {
        if (text.length < 2 || text.length > 50) {
            return bot.sendMessage(chatId, "Familiya 2 dan 50 gacha belgidan iborat bo'lishi kerak:");
        }
        user.firstname = state.firstname;
        user.lastname = text;
        await user.save();
        clearState(telegramId);
        await bot.sendMessage(chatId, "✅ Ism-familiya yangilandi.");
        return showProfile(bot, chatId, user);
    }

    switch (text) {
        case "🛒 Buyurtma berish":
            return showCategories(bot, chatId, telegramId);

        case "🛍 Savatdagilar":
            return renderCart(bot, chatId, user._id);

        case "📜 Buyurtmalar tarixi":
            return showOrderHistory(bot, chatId, user);

        case "👤 Profil":
            clearState(telegramId);
            return showProfile(bot, chatId, user);

        case "✏️ Ism-familiyani o'zgartirish":
            setState(telegramId, { step: "PROFILE_FIRSTNAME" });
            return bot.sendMessage(chatId, "Yangi ismingizni kiriting:", { reply_markup: { remove_keyboard: true } });

        case "📱 Telefonni yangilash":
            setState(telegramId, { step: "PROFILE_PHONE" });
            return bot.sendMessage(chatId, "Yangi raqamingizni tugma orqali yuboring:", phoneKeyboard());

        case "📍 Lokatsiyani yangilash":
            setState(telegramId, { step: "PROFILE_LOCATION" });
            return bot.sendMessage(chatId, "Joylashuvingizni yuboring:", locationKeyboard(false));

        default:
            break;
    }

    if (text) {
        const category = await categoryModel.findOne({ name: text }).lean();
        if (category) return showCategoryProducts(bot, chatId, category);
    }

    return bot.sendMessage(chatId, "Iltimos, menyudan tanlang:", userMainKeyboard());
};

const handleProfilePhone = async (bot, msg) => {
    const chatId = msg.chat.id;
    const telegramId = String(msg.from.id);

    const { user, reason } = await getRegisteredUser(telegramId);
    if (reason === "BLOCKED") return bot.sendMessage(chatId, "Bloklangansiz, Botni ishlata olmaysiz");
    if (!user) return bot.sendMessage(chatId, "Ro'yxatdan o'tish uchun /start ni bosing.");

    const phoneNumber = msg.contact.phone_number;
    const taken = await userModel.findOne({ phoneNumber, _id: { $ne: user._id } }).lean();
    clearState(telegramId);

    if (taken) {
        await bot.sendMessage(chatId, "Bu raqam boshqa foydalanuvchiga biriktirilgan.");
        return showProfile(bot, chatId, user);
    }

    user.phoneNumber = phoneNumber;
    await user.save();
    await bot.sendMessage(chatId, "✅ Telefon raqami yangilandi.");
    return showProfile(bot, chatId, user);
};

const handleUserCallback = async (bot, q) => {
    const data = q.data || "";
    const parts = data.split(":");
    const action = parts[0];
    const arg = parts[1];
    const chatId = q.message?.chat?.id;
    const messageId = q.message?.message_id;
    if (!chatId) return bot.answerCallbackQuery(q.id);

    const { user, reason } = await getRegisteredUser(q.from.id);
    if (reason === "BLOCKED") {
        return bot.answerCallbackQuery(q.id, { text: "Bloklangansiz, Botni ishlata olmaysiz", show_alert: true });
    }
    if (reason === "NOT_REGISTERED") {
        return bot.answerCallbackQuery(q.id, { text: "Avval /start orqali ro'yxatdan o'ting", show_alert: true });
    }
    touchUser(q.from.id);

    const needsId = [
        "cart_add", "cart_inc", "cart_dec", "cart_del", "pay_order", "order_cancel",
    ].includes(action);
    if (needsId && !OBJECT_ID.test(arg || "")) return bot.answerCallbackQuery(q.id);

    switch (action) {
        case "cart_add": {
            try {
                const product = await productModel.findById(arg).lean();
                if (!isProductAvailable(product)) {
                    return bot.answerCallbackQuery(q.id, { text: "Mahsulot hozirda mavjud emas", show_alert: true });
                }

                const existingCart = await cartModel.findOne({ userId: user._id }).lean();
                const existingProducts = Array.isArray(existingCart?.products) ? existingCart.products : [];
                const existingItem = existingProducts.find(
                    (i) => i?.productId && String(i.productId) === arg
                );

                if (existingItem && existingItem.quantity + 1 > product.quantity) {
                    return bot.answerCallbackQuery(q.id, { text: "Omborda yetarli mahsulot yo'q", show_alert: true });
                }

                if (existingItem) {
                    await cartModel.updateOne(
                        { userId: user._id, "products.productId": product._id },
                        { $inc: { "products.$.quantity": 1 } }
                    );
                } else {
                    await cartModel.updateOne(
                        { userId: user._id },
                        {
                            $setOnInsert: { userId: user._id },
                            $push: { products: { productId: product._id, quantity: 1 } },
                        },
                        { upsert: true }
                    );
                }

                return bot.answerCallbackQuery(q.id, { text: "✅ Savatga qo'shildi" });
            } catch (err) {
                console.error("CART_ADD_STACK:", err.stack || err);
                return bot.answerCallbackQuery(q.id, { text: "Xatolik yuz berdi", show_alert: true });
            }
        }

        case "cart_inc":
        case "cart_dec":
        case "cart_del": {
            try {
                const cart = await cartModel.findOne({ userId: user._id });
                const products = Array.isArray(cart?.products) ? cart.products : [];
                const item = products.find((i) => i?.productId && String(i.productId) === arg);

                if (!cart || !item) {
                    await bot.answerCallbackQuery(q.id, { text: "Savatda topilmadi" });
                    return renderCart(bot, chatId, user._id, messageId);
                }

                if (action === "cart_inc") {
                    const product = await productModel.findById(arg).lean();
                    if (!isProductAvailable(product) || item.quantity + 1 > product.quantity) {
                        return bot.answerCallbackQuery(q.id, { text: "Omborda yetarli mahsulot yo'q", show_alert: true });
                    }
                    item.quantity += 1;
                } else if (action === "cart_dec") {
                    item.quantity -= 1;
                    if (item.quantity <= 0) {
                        cart.products = products.filter((i) => i?.productId && String(i.productId) !== arg);
                    }
                } else {
                    cart.products = products.filter((i) => i?.productId && String(i.productId) !== arg);
                }

                await cart.save();
                await bot.answerCallbackQuery(q.id);
                return renderCart(bot, chatId, user._id, messageId);
            } catch (err) {
                console.error("CART_UPDATE_STACK:", err.stack || err);
                return bot.answerCallbackQuery(q.id, { text: "Xatolik yuz berdi", show_alert: true });
            }
        }

        case "cart_clear": {
            await cartModel.updateOne({ userId: user._id }, { $set: { products: [] } });
            await bot.answerCallbackQuery(q.id, { text: "Savat tozalandi" });
            return renderCart(bot, chatId, user._id, messageId);
        }

        case "order_checkout": {
            const cart = await loadCart(user._id);
            const view = buildCartView(cart);
            if (view.items.length === 0) {
                return bot.answerCallbackQuery(q.id, { text: "Savat bo'sh", show_alert: true });
            }
            await bot.answerCallbackQuery(q.id);
            setState(user.telegramId, { step: "ORDER_LOCATION" });
            return bot.sendMessage(
                chatId,
                "📍 Yetkazib berish uchun lokatsiyangizni yuboring:",
                locationKeyboard(hasLocation(user.location))
            );
        }

        case "cat_page":
        case "prod_img": {
            const categoryId = parts[1];
            const rawIdx = parts[2];
            const rawImgIdx = action === "prod_img" ? parts[3] : "0";

            if (!OBJECT_ID.test(categoryId || "")) {
                return bot.answerCallbackQuery(q.id, { text: "Kategoriya topilmadi", show_alert: true });
            }

            const category = await categoryModel.findById(categoryId).lean();
            if (!category) {
                return bot.answerCallbackQuery(q.id, { text: "Kategoriya mavjud emas", show_alert: true });
            }

            const products = await productModel
                .find({ category: category._id, isActive: { $ne: false }, quantity: { $gt: 0 } })
                .sort({ createdAt: -1 })
                .limit(MAX_PRODUCTS_PER_CATEGORY)
                .lean();

            if (products.length === 0) {
                return bot.answerCallbackQuery(q.id, { text: "Mahsulotlar topilmadi", show_alert: true });
            }

            const parsedIdx = Number.parseInt(rawIdx ?? "0", 10);
            const safeIndex = Number.isNaN(parsedIdx)
                ? 0
                : ((parsedIdx % products.length) + products.length) % products.length;

            const parsedImgIdx = Number.parseInt(rawImgIdx ?? "0", 10);
            const safeImgIndex = Number.isNaN(parsedImgIdx) ? 0 : parsedImgIdx;

            await bot.answerCallbackQuery(q.id);
            return sendProductCard(bot, chatId, category, products, safeIndex, q.message, safeImgIndex);
        }

        case "pay_order": {
            const order = await orderModel.findOne({ _id: arg, user: user._id }).lean();
            if (!order || order.status !== ST.NEW || order.paidAt) {
                return bot.answerCallbackQuery(q.id, { text: "Bu buyurtma uchun to'lov kerak emas", show_alert: true });
            }
            await bot.answerCallbackQuery(q.id);
            return askForReceipt(bot, chatId, user, order);
        }

        case "order_cancel":
            return cancelOrder(bot, q, user, arg);

        default:
            return bot.answerCallbackQuery(q.id);
    }
};

module.exports = {
    handleUserMessage,
    handleProfilePhone,
    handleUserCallback,
    sendProductCard,
};