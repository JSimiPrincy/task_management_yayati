const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config/jwt');
const User = require('../models/User');
const Task = require('../models/Task'); // <--- ADD THIS LINE
const { sendErrorResponse } = require('../utils/response');

const protect = async (req, res, next) => {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            // Get token from header
            token = req.headers.authorization.split(' ')[1];

            // Verify token
            const decoded = jwt.verify(token, jwtSecret);

            // Attach user to the request
            // Only select _id and email to avoid sending password hash
            req.user = await User.findById(decoded.id).select('-password');

            if (!req.user) {
                return sendErrorResponse(res, 401, 'Not authorized, user not found');
            }

            next();
        } catch (error) {
            console.error(error);
            return sendErrorResponse(res, 401, 'Not authorized, token failed');
        }
    }

    if (!token) {
        return sendErrorResponse(res, 401, 'Not authorized, no token');
    }
};

// Middleware to check if the assigned_user_id matches the authenticated user
const checkTaskOwnership = async (req, res, next) => {
    try {
        const taskId = req.params.task_id;
        const task = await Task.findById(taskId);

        if (!task) {
            return sendErrorResponse(res, 404, 'Task not found');
        }

        if (task.assigned_user_id.toString() !== req.user._id.toString()) {
            return sendErrorResponse(res, 403, 'Forbidden: You do not own this task');
        }

        req.task = task; // Attach task to request for further processing
        next();
    } catch (error) {
        console.error(error);
        sendErrorResponse(res, 500, 'Server error during ownership check');
    }
};

module.exports = { protect, checkTaskOwnership };