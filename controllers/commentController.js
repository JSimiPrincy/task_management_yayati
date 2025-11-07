const commentService = require('../services/commentService');
const { sendSuccessResponse, sendErrorResponse } = require('../utils/response');
const Task = require('../models/Task'); // To check task existence

// @desc    Add a comment to a task
// @route   POST /api/tasks/:task_id/comments
// @access  Private (Task owner/team member access via middleware)
const addCommentToTask = async (req, res) => {
    const taskId = req.params.task_id;
    const userId = req.user._id;
    const { content } = req.body;

    // req.task should be populated by checkTaskOwnershipOrTeamMembership middleware
    if (!req.task) {
        return sendErrorResponse(res, 404, 'Task not found or access denied');
    }

    try {
        const comment = await commentService.createComment(taskId, userId, content);
        sendSuccessResponse(res, 201, 'Comment added successfully', comment.toJSON());
    } catch (error) {
        console.error(error);
        if (error.message.includes('Task not found')) {
            return sendErrorResponse(res, 404, error.message);
        }
        sendErrorResponse(res, 500, 'Server error adding comment');
    }
};

// @desc    Get all comments for a task
// @route   GET /api/tasks/:task_id/comments
// @access  Private (Task owner/team member access via middleware)
const getTaskComments = async (req, res) => {
    const taskId = req.params.task_id;

    // req.task should be populated by checkTaskOwnershipOrTeamMembership middleware
    if (!req.task) {
        return sendErrorResponse(res, 404, 'Task not found or access denied');
    }

    try {
        const comments = await commentService.getCommentsByTaskId(taskId);
        sendSuccessResponse(res, 200, 'Comments fetched successfully', comments.map(comment => comment.toJSON()));
    } catch (error) {
        console.error(error);
        sendErrorResponse(res, 500, 'Server error fetching comments');
    }
};

// @desc    Update a comment
// @route   PUT /api/comments/:comment_id
// @access  Private (Comment owner only)
const updateComment = async (req, res) => {
    const commentId = req.params.comment_id;
    const userId = req.user._id;
    const { content } = req.body;

    try {
        const updatedComment = await commentService.updateComment(commentId, userId, content);
        if (!updatedComment) {
            return sendErrorResponse(res, 404, 'Comment not found');
        }
        sendSuccessResponse(res, 200, 'Comment updated successfully', updatedComment.toJSON());
    } catch (error) {
        console.error(error);
        if (error.message.includes('Unauthorized')) {
            return sendErrorResponse(res, 403, error.message);
        }
        sendErrorResponse(res, 500, 'Server error updating comment');
    }
};

// @desc    Delete a comment
// @route   DELETE /api/comments/:comment_id
// @access  Private (Comment owner only)
const deleteComment = async (req, res) => {
    const commentId = req.params.comment_id;
    const userId = req.user._id;

    try {
        const deletedComment = await commentService.deleteComment(commentId, userId);
        if (!deletedComment) {
            return sendErrorResponse(res, 404, 'Comment not found');
        }
        sendSuccessResponse(res, 204, 'Comment deleted successfully');
    } catch (error) {
        console.error(error);
        if (error.message.includes('Unauthorized')) {
            return sendErrorResponse(res, 403, error.message);
        }
        sendErrorResponse(res, 500, 'Server error deleting comment');
    }
};

module.exports = {
    addCommentToTask,
    getTaskComments,
    updateComment,
    deleteComment,
};