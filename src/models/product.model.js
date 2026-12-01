const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const productSchema = new Schema({
    name: {type: String, required: true, unique: true},
    image: {type: String, required: true},
    description: {type: String, maxlength: 300},
    price: {type: Number, required: true, min: 0},
    category: {type: Schema.Types.ObjectId, ref: 'Category', required: true},
    quantity: {type: Number, required: true, min: 0},
    isactive: {type: Boolean, default: true},
}, {
    timestamps: true,
});

module.exports = mongoose.model("Product", productSchema);

