const Joi = require("joi");

export const loginSchema = Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(8).max(64).required(),
})

export const ObjectIdSchema = Joi.object({
    id: Joi.string().hex().length(24)
})