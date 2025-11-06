const { sendErrorResponse } = require('../utils/response');

const errorHandler = (err, req, res, next) => {
    console.error(err.stack); // Log the error stack for debugging

    // Handle Mongoose specific errors
    if (err.name === 'ValidationError') {
        return sendErrorResponse(res, 400, err.message);
    }
    if (err.name === 'CastError') {
        return sendErrorResponse(res, 400, `Invalid ID: ${err.value}`);
    }
    if (err.code === 11000) { // Duplicate key error
        const field = Object.keys(err.keyValue)[0];
        return sendErrorResponse(res, 400, `Duplicate field value: ${field}`);
    }

    // Generic server error
    sendErrorResponse(res, 500, 'Internal Server Error');
};

module.exports = errorHandler;