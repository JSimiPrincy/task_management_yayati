const express = require('express');
const {
    createTeam,
    getMyTeams,
    getTeamById,
    updateTeam,
    deleteTeam,
    addTeamMember,
    removeTeamMember,
    updateTeamMemberRole,
} = require('../controllers/teamController');
const { protect, checkTeamAdmin, checkTeamOwner } = require('../middleware/auth');
const {
    validateCreateTeam,
    validateUpdateTeam,
    validateAddRemoveMember,
} = require('../validators/teamValidator');

const router = express.Router();

router.route('/')
    .post(protect, validateCreateTeam, createTeam) // Create a new team
    .get(protect, getMyTeams); // Get teams current user belongs to

router.route('/:team_id')
    .get(protect, checkTeamAdmin, getTeamById) // Get team details (Admin/Owner)
    .put(protect, checkTeamAdmin, validateUpdateTeam, updateTeam) // Update team (Admin/Owner)
    .delete(protect, checkTeamOwner, deleteTeam); // Delete team (Owner only)

router.route('/:team_id/members')
    .post(protect, checkTeamAdmin, validateAddRemoveMember, addTeamMember); // Add member (Admin/Owner)

router.route('/:team_id/members/:user_id')
    .delete(protect, checkTeamAdmin, removeTeamMember); // Remove member (Admin/Owner)

router.route('/:team_id/members/:user_id/role')
    .put(protect, checkTeamAdmin, validateAddRemoveMember, updateTeamMemberRole); // Update member role (Admin/Owner)

module.exports = router;