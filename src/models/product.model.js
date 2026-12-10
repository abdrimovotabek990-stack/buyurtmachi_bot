const mongoose = require("mongoose");
const Schema = mongoose.Schema;


const imageSchema = new Schema({
    url: { type: String, required: true },
    filename: { type: String, required: true },
    mimetype: { type: String, required: true },
    size: { type: Number, required: true }
}, { _id: false });


const productSchema = new Schema({
    title: { type: String, required: true, trim: true, unique: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: {type: String,required: true, maxlength: 300},
    price: {type: Number, required: true, min: 0},
    category: {type: Schema.Types.ObjectId, ref: 'Category', required: true, index: true},
    quantity: {type: Number, required: true, min: 0},
    isActive: {type: Boolean, default: true},
    images: 
    {type: [imageSchema], 
        default: [],
        validator:(arr) => Array.isArray(arr) && arr.length <= 5
    },
}, {
    timestamps: true,
});


// Ommaviy ro'yxat 
productSchema.index({ status: 1, createdAt: -1 });

// Matn bo'yicha qidiruv 
productSchema.index({ title: "text", description: "text" });

module.exports = mongoose.model("Product", productSchema);

