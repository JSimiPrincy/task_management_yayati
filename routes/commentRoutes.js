const express = require('express');
const {
    addCommentToTask,
    getTaskComments,
    updateComment,
    deleteComment,
} = require('../controllers/commentController');
const { protect, checkTaskOwnershipOrTeamMembership } = require('../middleware/auth');
const { validateCreateComment, validateUpdateComment } = require('../validators/commentValidator');

const router = express.Router();

// Routes for comments on a specific task
router.route('/tasks/:task_id/comments')
    .post(protect, checkTaskOwnershipOrTeamMembership, validateCreateComment, addCommentToTask) // Add comment
    .get(protect, checkTaskOwnershipOrTeamMembership, getTaskComments); // Get comments

// Routes for individual comments (update/delete)
router.route('/comments/:comment_id')
    .put(protect, validateUpdateComment, updateComment) // Update comment (comment owner)
    .delete(protect, deleteComment); // Delete comment (comment owner)

module.exports = router;