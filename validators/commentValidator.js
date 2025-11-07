const Joi = require('joi');

const createCommentSchema = Joi.object({
    content: Joi.string().trim().min(1).max(1000).required(),
});

const updateCommentSchema = Joi.object({
    content: Joi.string().trim().min(1).max(1000).optional(),
});

const validateCreateComment = (req, res, next) => {
    const { error } = createCommentSchema.validate(req.body);
    if (error) {
        return res.status(400).json({ success: false, message: error.details[0].message });
    }
    next();
};

const validateUpdateComment = (req, res, next) => {
    const { error } = updateCommentSchema.validate(req.body);
    if (error) {
        return res.status(400).json({ success: false, message: error.details[0].message });
    }
    next();
};

module.exports = {
    validateCreateComment,
    validateUpdateComment,
};