const mongoose = require("mongoose");
const Schema = mongoose.Schema;


const imageSchema = new Schema({
    url: { type: String, required: true },
    filename: { type: String, required: true },
    mimetype: { type: String, required: true },
    size: { type: Number, required: true }
}, { _id: false });


const productSchema = new Schema({
    name: {type: String, required: true, unique: true},
    image: {type: imageSchema, required: true},
    description: {type: String, maxlength: 300},
    price: {type: Number, required: true, min: 0},
    category: {type: Schema.Types.ObjectId, ref: 'Category', required: true},
    quantity: {type: Number, required: true, min: 0},
    isactive: {type: Boolean, default: true},
}, {
    timestamps: true,
});


// Ommaviy ro'yxat 
productSchema.index({ status: 1, createdAt: -1 });

// Matn bo'yicha qidiruv 
productSchema.index({ title: "text", description: "text" });

module.exports = mongoose.model("Product", productSchema);

