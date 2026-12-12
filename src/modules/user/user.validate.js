const Joi = require("joi");

const telegramIdSchema = Joi.object({
    telegramId: Joi.string().trim().required()
});



const blockUserSchema = Joi.object({
    reason: Joi.string().trim().min(3).max(300).optional(),
});

module.exports = {
    telegramIdSchema,
    blockUserSchema,
};