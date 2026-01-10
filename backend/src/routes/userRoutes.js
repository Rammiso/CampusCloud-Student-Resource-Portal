/**
 * User Routes
 * 
 * This module defines user management API endpoints
 * Implements cloud-native user management patterns:
 * - Profile management
 * - Admin user operations
 * - Access logging and audit trails
 */

import express from 'express';
import { 
  getUserById, 
  updateUser, 
  deleteUser, 
  getAllUsers, 
  searchUsers, 
  updateUserRole 
} from '../services/userService.js';
import { 
  getUserAccessLogs,
  getSystemAccessLogs,
  getAccessAnalytics
} from '../services/accessLogService.js';
import { 
  authenticate, 
  requireAdmin,
  requireUser,
  rateLimit 
} from '../middleware/auth.js';
import { 
  validateUserUpdate,
  validatePagination
} from '../middleware/validation.js';
import { logger } from '../middleware/logging.js';

const router = express.Router();

/**
 * @route   PUT /api/users/profile
 * @desc    Update current user's profile
 * @access  Private
 */
router.put('/profile',
  authenticate,
  requireUser,
  validateUserUpdate,
  async (req, res) => {
    try {
      const updatedUser = await updateUser(req.user.userId, req.body);

      logger.info('User profile updated', {
        userId: req.user.userId,
        updatedFields: Object.keys(req.body)
      });

      res.json({
        success: true,
        message: 'Profile updated successfully',
        data: { user: updatedUser }
      });

    } catch (error) {
      logger.error('Profile update failed', error, {
        userId: req.user?.userId
      });

      res.status(500).json({
        success: false,
        message: 'Failed to update profile',
        code: 'PROFILE_UPDATE_ERROR'
      });
    }
  }
);

/**
 * @route   GET /api/users/activity
 * @desc    Get current user's activity logs
 * @access  Private
 */
router.get('/activity',
  authenticate,
  requireUser,
  validatePagination,
  async (req, res) => {
    try {
      const options = {
        limit: parseInt(req.query.limit) || 50,
        lastEvaluatedKey: req.query.lastEvaluatedKey || null,
        startDate: req.query.startDate || null,
        endDate: req.query.endDate || null,
        action: req.query.action || null
      };

      const result = await getUserAccessLogs(req.user.userId, options);

      res.json({
        success: true,
        data: {
          logs: result.logs,
          pagination: {
            hasMore: result.hasMore,
            lastEvaluatedKey: result.lastEvaluatedKey,
            limit: options.limit
          }
        }
      });

    } catch (error) {
      logger.error('Failed to get user activity', error, {
        userId: req.user?.userId
      });

      res.status(500).json({
        success: false,
        message: 'Failed to get activity logs',
        code: 'GET_ACTIVITY_ERROR'
      });
    }
  }
);

// Admin-only Routes

/**
 * @route   GET /api/users/admin/all
 * @desc    Get all users (admin only)
 * @access  Admin
 */
router.get('/admin/all',
  authenticate,
  requireAdmin,
  validatePagination,
  async (req, res) => {
    try {
      const options = {
        limit: parseInt(req.query.limit) || 50,
        lastEvaluatedKey: req.query.lastEvaluatedKey || null
      };

      const result = await getAllUsers(options);

      res.json({
        success: true,
        data: {
          users: result.users,
          pagination: {
            hasMore: result.hasMore,
            lastEvaluatedKey: result.lastEvaluatedKey,
            limit: options.limit
          }
        }
      });

    } catch (error) {
      logger.error('Failed to get all users', error, {
        adminId: req.user?.userId
      });

      res.status(500).json({
        success: false,
        message: 'Failed to get users',
        code: 'GET_USERS_ERROR'
      });
    }
  }
);

/**
 * @route   GET /api/users/admin/search
 * @desc    Search users by email or student ID (admin only)
 * @access  Admin
 */
router.get('/admin/search',
  authenticate,
  requireAdmin,
  async (req, res) => {
    try {
      const { q: searchTerm } = req.query;

      if (!searchTerm || searchTerm.length < 2) {
        return res.status(400).json({
          success: false,
          message: 'Search term must be at least 2 characters long',
          code: 'INVALID_SEARCH_TERM'
        });
      }

      const users = await searchUsers(searchTerm);

      res.json({
        success: true,
        data: {
          query: searchTerm,
          users,
          count: users.length
        }
      });

    } catch (error) {
      logger.error('User search failed', error, {
        adminId: req.user?.userId,
        searchTerm: req.query?.q
      });

      res.status(500).json({
        success: false,
        message: 'User search failed',
        code: 'SEARCH_ERROR'
      });
    }
  }
);

/**
 * @route   GET /api/users/admin/:userId
 * @desc    Get user by ID (admin only)
 * @access  Admin
 */
