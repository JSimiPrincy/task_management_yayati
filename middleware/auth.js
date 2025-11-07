const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config/jwt');
const User = require('../models/User');
const Task = require('../models/Task');
const Team = require('../models/Team'); // NEW
const { sendErrorResponse } = require('../utils/response');
const mongoose = require('mongoose'); // Added for types

const protect = async (req, res, next) => {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            // Get token from header
            token = req.headers.authorization.split(' ')[1];

            // Verify token
            const decoded = jwt.verify(token, jwtSecret);

            // Attach user to the request, populate teams
            req.user = await User.findById(decoded.id).select('-password').populate('teams', 'name');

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

// Middleware to check if the assigned_user_id matches the authenticated user,
// OR if the task is a team task and the user is a member/admin of that team.
const checkTaskOwnershipOrTeamMembership = async (req, res, next) => {
    try {
        const taskId = req.params.task_id;
        const task = await Task.findById(taskId).populate('team', 'members'); // Populate team members

        if (!task) {
            return sendErrorResponse(res, 404, 'Task not found');
        }

        // 1. Check if the authenticated user is the assigned user
        if (task.assigned_user_id.toString() === req.user._id.toString()) {
            req.task = task;
            return next();
        }

        // 2. If it's a team task, check if the authenticated user is a member of that team
        if (task.team) {
            const userIsTeamMember = task.team.members.some(member => member.user.toString() === req.user._id.toString());
            if (userIsTeamMember) {
                req.task = task;
                return next();
            }
        }

        // If neither, then forbidden
        return sendErrorResponse(res, 403, 'Forbidden: You do not have access to this task.');
    } catch (error) {
        console.error(error);
        sendErrorResponse(res, 500, 'Server error during task access check');
    }
};

// Middleware to check if a user is an owner or admin of a team
const checkTeamAdmin = async (req, res, next) => {
    try {
        const teamId = req.params.team_id; // Assuming team_id is in params
        if (!mongoose.Types.ObjectId.isValid(teamId)) {
            return sendErrorResponse(res, 400, 'Invalid Team ID');
        }

        const team = await Team.findById(teamId);
        if (!team) {
            return sendErrorResponse(res, 404, 'Team not found');
        }

        const member = team.members.find(m => m.user.toString() === req.user._id.toString());

        if (!member) {
            return sendErrorResponse(res, 403, 'Forbidden: You are not a member of this team.');
        }

        if (member.role === 'owner' || member.role === 'admin') {
            req.team = team; // Attach team to request
            return next();
        }

        return sendErrorResponse(res, 403, 'Forbidden: You must be a team owner or admin.');

    } catch (error) {
        console.error(error);
        sendErrorResponse(res, 500, 'Server error during team admin check');
    }
};

// Middleware to check if a user is the owner of a team
const checkTeamOwner = async (req, res, next) => {
    try {
        const teamId = req.params.team_id;
        if (!mongoose.Types.ObjectId.isValid(teamId)) {
            return sendErrorResponse(res, 400, 'Invalid Team ID');
        }

        const team = await Team.findById(teamId);
        if (!team) {
            return sendErrorResponse(res, 404, 'Team not found');
        }

        const owner = team.members.find(m => m.user.toString() === req.user._id.toString() && m.role === 'owner');

        if (!owner) {
            return sendErrorResponse(res, 403, 'Forbidden: You must be the team owner.');
        }

        req.team = team;
        next();

    } catch (error) {
        console.error(error);
        sendErrorResponse(res, 500, 'Server error during team owner check');
    }
};


module.exports = {
    protect,
    checkTaskOwnershipOrTeamMembership, // Renamed from checkTaskOwnership
    checkTeamAdmin, // New
    checkTeamOwner, // New
};