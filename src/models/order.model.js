const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const orderSchema = new Schema({
    userId: {type: Schema.Types.ObjectId, ref: 'User', required: true, index: true},
    products: [{
        productId: {type: Schema.Types.ObjectId, ref: 'Product', required: true},
        quantity: {type: Number, required: true, min: 1},
    }],
    price: {type: Number, required: true, min: 0},
    location: {type: String, required: true, maxlength: 300},
    isdelivered: {type: Boolean, default: false},
    courierId: {type: Schema.Types.ObjectId, ref: 'Courier', index: true},
    sana: {type: Date, default: Date.now, index: true},
}, {
    timestamps: true,
});

module.exports = mongoose.model("Order", orderSchema);