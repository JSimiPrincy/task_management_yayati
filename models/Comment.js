const mongoose = require('mongoose');

const CommentSchema = new mongoose.Schema({
    task: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Task',
        required: true,
        index: true,
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    content: {
        type: String,
        required: true,
        trim: true,
        maxlength: 1000,
    },
    created_at: {
        type: Date,
        default: Date.now,
    },
    updated_at: {
        type: Date,
        default: Date.now,
    },
});

CommentSchema.pre('save', function(next) {
    this.updated_at = Date.now();
    next();
});

// Virtual for comment_id
CommentSchema.virtual('comment_id').get(function() {
    return this._id.toHexString();
});

CommentSchema.set('toJSON', { virtuals: true });
CommentSchema.set('toObject', { virtuals: true });


module.exports = mongoose.model('Comment', CommentSchema);