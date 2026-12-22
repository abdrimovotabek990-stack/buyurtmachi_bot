const phoneKeyboard = () => ({
    reply_markup: {
        keyboard: [[{ text: "📱 Raqamni yuborish", request_contact: true }]],
        resize_keyboard: true,
        one_time_keyboard: true,
    },
});

const userMainKeyboard = () => ({
    reply_markup: {
        keyboard: [
            ["🛒 Buyurtma berish", "👤 Profil"],
            ["🛍 Savatdagilar", "📜 Buyurtmalar tarixi"],
        ],
        resize_keyboard: true,
    },
});

const userProfileKeyboard = () => ({
    reply_markup: {
        keyboard: [
            ["✏️ Ism-familiyani o'zgartirish", "📱 Telefonni yangilash"],
            ["📍 Lokatsiyani yangilash", "🔙 Orqaga"],
        ],
        resize_keyboard: true,
    },
});

const locationKeyboard = (hasSavedLocation = false) => {
    const rows = [[{ text: "📍 Joylashuvni yuborish", request_location: true }]];
    if (hasSavedLocation) {
        rows.push(["📌 Saqlangan lokatsiyani tanlash"]);
    }
    rows.push(["🔙 Orqaga"]);

    return {
        reply_markup: {
            keyboard: rows,
            resize_keyboard: true,
        },
    };
};

const categoriesKeyboard = (categories = []) => {
    const rows = [];
    for (let i = 0; i < categories.length; i += 2) {
        const row = [categories[i].name];
        if (categories[i + 1]) row.push(categories[i + 1].name);
        rows.push(row);
    }
    rows.push(["🛍 Savatdagilar", "🔙 Orqaga"]);

    return {
        reply_markup: {
            keyboard: rows,
            resize_keyboard: true,
        },
    };
};

const productInlineKeyboard = (productId) => ({
    reply_markup: {
        inline_keyboard: [
            [{ text: "🛒 Savatga qo'shish", callback_data: `cart_add:${productId}` }],
        ],
    },
});

const cartInlineKeyboard = (items = []) => {
    const rows = items.map((item) => {
        const prodId = item.product?._id || item.product;
        const name = item.product?.name || "Mahsulot";
        return [
            { text: "➖", callback_data: `cart_dec:${prodId}` },
            { text: `${name} (${item.quantity})`, callback_data: "noop" },
            { text: "➕", callback_data: `cart_inc:${prodId}` },
            { text: "❌", callback_data: `cart_del:${prodId}` },
        ];
    });

    if (items.length > 0) {
        rows.push([
            { text: "🧹 Tozalash", callback_data: "cart_clear" },
            { text: "✅ Buyurtma berish", callback_data: "order_checkout" },
        ]);
    }

    return {
        reply_markup: { inline_keyboard: rows },
    };
};

const paymentActionKeyboard = (orderId) => ({
    reply_markup: {
        inline_keyboard: [
            [{ text: "💳 To'lov qilish", callback_data: `pay_order:${orderId}` }],
            [{ text: "❌ Buyurtmani bekor qilish", callback_data: `order_cancel:${orderId}` }],
        ],
    },
});

const courierMainKeyboard = () => ({
    reply_markup: {
        keyboard: [
            ["🚚 Mening buyurtmalarim", "📜 Yetkazilgan buyurtmalar"],
            ["📱 Raqamni qayta bog'lash"],
        ],
        resize_keyboard: true,
    },
});

const courierOrderInlineKeyboard = (orderId, status) => {
    const buttons = [];

    if (status === "Dastavkachiga biriktirildi") {
        buttons.push([{ text: "🛵 Yo'lda", callback_data: `courier_status:${orderId}:Yo'lda` }]);
    } else if (status === "Yo'lda") {
        buttons.push([{ text: "✔️ Yetkazildi", callback_data: `courier_status:${orderId}:Yetkazildi` }]);
    }

    return {
        reply_markup: { inline_keyboard: buttons },
    };
};

const adminPanelKeyboard = () => ({
    reply_markup: {
        keyboard: [["dashboard", "kanal"], ["🔙 Orqaga"]],
        resize_keyboard: true,
    },
});

const productCarouselKeyboard = (
    productId,
    categoryId,
    index,
    total,
    imageIndex = 0,
    imageTotal = 1
) => {
    const prevIdx = index > 0 ? index - 1 : total - 1;
    const nextIdx = index < total - 1 ? index + 1 : 0;

    const inline_keyboard = [];

    // Agar mahsulotda 2–5 ta rasm bo'lsa: raqamli rasm tugmalari (mahsulot tugmalari bilan adashmasligi uchun)
    if (imageTotal > 1) {
        const photoButtons = Array.from({ length: imageTotal }, (_, imgIdx) => {
            const isActive = imgIdx === imageIndex;
            return {
                text: isActive ? `• ${imgIdx + 1} •` : `${imgIdx + 1}`,
                callback_data: isActive ? "noop" : `prod_img:${categoryId}:${index}:${imgIdx}`,
            };
        });
        inline_keyboard.push(photoButtons);
    }

    // Asosiy tugma — to'liq kenglikda (matn kesilmaydi)
    inline_keyboard.push([
        { text: "🛒 Savatga qo'shish", callback_data: `cart_add:${productId}` },
    ]);

    // Mahsulotlarni almashtirish tugmalari — aniq yozuv bilan
    if (total > 1) {
        inline_keyboard.push([
            { text: "⬅️ Oldingi", callback_data: `cat_page:${categoryId}:${prevIdx}` },
            { text: "Keyingi ➡️", callback_data: `cat_page:${categoryId}:${nextIdx}` },
        ]);
    }

    return {
        reply_markup: {
            inline_keyboard,
        },
    };
};

module.exports = {
    phoneKeyboard,
    userMainKeyboard,
    userProfileKeyboard,
    locationKeyboard,
    categoriesKeyboard,
    productInlineKeyboard,
    cartInlineKeyboard,
    paymentActionKeyboard,
    courierMainKeyboard,
    courierOrderInlineKeyboard,
    adminPanelKeyboard,
    productCarouselKeyboard,
};