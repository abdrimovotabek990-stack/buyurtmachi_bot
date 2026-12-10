const Joi = require("joi");

const objectId = Joi.string().hex().length(24);

const createProductSchema = Joi.object({
    title: Joi.string().trim().min(2).max(200).required(),
    description: Joi.string().trim().min(5).max(2000).required(),
    price: Joi.number().min(0).required(),
    categoryId: objectId.required(),
    quantity: Joi.number().integer().min(0).default(0),
    isActive: Joi.boolean().default(true),
    im
});

const updateProductSchema = Joi.object({
    title: Joi.string().trim().min(2).max(200),
    description: Joi.string().trim().min(5).max(2000),
    price: Joi.number().min(0),
    categoryId: objectId,
    quantity: Joi.number().integer().min(0),
    isActive: Joi.boolean(),
    removeImages: Joi.alternatives().try(
        Joi.array().items(Joi.string()),
        Joi.string()
    ),
});

module.exports = {
    createProductSchema,
    updateProductSchema,
};