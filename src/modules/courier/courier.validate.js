const Joi = require("joi");

const objectIdPattern = /^[0-9a-fA-F]{24}$/;

const addCourierSchema = Joi.object({
    firstname: Joi.string().trim().min(2).max(50).required().messages(),
    lastname: Joi.string().trim().min(2).max(50).optional().allow("").messages(),
    phoneNumber: Joi.string()
        .trim()
        .pattern(/^\+?[0-9]{9,15}$/)
        .required()
        .messages(),
    personalId: Joi.string().trim().min(3).max(50).required().messages({
    }),
})

const editCourierSchema = Joi.object({
    firstname: Joi.string().trim().min(2).max(50).optional(),
    lastname: Joi.string().trim().min(2).max(50).optional().allow(""),
    phoneNumber: Joi.string()
        .trim()
        .pattern(/^\+?[0-9]{9,15}$/)
        .optional()
        .messages({
        }),
    personalId: Joi.string().trim().min(3).max(50).optional(),
}).min(1).messages()

const courierIdParamSchema = Joi.object({
    id: Joi.string().pattern(objectIdPattern).required().messages()
})

module.exports = {
    addCourierSchema,
    editCourierSchema,
    courierIdParamSchema,
}