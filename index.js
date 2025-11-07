const express = require('express');
const dotenv = require('dotenv');
const connectDB = require('./config/database');
require('./config/redis'); // Just require to establish connection
const errorHandler = require('./middleware/errorHandler');

// Load env vars
dotenv.config();

// Connect to database
connectDB();

const app = express();

// Body parser middleware to handle JSON requests
app.use(express.json());

// Import routes
const userRoutes = require('./routes/userRoutes');
const taskRoutes = require('./routes/taskRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const teamRoutes = require('./routes/teamRoutes'); // NEW
const commentRoutes = require('./routes/commentRoutes'); // NEW

// Mount routes
app.use('/api/users', userRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/teams', teamRoutes); // NEW
app.use('/api', commentRoutes); // NEW - mounting comments directly at /api/comments or /api/tasks/:task_id/comments

// Catch-all for undefined routes
app.use((req, res, next) => {
    res.status(404).json({ success: false, message: 'API endpoint not found' });
});

// Centralized error handling middleware
app.use(errorHandler);

const PORT = process.env.PORT || 3000;

const server = app.listen(
    PORT,
    console.log(`Server running on port ${PORT}`)
);

// Handle unhandled promise rejections
process.on('unhandledRejection', (err, promise) => {
    console.error(`Error: ${err.message}`);
    // Close server & exit process
    server.close(() => process.exit(1));
});