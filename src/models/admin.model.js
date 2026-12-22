const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const adminSchema = new Schema({
    name: {type: String, trim: true},
    username: {type: String, unique: true, sparse: true},
    email: {type: String, required: true, unique: true},
    password: {type: String, required: true, minlength: 6},
    role: {type: String, default: "ADMIN"},
    telegramId: {type: String, unique: true, sparse: true},
    tokenVersion: {type: Number, default: 0},
}, {
    timestamps: true,
});

module.exports = mongoose.model("Admin", adminSchema);