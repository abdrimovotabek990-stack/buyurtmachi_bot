const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const courierSchema = new Schema({
    firstname: {type: String, required: true, minlength: 2, maxlength: 50},
    lastname: {type: String, minlength: 2, maxlength: 50},
    phoneNumber: {type: String, required: true, unique: true},
    telegramId: {type: String, unique: true, sparse: true},
    personalId: {type: String, required: true, unique: true, sparse: true},
    isConnected: {type: Boolean, default: false},
    isBlocked: {type: Boolean, default: false },
}, {
    timestamps: true,
}); 

module.exports = mongoose.model("Courier", courierSchema);