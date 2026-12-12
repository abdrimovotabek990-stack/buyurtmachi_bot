const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const userSchema = new Schema({
    firstname: {type: String, required: true, minlength: 2, maxlength: 50},
    lastname: {type: String, minlength: 2, maxlength: 50},
    phoneNumber: {type: String, required: true, unique: true},
    telegramId: {type: String, unique: true},
    location: {type: String, maxlength: 100},
    isBlocked: {type: Boolean, default: false },
    isRegister: {type: Boolean, default: false },
}, {
    timestamps: true,
});

module.exports = mongoose.model("User", userSchema);
