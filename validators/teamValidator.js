const Joi = require('joi');
const mongoose = require('mongoose');

const createTeamSchema = Joi.object({
    name: Joi.string().trim().min(3).max(100).required(),
    description: Joi.string().trim().max(500).allow('').optional(),
});

const updateTeamSchema = Joi.object({
    name: Joi.string().trim().min(3).max(100).optional(),
    description: Joi.string().trim().max(500).allow('').optional(),
});

const addRemoveMemberSchema = Joi.object({
    userId: Joi.string().custom((value, helpers) => {
        if (!mongoose.Types.ObjectId.isValid(value)) {
            return helpers.error('any.invalid');
        }
        return value;
    }, 'MongoDB ObjectId').required(),
    role: Joi.string().valid('admin', 'member').optional().default('member') // Owner role is for creator only
});

const validateCreateTeam = (req, res, next) => {
    const { error } = createTeamSchema.validate(req.body);
    if (error) {
        return res.status(400).json({ success: false, message: error.details[0].message });
    }
    next();
};

const validateUpdateTeam = (req, res, next) => {
    const { error } = updateTeamSchema.validate(req.body);
    if (error) {
        return res.status(400).json({ success: false, message: error.details[0].message });
    }
    next();
};

const validateAddRemoveMember = (req, res, next) => {
    const { error } = addRemoveMemberSchema.validate(req.body);
    if (error) {
        return res.status(400).json({ success: false, message: error.details[0].message });
    }
    next();
};

module.exports = {
    validateCreateTeam,
    validateUpdateTeam,
    validateAddRemoveMember,
};