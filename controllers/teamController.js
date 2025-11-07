const teamService = require('../services/teamService');
const { sendSuccessResponse, sendErrorResponse } = require('../utils/response');
const mongoose = require('mongoose'); // For ObjectId validation

// @desc    Create a new team
// @route   POST /api/teams
// @access  Private
const createTeam = async (req, res) => {
    const { name, description } = req.body;
    const creatorId = req.user._id;

    try {
        const team = await teamService.createTeam(creatorId, { name, description });
        sendSuccessResponse(res, 201, 'Team created successfully', team.toJSON());
    } catch (error) {
        console.error(error);
        if (error.code === 11000) { // Duplicate key error
            return sendErrorResponse(res, 400, 'Team name already exists.');
        }
        sendErrorResponse(res, 500, 'Server error creating team');
    }
};

// @desc    Get all teams a user belongs to
// @route   GET /api/teams
// @access  Private
const getMyTeams = async (req, res) => {
    try {
        const teams = await teamService.getTeamsByUserId(req.user._id);
        sendSuccessResponse(res, 200, 'Teams fetched successfully', teams.map(team => team.toJSON()));
    } catch (error) {
        console.error(error);
        sendErrorResponse(res, 500, 'Server error fetching teams');
    }
};

// @desc    Get team by ID
// @route   GET /api/teams/:team_id
// @access  Private (Team Members Only)
const getTeamById = async (req, res) => {
    // req.team is populated by checkTeamAdmin/checkTeamOwner middleware
    // If we want members to view, we need a separate checkTeamMember middleware.
    // For now, let's assume it's protected by checkTeamAdmin, so they must be an admin/owner to view full details.
    if (!req.team) {
        return sendErrorResponse(res, 404, 'Team not found or unauthorized access');
    }

    sendSuccessResponse(res, 200, 'Team fetched successfully', req.team.toJSON());
};


// @desc    Update team details
// @route   PUT /api/teams/:team_id
// @access  Private (Team Owner/Admin Only)
const updateTeam = async (req, res) => {
    const teamId = req.params.team_id;
    const { name, description } = req.body;

    // req.team is populated by checkTeamAdmin middleware
    if (!req.team) {
        return sendErrorResponse(res, 404, 'Team not found or unauthorized access');
    }

    try {
        const updatedTeam = await teamService.updateTeam(teamId, { name, description });
        sendSuccessResponse(res, 200, 'Team updated successfully', updatedTeam.toJSON());
    } catch (error) {
        console.error(error);
        if (error.code === 11000) { // Duplicate key error
            return sendErrorResponse(res, 400, 'Team name already exists.');
        }
        sendErrorResponse(res, 500, 'Server error updating team');
    }
};

// @desc    Delete a team
// @route   DELETE /api/teams/:team_id
// @access  Private (Team Owner Only)
const deleteTeam = async (req, res) => {
    const teamId = req.params.team_id;

    // req.team is populated by checkTeamOwner middleware
    if (!req.team) {
        return sendErrorResponse(res, 404, 'Team not found or unauthorized access');
    }

    try {
        const deletedTeam = await teamService.deleteTeam(teamId);
        if (!deletedTeam) {
            return sendErrorResponse(res, 404, 'Team not found');
        }
        sendSuccessResponse(res, 204, 'Team deleted successfully');
    } catch (error) {
        console.error(error);
        sendErrorResponse(res, 500, 'Server error deleting team');
    }
};

// @desc    Add member to a team
// @route   POST /api/teams/:team_id/members
// @access  Private (Team Owner/Admin Only)
const addTeamMember = async (req, res) => {
    const teamId = req.params.team_id;
    const { userId, role } = req.body;

    // req.team is populated by checkTeamAdmin middleware
    if (!req.team) {
        return sendErrorResponse(res, 404, 'Team not found or unauthorized access');
    }

    if (userId === req.user._id.toString()) {
        return sendErrorResponse(res, 400, 'You are already a member/owner of this team.');
    }
     if (!mongoose.Types.ObjectId.isValid(userId)) {
        return sendErrorResponse(res, 400, 'Invalid User ID provided.');
    }

    try {
        const updatedTeam = await teamService.addTeamMember(teamId, userId, role);
        sendSuccessResponse(res, 200, 'Member added successfully', updatedTeam.toJSON());
    } catch (error) {
        console.error(error);
        if (error.message.includes('already a member')) {
            return sendErrorResponse(res, 400, error.message);
        }
        sendErrorResponse(res, 500, 'Server error adding member');
    }
};

// @desc    Remove member from a team
// @route   DELETE /api/teams/:team_id/members/:user_id
// @access  Private (Team Owner/Admin Only)
const removeTeamMember = async (req, res) => {
    const teamId = req.params.team_id;
    const userIdToRemove = req.params.user_id;

    // req.team is populated by checkTeamAdmin middleware
    if (!req.team) {
        return sendErrorResponse(res, 404, 'Team not found or unauthorized access');
    }
    if (!mongoose.Types.ObjectId.isValid(userIdToRemove)) {
        return sendErrorResponse(res, 400, 'Invalid User ID provided.');
    }

    // A user cannot remove themselves if they are the owner
    const memberRole = req.team.members.find(m => m.user.toString() === userIdToRemove)?.role;
    if (memberRole === 'owner' && userIdToRemove === req.user._id.toString()) {
        return sendErrorResponse(res, 403, 'Team owner cannot remove themselves. Delete the team instead.');
    }

    try {
        const updatedTeam = await teamService.removeTeamMember(teamId, userIdToRemove);
        if (!updatedTeam) {
            return sendErrorResponse(res, 404, 'Team not found or user not a member');
        }
        sendSuccessResponse(res, 200, 'Member removed successfully', updatedTeam.toJSON());
    } catch (error) {
        console.error(error);
        if (error.message.includes('Cannot remove the team owner')) {
            return sendErrorResponse(res, 403, error.message);
        }
        sendErrorResponse(res, 500, 'Server error removing member');
    }
};

// @desc    Update member role in a team
// @route   PUT /api/teams/:team_id/members/:user_id/role
// @access  Private (Team Owner/Admin Only)
const updateTeamMemberRole = async (req, res) => {
    const teamId = req.params.team_id;
    const userIdToUpdate = req.params.user_id;
    const { role } = req.body; // New role: 'admin' or 'member'

    // req.team is populated by checkTeamAdmin middleware
    if (!req.team) {
        return sendErrorResponse(res, 404, 'Team not found or unauthorized access');
    }
    if (!mongoose.Types.ObjectId.isValid(userIdToUpdate)) {
        return sendErrorResponse(res, 400, 'Invalid User ID provided.');
    }
    if (!['admin', 'member'].includes(role)) {
        return sendErrorResponse(res, 400, 'Invalid role. Must be "admin" or "member".');
    }

    try {
        const updatedTeam = await teamService.updateTeamMemberRole(teamId, userIdToUpdate, role);
        if (!updatedTeam) {
            return sendErrorResponse(res, 404, 'Team not found or user not a member');
        }
        sendSuccessResponse(res, 200, 'Member role updated successfully', updatedTeam.toJSON());
    } catch (error) {
        console.error(error);
        if (error.message.includes('not a member') || error.message.includes('Cannot modify owner role')) {
            return sendErrorResponse(res, 400, error.message);
        }
        sendErrorResponse(res, 500, 'Server error updating member role');
    }
};


module.exports = {
    createTeam,
    getMyTeams,
    getTeamById,
    updateTeam,
    deleteTeam,
    addTeamMember,
    removeTeamMember,
    updateTeamMemberRole,
};