const Redis = require('ioredis');
require('dotenv').config();

const redisClient = new Redis({
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
});

redisClient.on('connect', () => {
    console.log('Redis Connected...');
});

redisClient.on('error', (err) => {
    console.error('Redis Error:', err);
});

module.exports = redisClient;