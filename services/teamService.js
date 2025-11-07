const Team = require('../models/Team');
const User = require('../models/User'); // To update user's team list
const mongoose = require('mongoose');

/**
 * Creates a new team.
 * @param {string} creatorId - The ID of the user creating the team.
 * @param {Object} teamData - Team details (name, description).
 * @returns {Promise<Team>} The created team.
 */
const createTeam = async (creatorId, teamData) => {
    const newTeam = new Team({
        ...teamData,
        created_by: creatorId,
        members: [{ user: creatorId, role: 'owner' }] // Creator is the owner
    });
    await newTeam.save();

    // Add team reference to creator's user document
    await User.findByIdAndUpdate(creatorId, { $push: { teams: newTeam._id } });

    return newTeam;
};

/**
 * Gets a team by ID.
 * @param {string} teamId - The ID of the team.
 * @returns {Promise<Team|null>} The team document.
 */
const getTeamById = async (teamId) => {
    return await Team.findById(teamId).populate('members.user', 'name email');
};

/**
 * Gets all teams a user is a member of.
 * @param {string} userId - The ID of the user.
 * @returns {Promise<Array<Team>>} List of teams.
 */
const getTeamsByUserId = async (userId) => {
    return await Team.find({ 'members.user': userId });
};

/**
 * Updates a team's details.
 * @param {string} teamId - The ID of the team to update.
 * @param {Object} updateData - Data to update.
 * @returns {Promise<Team|null>} The updated team.
 */
const updateTeam = async (teamId, updateData) => {
    return await Team.findByIdAndUpdate(teamId, { $set: updateData }, { new: true, runValidators: true });
};

/**
 * Deletes a team.
 * @param {string} teamId - The ID of the team to delete.
 * @returns {Promise<Team|null>} The deleted team.
 */
const deleteTeam = async (teamId) => {
    // Optional: Also remove team reference from all member users
    const team = await Team.findById(teamId);
    if (team) {
        await User.updateMany(
            { _id: { $in: team.members.map(m => m.user) } },
            { $pull: { teams: team._id } }
        );
    }
    return await Team.findByIdAndDelete(teamId);
};

/**
 * Adds a member to a team.
 * @param {string} teamId - The team ID.
 * @param {string} userId - The user ID to add.
 * @param {string} role - The role of the new member.
 * @returns {Promise<Team|null>} The updated team.
 */
const addTeamMember = async (teamId, userId, role = 'member') => {
    const team = await Team.findById(teamId);
    if (!team) return null;

    // Check if user is already a member
    if (team.members.some(member => member.user.toString() === userId.toString())) {
        throw new Error('User is already a member of this team.');
    }

    team.members.push({ user: userId, role });
    await team.save();

    // Add team reference to the user's document
    await User.findByIdAndUpdate(userId, { $push: { teams: team._id } });

    return team;
};

/**
 * Removes a member from a team.
 * @param {string} teamId - The team ID.
 * @param {string} userId - The user ID to remove.
 * @returns {Promise<Team|null>} The updated team.
 */
const removeTeamMember = async (teamId, userId) => {
    const team = await Team.findById(teamId);
    if (!team) return null;

    // Ensure not removing the owner
    const owner = team.members.find(member => member.role === 'owner');
    if (owner && owner.user.toString() === userId.toString()) {
        throw new Error('Cannot remove the team owner.');
    }

    team.members = team.members.filter(member => member.user.toString() !== userId.toString());
    await team.save();

    // Remove team reference from the user's document
    await User.findByIdAndUpdate(userId, { $pull: { teams: team._id } });

    return team;
};

/**
 * Updates a member's role in a team.
 * @param {string} teamId - The team ID.
 * @param {string} userId - The user ID whose role to update.
 * @param {string} newRole - The new role ('admin', 'member').
 * @returns {Promise<Team|null>} The updated team.
 */
const updateTeamMemberRole = async (teamId, userId, newRole) => {
    const team = await Team.findById(teamId);
    if (!team) return null;

    const memberIndex = team.members.findIndex(member => member.user.toString() === userId.toString());
    if (memberIndex === -1) {
        throw new Error('User is not a member of this team.');
    }

    // Prevent changing owner role or setting to owner role
    if (team.members[memberIndex].role === 'owner' || newRole === 'owner') {
         throw new Error('Cannot modify owner role.');
    }

    team.members[memberIndex].role = newRole;
    await team.save();
    return team;
};


module.exports = {
    createTeam,
    getTeamById,
    getTeamsByUserId,
    updateTeam,
    deleteTeam,
    addTeamMember,
    removeTeamMember,
    updateTeamMemberRole,
};