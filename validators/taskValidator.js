const Joi = require('joi');
const mongoose = require('mongoose');

const createTaskSchema = Joi.object({
    title: Joi.string().trim().min(3).max(100).required(),
    description: Joi.string().trim().max(500).allow('').optional(),
    assigned_user_id: Joi.string().custom((value, helpers) => {
        if (!mongoose.Types.ObjectId.isValid(value)) {
            return helpers.error('any.invalid');
        }
        return value;
    }, 'MongoDB ObjectId').required(), // Ensure it's a valid ObjectId
    status: Joi.string().valid('pending', 'in-progress', 'completed').optional().default('pending'),
    priority: Joi.string().valid('low', 'medium', 'high').optional().default('medium'),
    due_date: Joi.date().iso().greater('now').optional().allow(null), // Date should be in ISO format and in the future
});

const updateTaskSchema = Joi.object({
    title: Joi.string().trim().min(3).max(100).optional(),
    description: Joi.string().trim().max(500).allow('').optional(),
    assigned_user_id: Joi.string().custom((value, helpers) => {
        if (!mongoose.Types.ObjectId.isValid(value)) {
            return helpers.error('any.invalid');
        }
        return value;
    }, 'MongoDB ObjectId').optional(),
    status: Joi.string().valid('pending', 'in-progress', 'completed').optional(),
    priority: Joi.string().valid('low', 'medium', 'high').optional(),
    due_date: Joi.date().iso().optional().allow(null),
    version: Joi.number().integer().min(1).optional() // For optimistic locking
});

const validateCreateTask = (req, res, next) => {
    const { error } = createTaskSchema.validate(req.body);
    if (error) {
        return res.status(400).json({ success: false, message: error.details[0].message });
    }
    next();
};

const validateUpdateTask = (req, res, next) => {
    const { error } = updateTaskSchema.validate(req.body);
    if (error) {
        return res.status(400).json({ success: false, message: error.details[0].message });
    }
    next();
};

module.exports = { validateCreateTask, validateUpdateTask };