const Task = require('../models/Task');
const User = require('../models/User');
const mongoose = require('mongoose');
const { getLeaderboardFromCache, setLeaderboardInCache } = require('../cache/leaderboardCache');

const LEADERBOARD_LIMIT = 10; // Top 10 users

/**
 * Gets a summary of tasks for a specific user.
 * @param {string} userId - The ID of the user.
 * @returns {Promise<Object>} An object containing task counts by status and overdue tasks.
 */
const getUserTaskSummary = async (userId) => {
    const pipeline = [
        { $match: { assigned_user_id: new mongoose.Types.ObjectId(userId) } },
        {
            $facet: {
                totalTasks: [{ $count: "count" }],
                pendingTasks: [{ $match: { status: 'pending' } }, { $count: "count" }],
                inProgressTasks: [{ $match: { status: 'in-progress' } }, { $count: "count" }],
                completedTasks: [{ $match: { status: 'completed' } }, { $count: "count" }],
                overdueTasks: [{ $match: { due_date: { $lt: new Date() }, status: { $ne: 'completed' } } }, { $count: "count" }],
            }
        },
        {
            $project: {
                total_tasks: { $ifNull: [{ $arrayElemAt: ["$totalTasks.count", 0] }, 0] },
                pending_tasks: { $ifNull: [{ $arrayElemAt: ["$pendingTasks.count", 0] }, 0] },
                in_progress_tasks: { $ifNull: [{ $arrayElemAt: ["$inProgressTasks.count", 0] }, 0] },
                completed_tasks: { $ifNull: [{ $arrayElemAt: ["$completedTasks.count", 0] }, 0] },
                overdue_tasks: { $ifNull: [{ $arrayElemAt: ["$overdueTasks.count", 0] }, 0] },
            }
        }
    ];

    const result = await Task.aggregate(pipeline);
    return result.length > 0 ? result[0] : {
        total_tasks: 0,
        pending_tasks: 0,
        in_progress_tasks: 0,
        completed_tasks: 0,
        overdue_tasks: 0,
    };
};

/**
 * Gets the top users by completed tasks (leaderboard).
 * Fetches from cache first, then from DB if not found, and caches the result.
 * @returns {Promise<Array<Object>>} A list of users with their completed task counts.
 */
const getLeaderboardByCompletedTasks = async () => {
    const cachedLeaderboard = await getLeaderboardFromCache();
    if (cachedLeaderboard) {
        return cachedLeaderboard;
    }

    const pipeline = [
        { $match: { status: 'completed' } },
        {
            $group: {
                _id: "$assigned_user_id",
                completed_tasks: { $sum: 1 }
            }
        },
        { $sort: { completed_tasks: -1 } },
        { $limit: LEADERBOARD_LIMIT },
        {
            $lookup: {
                from: 'users', // The collection name for User model
                localField: '_id',
                foreignField: '_id',
                as: 'userInfo'
            }
        },
        { $unwind: '$userInfo' },
        {
            $project: {
                _id: 0,
                user_id: "$_id",
                name: "$userInfo.name",
                completed_tasks: 1
            }
        }
    ];

    const leaderboard = await Task.aggregate(pipeline);
    await setLeaderboardInCache(leaderboard); // Cache the result

    return leaderboard;
};

module.exports = {
    getUserTaskSummary,
    getLeaderboardByCompletedTasks,
};