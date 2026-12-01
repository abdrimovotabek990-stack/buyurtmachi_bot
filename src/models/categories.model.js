const { default: mongoose } = require("mongoose");
const Schema = mongoose.Schema;

const categorySchema = new Schema({
    name: {type: String, required: true, unique: true, minlength: 2, maxlength: 50},
}, {timestamps: true})

module.exports = mongoose.model("Category", categorySchema);