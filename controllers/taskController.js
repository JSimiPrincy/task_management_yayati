const taskService = require('../services/taskService');
const { getPagination, buildPaginationResponse } = require('../utils/pagination');
const { sendSuccessResponse, sendErrorResponse } = require('../utils/response');

// @desc    Create a new task
// @route   POST /api/tasks
// @access  Private
const createTask = async (req, res) => {
    const { title, description, assigned_user_id, status, priority, due_date } = req.body;

    // Ensure the task is assigned to the authenticated user
    if (assigned_user_id !== req.user.user_id) {
        return sendErrorResponse(res, 403, 'Forbidden: Tasks can only be assigned to the authenticated user.');
    }

    try {
        const newTask = await taskService.createTask({
            title, description, assigned_user_id, status, priority, due_date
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
    const userId = req.user.user_id; // Get user ID from authenticated request
    const { status, priority, dueDateBefore, dueDateAfter } = req.query;
    const { page, limit, skip } = getPagination(req.query);

    const filters = { status, priority, dueDateBefore, dueDateAfter };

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

// @desc    Get a single task by ID for the authenticated user
// @route   GET /api/tasks/:task_id
// @access  Private
const getTaskById = async (req, res) => {
    // req.task is populated by checkTaskOwnership middleware
    sendSuccessResponse(res, 200, 'Task fetched successfully', req.task.toJSON());
};

// @desc    Update a task by ID for the authenticated user
// @route   PUT /api/tasks/:task_id
// @access  Private
const updateTask = async (req, res) => {
    const taskId = req.params.task_id;
    const { assigned_user_id, version, ...updateData } = req.body; // Prevent updating assigned_user_id via PUT for current user

    // Prevent changing assigned_user_id if present in body (unless it's the current user's ID)
    if (assigned_user_id && assigned_user_id !== req.user.user_id) {
        return sendErrorResponse(res, 403, 'Forbidden: You cannot reassign tasks to other users.');
    }

    // `req.task` is set by `checkTaskOwnership` middleware
    if (!req.task) { // Should not happen if middleware is correctly placed
        return sendErrorResponse(res, 404, 'Task not found');
    }

    try {
        const updatedTask = await taskService.updateTask(taskId, updateData, version || req.task.version);

        if (!updatedTask) {
            // This could mean the task wasn't found (already handled by middleware)
            // or optimistic locking failed.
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

// @desc    Delete a task by ID for the authenticated user
// @route   DELETE /api/tasks/:task_id
// @access  Private
const deleteTask = async (req, res) => {
    const taskId = req.params.task_id;
    // `req.task` is set by `checkTaskOwnership` middleware
    if (!req.task) { // Should not happen if middleware is correctly placed
        return sendErrorResponse(res, 404, 'Task not found');
    }

    try {
        const deletedTask = await taskService.deleteTask(taskId);

        if (!deletedTask) {
            return sendErrorResponse(res, 404, 'Task not found');
        }
        sendSuccessResponse(res, 204, 'Task deleted successfully'); // 204 No Content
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