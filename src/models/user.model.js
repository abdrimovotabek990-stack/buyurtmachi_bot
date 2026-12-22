const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const userSchema = new Schema({
    firstname: {type: String, required: true, minlength: 1, maxlength: 50},
    lastname: { type: String, maxlength: 50, trim: true },
    phoneNumber: {type: String, required: true, unique: true},
    telegramId: {type: String, unique: true},
    location: {
        latitude: { type: Number },
        longitude: { type: Number },
    },
    isBlocked: {type: Boolean, default: false },
    isRegister: {type: Boolean, default: false },
}, {
    timestamps: true,
});

module.exports = mongoose.model("User", userSchema);
