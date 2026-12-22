const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const categorySchema = new Schema({
    name: {type: String, required: true, unique: true, minlength: 2, maxlength: 50},
    slug: {type: String, unique: true, sparse: true, lowercase: true, trim: true},
}, {timestamps: true})


const Category = mongoose.model("Category", categorySchema);
module.exports = Category;