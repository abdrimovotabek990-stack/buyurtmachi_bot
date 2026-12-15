const Joi = require("joi");

const objectIdPattern = /^[0-9a-fA-F]{24}$/;

const addToCartSchema = Joi.object({
    userId: Joi.string().pattern(objectIdPattern).required(),
    productId: Joi.string().pattern(objectIdPattern).required(),
    quantity: Joi.number().integer().min(1).default(1),
});

const updateCartItemSchema = Joi.object({
    quantity: Joi.number().integer().min(1).required(),
});

const userIdParamSchema = Joi.object({
    userId: Joi.string().pattern(objectIdPattern).required(),
});

const cartItemParamsSchema = Joi.object({
    userId: Joi.string().pattern(objectIdPattern).required(),
    itemId: Joi.string().pattern(objectIdPattern).required(),
});

module.exports = {
    addToCartSchema,
    updateCartItemSchema,
    userIdParamSchema,
    cartItemParamsSchema,
};