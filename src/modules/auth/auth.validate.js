const Joi = require("joi");

const loginSchema = Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(8).max(64).required(),
})

const ObjectIdSchema = Joi.object({
    id: Joi.string().hex().length(24)
})

module.exports = {
    loginSchema,
    ObjectIdSchema
}