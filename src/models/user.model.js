const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const userSchema = new Schema({
    name: {type: String, required: true, minlength: 2, maxlength: 50},
    phoneNumber: {type: String, required: true, unique: true},
    telegramId: {type: String, required: true, unique: true},
    username: {type: String, unique: true},
    isBlocked: {type: Boolean, default: false },
    blockReason: {type: String, maxlength: 300},
    blockedAt: {type: Date, index: true} ,
    blockedBy: {type: Schema.Types.ObjectId, ref: 'Users', index: true},
}, {
    timestamps: true,
});

module.exports = mongoose.model("User", userSchema);