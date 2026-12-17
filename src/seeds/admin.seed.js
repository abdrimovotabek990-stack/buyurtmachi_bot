const dotenv = require("dotenv");
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const Admin = require("../models/admin.model.js");

dotenv.config();

const seedAdmin = async () => {
    try {
        const { MONGODB_URI, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_TELEGRAM_ID } = process.env;

        if (!MONGODB_URI) {
            throw new Error("MONGODB_URI .env faylida topilmadi");
        }

        if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
            throw new Error("ADMIN_NAME, ADMIN_EMAIL va ADMIN_PASSWORD .env faylida kiritilishi shart");
        }

        await mongoose.connect(MONGODB_URI);
        console.log("MongoDB ga ulandi");

        const normalizedEmail = ADMIN_EMAIL.trim().toLowerCase();
        const existingAdmin = await Admin.findOne({ email: normalizedEmail });

        if (existingAdmin) {
            console.log(`Admin allaqachon mavjud: ${normalizedEmail}`);
            return;
        }

        const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 12);

        const adminData = {
            name: ADMIN_NAME.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            role: "ADMIN",
        };

        if (ADMIN_TELEGRAM_ID) {
            adminData.telegramId = String(ADMIN_TELEGRAM_ID).trim();
        }

        await Admin.create(adminData);

        console.log(`Admin muvaffaqiyatli yaratildi: ${normalizedEmail}`);
    } catch (error) {
        console.error("Admin yaratishda xatolik:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

seedAdmin();