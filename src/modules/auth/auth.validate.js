const Joi = require("joi");

export const registerSchema = Joi.object({
    name: Joi.string().min(2).max(50).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(8).max(64).required(),
})
export const loginSchema = Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(8).max(64).required(),
})

export const updateProfilSchema = Joi.object({
    newName: Joi.string().min(2).max(50).required(),
    newEmail: Joi.string().email(),
}).or('newName', 'newEmail');

export const changePasswordSchema = Joi.object({
    currentPassword: Joi.string().min(8).max(64).required(),
    newPassword: Joi.string().min(8).max(64).required(),
})


export const ObjectIdSchema = Joi.object({
    id: Joi.string().hex().length(24)
})