const taskService = require('../services/taskService');
const Team = require('../models/Team'); // New import to check team membership
const User = require('../models/User'); // New import to check if assigned_user exists
const { getPagination, buildPaginationResponse } = require('../utils/pagination');
const { sendSuccessResponse, sendErrorResponse } = require('../utils/response');
const mongoose = require('mongoose'); // For ObjectId comparisons

// @desc    Create a new task
// @route   POST /api/tasks
// @access  Private
const createTask = async (req, res) => {
    const { title, description, assigned_user_id, team, status, priority, due_date } = req.body;
    const creatorId = req.user._id;

    try {
        // --- NEW VALIDATION LOGIC ---

        // 1. Check if assigned_user_id exists
        const assignedUser = await User.findById(assigned_user_id);
        if (!assignedUser) {
            return sendErrorResponse(res, 400, 'Assigned user does not exist.');
        }

        let teamObjectId = null;
        if (team) {
            if (!mongoose.Types.ObjectId.isValid(team)) {
                return sendErrorResponse(res, 400, 'Invalid Team ID provided.');
            }
            teamObjectId = new mongoose.Types.ObjectId(team);

            // 2. If team is provided, verify creator is a member/admin of that team
            const targetTeam = await Team.findById(teamObjectId);
            if (!targetTeam) {
                return sendErrorResponse(res, 404, 'Team not found.');
            }
            const creatorIsTeamMember = targetTeam.members.some(member => member.user.toString() === creatorId.toString());
            if (!creatorIsTeamMember) {
                return sendErrorResponse(res, 403, 'Forbidden: You are not a member of the specified team.');
            }

            // 3. If team is provided, verify assigned_user_id is a member of that team
            const assignedUserIsTeamMember = targetTeam.members.some(member => member.user.toString() === assigned_user_id.toString());
            if (!assignedUserIsTeamMember) {
                return sendErrorResponse(res, 400, 'Assigned user is not a member of the specified team.');
            }
        } else {
            // If no team is specified, task must be assigned to the creator (personal task)
            if (assigned_user_id.toString() !== creatorId.toString()) {
                return sendErrorResponse(res, 403, 'Forbidden: Personal tasks can only be assigned to yourself.');
            }
        }

        // --- END NEW VALIDATION LOGIC ---

        const newTask = await taskService.createTask({
            title, description, assigned_user_id, team: teamObjectId, status, priority, due_date
        });
        sendSuccessResponse(res, 201, 'Task created successfully', newTask.toJSON());
    } catch (error) {
        console.error(error);
        sendErrorResponse(res, 500, 'Server error creating task');
    }
};

// @desc    Get all tasks for the authenticated user with filtering and pagination
// @route   GET /api/tasks
// @access  Private
const getTasks = async (req, res) => {
    const userId = req.user._id; // Get user ID from authenticated request
    const { status, priority, dueDateBefore, dueDateAfter, team } = req.query; // NEW: Added team filter
    const { page, limit, skip } = getPagination(req.query);

    const filters = { status, priority, dueDateBefore, dueDateAfter, team };

    try {
        const { tasks, totalTasks } = await taskService.getTasksByUserId(userId, filters, { skip, limit });
        const pagination = buildPaginationResponse(totalTasks, page, limit);

        sendSuccessResponse(res, 200, 'Tasks fetched successfully', {
            tasks: tasks.map(task => task.toJSON()),
            pagination,
        });
    } catch (error) {
        console.error(error);
        sendErrorResponse(res, 500, 'Server error fetching tasks');
    }
};

// @desc    Get a single task by ID for the authenticated user/team member
// @route   GET /api/tasks/:task_id
// @access  Private
const getTaskById = async (req, res) => {
    // req.task is populated by checkTaskOwnershipOrTeamMembership middleware
    sendSuccessResponse(res, 200, 'Task fetched successfully', req.task.toJSON());
};

