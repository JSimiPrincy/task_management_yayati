const mongoose = require('mongoose');

const TaskSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true,
        maxlength: 100,
    },
    description: {
        type: String,
        trim: true,
        maxlength: 500,
    },
    // NEW: tasks can now also be associated with a team
    team: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Team',
        required: false, // Make it optional for personal tasks, or required for team tasks
        index: true
    },
    assigned_user_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true, // Index for efficient lookup
    },
    status: {
        type: String,
        enum: ['pending', 'in-progress', 'completed'],
        default: 'pending',
        index: true, // Index for filtering
    },
    priority: {
        type: String,
        enum: ['low', 'medium', 'high'],
        default: 'medium',
        index: true, // Index for filtering
    },
    due_date: {
        type: Date,
        index: true, // Index for filtering
    },
    created_at: {
        type: Date,
        default: Date.now,
    },
    version: {
        type: Number,
        default: 1
    }
});

// Virtual for task_id to match requirements
TaskSchema.virtual('task_id').get(function() {
    return this._id.toHexString();
});

// Ensure virtuals are included in toJSON output
TaskSchema.set('toJSON', { virtuals: true });
TaskSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Task', TaskSchema);