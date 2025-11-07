const Task = require('../models/Task');
const { invalidateLeaderboardCache } = require('../cache/leaderboardCache');
const mongoose = require('mongoose'); // Added for types

/**
 * Creates a new task.
 * @param {Object} taskData - Data for the new task.
 * @returns {Promise<Task>} The created task.
 */
const createTask = async (taskData) => {
    const newTask = new Task(taskData);
    await newTask.save();
    return newTask;
};

/**
 * Fetches tasks based on filters and pagination for a specific user.
 * @param {string} userId - ID of the user whose tasks to fetch.
 * @param {Object} filters - Filter criteria (status, priority, dueDateBefore, dueDateAfter, team).
 * @param {Object} pagination - Pagination options (skip, limit).
 * @returns {Promise<{tasks: Array<Task>, totalTasks: number}>} Paginated tasks and total count.
 */
const getTasksByUserId = async (userId, filters, pagination) => {
    const query = { assigned_user_id: new mongoose.Types.ObjectId(userId) }; // Ensure assigned to this user

    if (filters.status) query.status = filters.status;
    if (filters.priority) query.priority = filters.priority;
    if (filters.dueDateBefore) query.due_date = { ...query.due_date, $lte: new Date(filters.dueDateBefore) };
    if (filters.dueDateAfter) query.due_date = { ...query.due_date, $gte: new Date(filters.dueDateAfter) };
    // NEW: Filter by team
    if (filters.team) query.team = new mongoose.Types.ObjectId(filters.team);


    const tasks = await Task.find(query)
                            .sort({ created_at: -1 })
                            .skip(pagination.skip)
                            .limit(pagination.limit)
                            .populate('assigned_user_id', 'name email') // Populate assigned user
                            .populate('team', 'name'); // Populate team name

    const totalTasks = await Task.countDocuments(query);

    return { tasks, totalTasks };
};

/**
 * Fetches a single task by its ID.
 * @param {string} taskId - The ID of the task.
 * @returns {Promise<Task|null>} The task or null if not found.
 */
const getTaskById = async (taskId) => {
    return await Task.findById(taskId)
                     .populate('assigned_user_id', 'name email')
                     .populate('team', 'name');
};

/**
 * Updates an existing task.
 * Implements optimistic locking if version is provided.
 * @param {string} taskId - The ID of the task to update.
 * @param {Object} updateData - Data to update the task with.
 * @param {number} [expectedVersion] - Optional: For optimistic locking.
 * @returns {Promise<Task|null>} The updated task or null if not found/optimistic lock failed.
 */
const updateTask = async (taskId, updateData, expectedVersion = null) => {
    let query = { _id: taskId };
    if (expectedVersion !== null) {
        query.version = expectedVersion;
    }

    // Always increment version even if no specific version provided, for simpler usage
    const updateObj = { $set: updateData, $inc: { version: 1 } };

    const updatedTask = await Task.findOneAndUpdate(
        query,
        updateObj,
        { new: true, runValidators: true }
    );

    // If status changes to 'completed', invalidate leaderboard cache
    if (updatedTask && updateData.status === 'completed') {
        invalidateLeaderboardCache();
    }

    return updatedTask;
};

/**
 * Deletes a task by its ID.
 * @param {string} taskId - The ID of the task to delete.
 * @returns {Promise<Task|null>} The deleted task or null if not found.
 */
const deleteTask = async (taskId) => {
    const deletedTask = await Task.findByIdAndDelete(taskId);
    if (deletedTask && deletedTask.status === 'completed') {
        invalidateLeaderboardCache(); // If a completed task is deleted, invalidate cache
    }
    return deletedTask;
};


module.exports = {
    createTask,
    getTasksByUserId,
    getTaskById,
    updateTask,
    deleteTask,
};