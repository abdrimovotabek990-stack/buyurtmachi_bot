const Joi = require("joi");

const objectIdPattern = /^[0-9a-fA-F]{24}$/;
const orderStatuses = [
    "Yangi",
    "Tasdiqlandi",
    "Dastavkachiga biriktirildi",
    "Yo'lda",
    "Yetkazildi",
    "Bekor qilindi",
];

const addOrderSchema = Joi.object({
    userId: Joi.string().pattern(objectIdPattern).required(),
    location: Joi.alternatives()
        .try(
            Joi.string().trim().min(2).max(300),
            Joi.object({
                latitude: Joi.number().required(),
                longitude: Joi.number().required(),
                address: Joi.string().trim().max(300).optional().allow(""),
            })
        )
        .optional(),
});

const editOrderStatusSchema = Joi.object({
    status: Joi.string()
        .valid(...orderStatuses)
        .required(),
});

const assignCourierSchema = Joi.object({
    courierId: Joi.string().pattern(objectIdPattern).required(),
});

const orderIdParamSchema = Joi.object({
    id: Joi.string().pattern(objectIdPattern).required(),
});

module.exports = {
    addOrderSchema,
    editOrderStatusSchema,
    assignCourierSchema,
    orderIdParamSchema,
};