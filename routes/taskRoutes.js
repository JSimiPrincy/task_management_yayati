const express = require('express');
const {
    createTask,
    getTasks,
    getTaskById,
    updateTask,
    deleteTask,
} = require('../controllers/taskController');
const { protect, checkTaskOwnershipOrTeamMembership } = require('../middleware/auth'); // Updated middleware
const { validateCreateTask, validateUpdateTask } = require('../validators/taskValidator');

const router = express.Router();

// All task routes are protected and require authentication
router.route('/')
    .post(protect, validateCreateTask, createTask) // Create a new task
    .get(protect, getTasks); // Get all tasks for the authenticated user

router.route('/:task_id')
    .get(protect, checkTaskOwnershipOrTeamMembership, getTaskById)    // Get a single task (must own or be team member)
    .put(protect, checkTaskOwnershipOrTeamMembership, validateUpdateTask, updateTask) // Update a task (must own or be team member)
    .delete(protect, checkTaskOwnershipOrTeamMembership, deleteTask); // Delete a task (must own or be team member)

module.exports = router;