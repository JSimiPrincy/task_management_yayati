const express = require('express');
const { getUserTaskSummary, getLeaderboardByCompletedTasks } = require('../controllers/analyticsController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Analytics routes are protected
router.get('/users/:user_id/summary', protect, getUserTaskSummary);
router.get('/leaderboard/completed-tasks', protect, getLeaderboardByCompletedTasks); // Can be public if desired

module.exports = router;