// @desc    Update a task by ID for the authenticated user/team member
// @route   PUT /api/tasks/:task_id
// @access  Private
const updateTask = async (req, res) => {
    const taskId = req.params.task_id;
    const { assigned_user_id, team, version, ...updateData } = req.body;

    // `req.task` is set by `checkTaskOwnershipOrTeamMembership` middleware
    if (!req.task) {
        return sendErrorResponse(res, 404, 'Task not found');
    }

    // --- NEW VALIDATION LOGIC for Updates ---

    // Prevent changing the task's team if it's already assigned
    if (req.task.team && team && req.task.team.toString() !== team.toString()) {
        return sendErrorResponse(res, 403, 'Forbidden: Cannot change a task\'s assigned team.');
    }
    // Prevent assigning a team to a personal task or vice-versa
    if ((req.task.team && !team) || (!req.task.team && team)) {
         return sendErrorResponse(res, 403, 'Forbidden: Cannot change a task\'s team assignment type (personal/team).');
    }

    if (assigned_user_id) {
        if (!mongoose.Types.ObjectId.isValid(assigned_user_id)) {
            return sendErrorResponse(res, 400, 'Invalid Assigned User ID provided.');
        }

        // Check if assigned_user_id exists
        const newAssignedUser = await User.findById(assigned_user_id);
        if (!newAssignedUser) {
            return sendErrorResponse(res, 400, 'New assigned user does not exist.');
        }

        // If it's a team task, new assigned user must be in that team
        if (req.task.team) {
            const teamObject = await Team.findById(req.task.team); // Fetch team details
            if (!teamObject) { // Should not happen if task.team is valid
                 return sendErrorResponse(res, 500, 'Associated team not found.');
            }
            const newAssignedUserIsTeamMember = teamObject.members.some(member => member.user.toString() === assigned_user_id.toString());
            if (!newAssignedUserIsTeamMember) {
                return sendErrorResponse(res, 400, 'New assigned user is not a member of the task\'s team.');
            }
        } else {
            // If it's a personal task, only the assigned user can update it to themselves
            if (assigned_user_id.toString() !== req.user._id.toString()) {
                return sendErrorResponse(res, 403, 'Forbidden: Personal tasks can only be reassigned to yourself.');
            }
        }
    }

    // --- END NEW VALIDATION LOGIC for Updates ---

    try {
        const updatedTask = await taskService.updateTask(taskId, { ...updateData, assigned_user_id }, version || req.task.version);

        if (!updatedTask) {
            if (version && version !== req.task.version) {
                 return sendErrorResponse(res, 409, 'Conflict: Task has been updated by another user. Please refresh and try again.');
            }
            return sendErrorResponse(res, 404, 'Task not found');
        }
        sendSuccessResponse(res, 200, 'Task updated successfully', updatedTask.toJSON());
    } catch (error) {
        console.error(error);
        sendErrorResponse(res, 500, 'Server error updating task');
    }
};

// @desc    Delete a task by ID for the authenticated user/team member
// @route   DELETE /api/tasks/:task_id
// @access  Private
const deleteTask = async (req, res) => {
    const taskId = req.params.task_id;
    // `req.task` is set by `checkTaskOwnershipOrTeamMembership` middleware
    if (!req.task) {
        return sendErrorResponse(res, 404, 'Task not found');
    }

    // Further authorization: only the original creator or team owner/admin can delete?
    // For now, `checkTaskOwnershipOrTeamMembership` ensures they can *access*.
    // If you want stricter deletion, add another middleware or check here.
    // Example: if (req.task.created_by.toString() !== req.user._id.toString() && !userIsTeamAdmin) { ... }

    try {
        const deletedTask = await taskService.deleteTask(taskId);

        if (!deletedTask) {
            return sendErrorResponse(res, 404, 'Task not found');
        }
        sendSuccessResponse(res, 204, 'Task deleted successfully');
    } catch (error) {
        console.error(error);
        sendErrorResponse(res, 500, 'Server error deleting task');
    }
};

module.exports = {
    createTask,
    getTasks,
    getTaskById,
    updateTask,
    deleteTask,
};