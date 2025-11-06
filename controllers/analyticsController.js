const analyticsService = require('../services/analyticsService');
const { sendSuccessResponse, sendErrorResponse } = require('../utils/response');

// @desc    Get task summary for a specific user
// @route   GET /api/analytics/users/:user_id/summary
// @access  Private
const getUserTaskSummary = async (req, res) => {
    const userId = req.params.user_id;

    // Ensure the requested user_id matches the authenticated user's ID
    if (userId !== req.user.user_id) {
        return sendErrorResponse(res, 403, 'Forbidden: You can only view your own task summary.');
    }

    try {
        const summary = await analyticsService.getUserTaskSummary(userId);
        sendSuccessResponse(res, 200, 'User task summary fetched successfully', summary);
    } catch (error) {
        console.error(error);
        sendErrorResponse(res, 500, 'Server error fetching user task summary');
    }
};

// @desc    Get top users by completed tasks (leaderboard)
// @route   GET /api/analytics/leaderboard/completed-tasks
// @access  Private (or Public, depending on whether you want leaderboard visible to unauthenticated users)
const getLeaderboardByCompletedTasks = async (req, res) => {
    try {
        const leaderboard = await analyticsService.getLeaderboardByCompletedTasks();
        sendSuccessResponse(res, 200, 'Leaderboard fetched successfully', { leaderboard });
    } catch (error) {
        console.error(error);
        sendErrorResponse(res, 500, 'Server error fetching leaderboard');
    }
};

module.exports = {
    getUserTaskSummary,
    getLeaderboardByCompletedTasks,
};