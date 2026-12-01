const moongoose = require("mongoose");
const Schema = moongoose.Schema;

const categorySchema = new Schema({
    _id: {type: Schema.Types.ObjectId, auto: true},
    name: {type: String, required: true, unique: true, minlength: 2, maxlength: 50},
    price: {type: Number, required: true, min: 0},
    description: {type: String, maxlength: 300},
    createdAt: {type: Date, default: Date.now},
    updatedAt: {type: Date, default: Date.now},
}, {timestamps: true})

module.exports = moongoose.model("Category", categorySchema);