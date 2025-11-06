const User = require('../models/User');
const jwt = require('jsonwebtoken');
const { jwtSecret, jwtExpiresIn } = require('../config/jwt');
const { sendSuccessResponse, sendErrorResponse } = require('../utils/response');

// Helper to generate JWT
const generateToken = (id) => {
    return jwt.sign({ id }, jwtSecret, { expiresIn: jwtExpiresIn });
};

// @desc    Register new user
// @route   POST /api/users/register
// @access  Public
const registerUser = async (req, res) => {
    const { name, email, password } = req.body;

    try {
        let user = await User.findOne({ email });

        if (user) {
            return sendErrorResponse(res, 400, 'User already exists');
        }

        user = new User({ name, email, password });
        await user.save();

        const token = generateToken(user._id);

        sendSuccessResponse(res, 201, 'User registered successfully', {
            user_id: user.user_id,
            name: user.name,
            email: user.email,
            registration_date: user.registration_date,
            token,
        });
    } catch (error) {
        console.error(error);
        sendErrorResponse(res, 500, 'Server error');
    }
};

// @desc    Authenticate user & get token
// @route   POST /api/users/login
// @access  Public
const loginUser = async (req, res) => {
    const { email, password } = req.body;

    try {
        const user = await User.findOne({ email });

        if (!user) {
            return sendErrorResponse(res, 401, 'Invalid credentials');
        }

        const isMatch = await user.comparePassword(password);

        if (!isMatch) {
            return sendErrorResponse(res, 401, 'Invalid credentials');
        }

        const token = generateToken(user._id);

        sendSuccessResponse(res, 200, 'Login successful', {
            user_id: user.user_id,
            name: user.name,
            email: user.email,
            token,
        });
    } catch (error) {
        console.error(error);
        sendErrorResponse(res, 500, 'Server error');
    }
};

// @desc    Get user profile
// @route   GET /api/users/:user_id
// @access  Private
const getUserProfile = async (req, res) => {
    // req.user is populated by the protect middleware
    // We also check if the requested user_id matches the authenticated user's ID
    if (req.params.user_id !== req.user.user_id) {
        return sendErrorResponse(res, 403, 'Forbidden: You can only view your own profile');
    }

    sendSuccessResponse(res, 200, 'User profile fetched successfully', {
        user_id: req.user.user_id,
        name: req.user.name,
        email: req.user.email,
        registration_date: req.user.registration_date,
    });
};

module.exports = {
    registerUser,
    loginUser,
    getUserProfile,
};