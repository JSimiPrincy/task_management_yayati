const Comment = require('../models/Comment');
const Task = require('../models/Task'); // To ensure task exists and for ownership checks

/**
 * Creates a new comment for a task.
 * @param {string} taskId - The ID of the task.
 * @param {string} userId - The ID of the user creating the comment.
 * @param {string} content - The comment content.
 * @returns {Promise<Comment>} The created comment.
 */
const createComment = async (taskId, userId, content) => {
    // Optional: Check if task exists and user has access to it
    const task = await Task.findById(taskId);
    if (!task) {
        throw new Error('Task not found.');
    }
    // Further checks for team membership could be added here if needed

    const newComment = new Comment({
        task: taskId,
        user: userId,
        content: content,
    });
    await newComment.save();
    return newComment.populate('user', 'name email'); // Populate user info
};

/**
 * Gets all comments for a specific task.
 * @param {string} taskId - The ID of the task.
 * @returns {Promise<Array<Comment>>} A list of comments.
 */
const getCommentsByTaskId = async (taskId) => {
    return await Comment.find({ task: taskId })
        .populate('user', 'name email')
        .sort({ created_at: 1 });
};

/**
 * Gets a single comment by ID.
 * @param {string} commentId - The ID of the comment.
 * @returns {Promise<Comment|null>} The comment or null if not found.
 */
const getCommentById = async (commentId) => {
    return await Comment.findById(commentId).populate('user', 'name email');
};

/**
 * Updates a comment.
 * @param {string} commentId - The ID of the comment to update.
 * @param {string} userId - The ID of the user attempting to update.
 * @param {string} content - New content for the comment.
 * @returns {Promise<Comment|null>} The updated comment or null if not found/unauthorized.
 */
const updateComment = async (commentId, userId, content) => {
    const comment = await Comment.findById(commentId);
    if (!comment) return null;

    if (comment.user.toString() !== userId.toString()) {
        throw new Error('Unauthorized to update this comment.');
    }

    comment.content = content;
    await comment.save();
    return comment.populate('user', 'name email');
};

/**
 * Deletes a comment.
 * @param {string} commentId - The ID of the comment to delete.
 * @param {string} userId - The ID of the user attempting to delete.
 * @returns {Promise<Comment|null>} The deleted comment or null if not found/unauthorized.
 */
const deleteComment = async (commentId, userId) => {
    const comment = await Comment.findById(commentId);
    if (!comment) return null;

    // Only owner of the comment can delete. Team admins/task owner could also be allowed.
    if (comment.user.toString() !== userId.toString()) {
        throw new Error('Unauthorized to delete this comment.');
    }

    return await Comment.findByIdAndDelete(commentId);
};

module.exports = {
    createComment,
    getCommentsByTaskId,
    getCommentById,
    updateComment,
    deleteComment,
};