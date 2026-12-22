const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const orderSchema = new Schema({
    user: {type: Schema.Types.ObjectId, ref: 'User', required: true, index: true},
    items: [{
        product: {type: Schema.Types.ObjectId, ref: 'Product', required: true},
        name: {type: String},
        price: {type: Number, min: 0},
        quantity: {type: Number, required: true, min: 1},
        subtotal: {type: Number, min: 0},
    }],
    totalAmount: {type: Number, required: true, min: 0},
    location: {type: Schema.Types.Mixed, required: true},
    status: {
        type: String,
        enum: [
            "Yangi",
            "Tasdiqlandi",
            "Dastavkachiga biriktirildi",
            "Yo'lda",
            "Yetkazildi",
            "Bekor qilindi",
        ],
        default: "Yangi",
        index: true,
    },
    courier: {type: Schema.Types.ObjectId, ref: 'Courier', default: null, index: true},
    orderedAt: {type: Date, default: Date.now, index: true},
    paidAt: {type: Date, default: null},
    paymentReceipt: {
        fileId: {type: String},
        fileType: {type: String},
    },
    lastNotifiedStatus: {type: String, default: "Yangi"},
    lastReminderAt: {type: Date, default: null},
}, {
    timestamps: true,
});

module.exports = mongoose.model("Order", orderSchema);