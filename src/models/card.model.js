const moongoose = require("mongoose");
const Schema = moongoose.Schema;

const cardSchema = new Schema({
    cardNumber: {type: String, required: true, unique: true},
    cardName: {type: String, required: true, unique: true, minlength: 2, maxlength: 50},
})

module.exports = moongoose.model("Card", cardSchema);