const userModel = require("../models/user.model");
const courierModel = require("../models/courier.model");
const { clearState } = require("./state");
const {
    phoneKeyboard,
    userMainKeyboard,
    courierMainKeyboard,
} = require("./keyboards");

const normalizePhone = (phone = "") => String(phone).replace(/\D/g, "");

const findCourierByPhone = async (rawPhone) => {
    const clean = normalizePhone(rawPhone);
    if (!clean) return null;

    const couriers = await courierModel.find({}).lean();
    return (
        couriers.find((c) => {
            const dbPhone = normalizePhone(c.phoneNumber || c.phone);
            return dbPhone && (dbPhone === clean || dbPhone.endsWith(clean) || clean.endsWith(dbPhone));
        }) || null
    );
};

const handleStart = async (bot, msg) => {
    const chatId = msg.chat.id;
    const telegramId = String(msg.from.id);
    clearState(telegramId);

    const courier = await courierModel.findOne({ telegramId }).lean();
    if (courier) {
        if (courier.isBlocked) {
            return bot.sendMessage(chatId, "Bloklangansiz, botni qayta ishlatmoqchi bo'lsangiz adminga yozing");
        }
        return bot.sendMessage(
            chatId,
            `Assalomu alaykum, ${courier.firstname || "Dastavkachi"}! Dastavkachi paneli:`,
            courierMainKeyboard()
        );
    }

    const existingUser = await userModel.findOne({ telegramId }).lean();
    if (existingUser?.isBlocked) {
        return bot.sendMessage(chatId, "Bloklangansiz, Botni ishlata olmaysiz");
    }

    return bot.sendMessage(
        chatId,
        "Assalomu alaykum! Davom etish uchun telefon raqamingizni yuboring:",
        phoneKeyboard()
    );
};

const handleCourierCommand = async (bot, msg) => {
    const chatId = msg.chat.id;
    const telegramId = String(msg.from.id);
    clearState(telegramId);

    const courier = await courierModel.findOne({ telegramId }).lean();
    if (courier) {
        if (courier.isBlocked) {
            return bot.sendMessage(chatId, "Bloklangansiz, botni qayta ishlatmoqchi bo'lsangiz adminga yozing");
        }
        return bot.sendMessage(
            chatId,
            `Dastavkachi paneli (${courier.firstname || ""}):`,
            courierMainKeyboard()
        );
    }

    return bot.sendMessage(
        chatId,
        "Dastavkachi sifatida ulanish uchun bazadagi telefon raqamingiz kontaktini yuboring:",
        phoneKeyboard()
    );
};

const handleContact = async (bot, msg) => {
    const chatId = msg.chat.id;
    const contact = msg.contact;
    if (!contact?.phone_number) return;

    const telegramId = String(msg.from.id);
    const phoneNumber = contact.phone_number;
    clearState(telegramId);

    const courier = await findCourierByPhone(phoneNumber);
    if (courier) {
        if (courier.isBlocked) {
            return bot.sendMessage(chatId, "Siz dastavkachi sifatida bloklangansiz.");
        }

        await courierModel.findByIdAndUpdate(courier._id, {
            telegramId,
            isConnected: true,
        });

        return bot.sendMessage(
            chatId,
            `Tabriklaymiz, ${courier.firstname || "Dastavkachi"}! Siz dastavkachi sifatida ulandingiz.`,
            courierMainKeyboard()
        );
    }

    let user = await userModel.findOne({ telegramId });
    if (user?.isBlocked) {
        return bot.sendMessage(chatId, "Siz botdan foydalana olmaysiz");
    }

    const firstName = (contact.first_name || msg.from.first_name || "Mijoz").trim();
    const rawLastName = (contact.last_name || msg.from.last_name || "").trim();

    if (!user) {
        user = await userModel.create({
            firstname: firstName,
            ...(rawLastName ? { lastname: rawLastName } : {}),
            phoneNumber,
            telegramId,
            isBlocked: false,
            isRegister: true,
        });
    } else {
        user.phoneNumber = phoneNumber;
        user.isRegister = true;
        if (rawLastName && !user.lastname) {
            user.lastname = rawLastName;
        }
        await user.save();
    }

    return bot.sendMessage(
        chatId,
        "Muvaffaqiyatli ro'yxatdan o'tdingiz! Asosiy menyu:",
        userMainKeyboard()
    );
};

module.exports = {
    handleStart,
    handleCourierCommand,
    handleContact,
};