router.get('/admin/:userId',
  authenticate,
  requireAdmin,
  async (req, res) => {
    try {
      const { userId } = req.params;
      const user = await getUserById(userId);

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found',
          code: 'USER_NOT_FOUND'
        });
      }

      res.json({
        success: true,
        data: { user }
      });

    } catch (error) {
      logger.error('Failed to get user by ID', error, {
        adminId: req.user?.userId,
        targetUserId: req.params?.userId
      });

      res.status(500).json({
        success: false,
        message: 'Failed to get user',
        code: 'GET_USER_ERROR'
      });
    }
  }
);

/**
 * @route   PUT /api/users/admin/:userId/role
 * @desc    Update user role (admin only)
 * @access  Admin
 */
router.put('/admin/:userId/role',
  authenticate,
  requireAdmin,
  rateLimit({ maxRequests: 10, windowMs: 60 * 60 * 1000 }),
  async (req, res) => {
    try {
      const { userId } = req.params;
      const { role } = req.body;

      if (!role || !['admin', 'student'].includes(role)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid role. Must be "admin" or "student"',
          code: 'INVALID_ROLE'
        });
      }

      const updatedUser = await updateUserRole(userId, role);

      logger.info('User role updated', {
        adminId: req.user.userId,
        targetUserId: userId,
        newRole: role,
        previousRole: updatedUser.role
      });

      res.json({
        success: true,
        message: `User role updated to ${role}`,
        data: { user: updatedUser }
      });

    } catch (error) {
      logger.error('Failed to update user role', error, {
        adminId: req.user?.userId,
        targetUserId: req.params?.userId,
        role: req.body?.role
      });

      res.status(500).json({
        success: false,
        message: 'Failed to update user role',
        code: 'UPDATE_ROLE_ERROR'
      });
    }
  }
);

/**
 * @route   DELETE /api/users/admin/:userId
 * @desc    Delete user (admin only)
 * @access  Admin
 */
router.delete('/admin/:userId',
  authenticate,
  requireAdmin,
  rateLimit({ maxRequests: 5, windowMs: 60 * 60 * 1000 }),
  async (req, res) => {
    try {
      const { userId } = req.params;

      // Prevent admin from deleting themselves
      if (userId === req.user.userId) {
        return res.status(400).json({
          success: false,
          message: 'Cannot delete your own account',
          code: 'CANNOT_DELETE_SELF'
        });
      }

      const user = await getUserById(userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found',
          code: 'USER_NOT_FOUND'
        });
      }

      await deleteUser(userId);

      logger.info('User deleted by admin', {
        adminId: req.user.userId,
        deletedUserId: userId,
        deletedUserEmail: user.email
      });

      res.json({
        success: true,
        message: 'User deleted successfully'
      });

    } catch (error) {
      logger.error('Failed to delete user', error, {
        adminId: req.user?.userId,
        targetUserId: req.params?.userId
      });

      res.status(500).json({
        success: false,
        message: 'Failed to delete user',
        code: 'DELETE_USER_ERROR'
      });
    }
  }
);

/**
 * @route   GET /api/users/admin/logs
 * @desc    Get system access logs (admin only)
 * @access  Admin
 */
router.get('/admin/logs',
  authenticate,
  requireAdmin,
  validatePagination,
  async (req, res) => {
    try {
      const options = {
        limit: parseInt(req.query.limit) || 100,
        lastEvaluatedKey: req.query.lastEvaluatedKey || null,
        action: req.query.action || null,
        startDate: req.query.startDate || null,
        endDate: req.query.endDate || null,
        userId: req.query.userId || null
      };

      const result = await getSystemAccessLogs(options);

      res.json({
        success: true,
        data: {
          logs: result.logs,
          pagination: {
            hasMore: result.hasMore,
            lastEvaluatedKey: result.lastEvaluatedKey,
            limit: options.limit
          }
        }
      });

    } catch (error) {
      logger.error('Failed to get system logs', error, {
        adminId: req.user?.userId
      });

      res.status(500).json({
        success: false,
        message: 'Failed to get system logs',
        code: 'GET_LOGS_ERROR'
      });
    }
  }
);

/**
 * @route   GET /api/users/admin/analytics
 * @desc    Get access analytics (admin only)
 * @access  Admin
 */
router.get('/admin/analytics',
  authenticate,
  requireAdmin,
  async (req, res) => {
    try {
      const { startDate, endDate } = req.query;

      if (!startDate || !endDate) {
        return res.status(400).json({
          success: false,
          message: 'Start date and end date are required',
          code: 'MISSING_DATE_RANGE'
        });
      }

      const analytics = await getAccessAnalytics(startDate, endDate);

      res.json({
        success: true,
        data: {
          dateRange: { startDate, endDate },
          analytics
        }
      });

    } catch (error) {
      logger.error('Failed to get analytics', error, {
        adminId: req.user?.userId,
        startDate: req.query?.startDate,
        endDate: req.query?.endDate
      });

      res.status(500).json({
        success: false,
        message: 'Failed to get analytics',
        code: 'GET_ANALYTICS_ERROR'
      });
    }
  }
);

export default router;