const express = require('express');
const {
    createTask,
    getTasks,
    getTaskById,
    updateTask,
    deleteTask,
} = require('../controllers/taskController');
const { protect, checkTaskOwnership } = require('../middleware/auth');
const { validateCreateTask, validateUpdateTask } = require('../validators/taskValidator');

const router = express.Router();

// All task routes are protected and require authentication
router.route('/')
    .post(protect, validateCreateTask, createTask) // Create a new task
    .get(protect, getTasks); // Get all tasks for the authenticated user

router.route('/:task_id')
    .get(protect, checkTaskOwnership, getTaskById)    // Get a single task (must own)
    .put(protect, checkTaskOwnership, validateUpdateTask, updateTask) // Update a task (must own)
    .delete(protect, checkTaskOwnership, deleteTask); // Delete a task (must own)

module.exports = router;