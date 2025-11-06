const express = require('express');
const { registerUser, loginUser, getUserProfile } = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const { validateRegisterUser, validateLoginUser } = require('../validators/userValidator');

const router = express.Router();

router.post('/register', validateRegisterUser, registerUser);
router.post('/login', validateLoginUser, loginUser);
router.get('/:user_id', protect, getUserProfile); // Protected route for user profile

module.exports = router;