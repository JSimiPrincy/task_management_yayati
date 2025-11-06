const redisClient = require('../config/redis');

const LEADERBOARD_KEY = 'leaderboard:completed_tasks';
const LEADERBOARD_TTL = 3600; // Cache for 1 hour (adjust as needed)

/**
 * Gets the leaderboard data from cache.
 * @returns {Promise<Array<Object>|null>} Cached leaderboard data or null if not found.
 */
const getLeaderboardFromCache = async () => {
    const cachedData = await redisClient.get(LEADERBOARD_KEY);
    return cachedData ? JSON.parse(cachedData) : null;
};

/**
 * Sets the leaderboard data in cache.
 * @param {Array<Object>} leaderboard - The leaderboard data to cache.
 */
const setLeaderboardInCache = async (leaderboard) => {
    await redisClient.setex(LEADERBOARD_KEY, LEADERBOARD_TTL, JSON.stringify(leaderboard));
};

/**
 * Invalidate the leaderboard cache.
 */
const invalidateLeaderboardCache = async () => {
    await redisClient.del(LEADERBOARD_KEY);
};

module.exports = {
    getLeaderboardFromCache,
    setLeaderboardInCache,
    invalidateLeaderboardCache,
};