/**
 * Sends a successful API response.
 * @param {object} res - Express response object.
 * @param {number} statusCode - HTTP status code.
 * @param {string} message - A descriptive message.
 * @param {object} data - The actual data payload to send.
 */
const sendSuccessResponse = (res, statusCode, message, data = {}) => {
    res.status(statusCode).json({
        success: true,
        message,
        data,
    });
};

/**
 * Sends an error API response.
 * @param {object} res - Express response object.
 * @param {number} statusCode - HTTP status code.
 * @param {string} message - A descriptive error message.
 * @param {Array} errors - Optional array of specific error details.
 */
const sendErrorResponse = (res, statusCode, message, errors = []) => {
    res.status(statusCode).json({
        success: false,
        message,
        errors: errors.length > 0 ? errors : [message], // Default to message if no specific errors
    });
};

module.exports = { sendSuccessResponse, sendErrorResponse };