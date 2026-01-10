/**
 * Authentication Controller
 * 
 * This controller handles user authentication operations
 * Implements cloud-native authentication patterns:
 * - JWT-based stateless authentication
 * - Secure password handling
 * - Audit logging for security events
 * - Rate limiting and security monitoring
 */

import { 
  createUser, 
  verifyUserPassword, 
  getUserByEmail,
  updateUserPassword 
} from '../services/userService.js';
import { generateToken } from '../middleware/auth.js';
import { logAuthEvent, logError, LOG_TYPES } from '../services/accessLogService.js';
import { logger } from '../middleware/logging.js';

/**
 * User registration
 * @route POST /api/auth/register
 * @access Public
 */
export const register = async (req, res) => {
  try {
    const userData = req.body;
    
    // Check if user already exists
    const existingUser = await getUserByEmail(userData.email);
    if (existingUser) {
      // Log potential security issue
      await logError(null, new Error('Registration attempt with existing email'), {
        email: userData.email,
        ipAddress: req.clientIP,
        userAgent: req.userAgent
      });

      return res.status(409).json({
        success: false,
        message: 'User with this email already exists',
        code: 'USER_EXISTS'
      });
    }

    // Create new user
    const newUser = await createUser(userData);
    
    // Generate JWT token
    const token = generateToken(newUser);
    
    // Log successful registration
    await logAuthEvent(newUser.userId, LOG_TYPES.USER_REGISTER, {
      email: newUser.email,
      role: newUser.role,
      ipAddress: req.clientIP,
      userAgent: req.userAgent
    });

    logger.info('User registered successfully', {
      userId: newUser.userId,
      email: newUser.email,
      role: newUser.role
    });

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: {
        user: {
          userId: newUser.userId,
          email: newUser.email,
          firstName: newUser.firstName,
          lastName: newUser.lastName,
          role: newUser.role,
          studentId: newUser.studentId,
          zone: newUser.zone,
          isActive: newUser.isActive,
          createdAt: newUser.createdAt
        },
        token,
        expiresIn: process.env.JWT_EXPIRES_IN || '24h'
      }
    });

  } catch (error) {
    logger.error('Registration failed', error, {
      email: req.body?.email,
      ipAddress: req.clientIP
    });

    await logError(null, error, {
      action: 'REGISTER_FAILED',
      email: req.body?.email,
      ipAddress: req.clientIP,
      userAgent: req.userAgent
    });

    res.status(500).json({
      success: false,
      message: 'Registration failed',
      code: 'REGISTRATION_ERROR'
    });
  }
};

/**
 * User login
 * @route POST /api/auth/login
 * @access Public
 */
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    
    // Verify user credentials
    const user = await verifyUserPassword(email, password);
    
    if (!user) {
      // Log failed login attempt
      await logError(null, new Error('Failed login attempt'), {
        email,
        ipAddress: req.clientIP,
        userAgent: req.userAgent,
        reason: 'INVALID_CREDENTIALS'
      });

      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
        code: 'INVALID_CREDENTIALS'
      });
    }

    if (!user.isActive) {
      // Log attempt to login with deactivated account
      await logError(user.userId, new Error('Login attempt with deactivated account'), {
        email,
        ipAddress: req.clientIP,
        userAgent: req.userAgent
      });

      return res.status(401).json({
        success: false,
        message: 'Account is deactivated',
        code: 'ACCOUNT_DEACTIVATED'
      });
    }

    // Generate JWT token
    const token = generateToken(user);
    
    // Log successful login
    await logAuthEvent(user.userId, LOG_TYPES.USER_LOGIN, {
      email: user.email,
      role: user.role,
      ipAddress: req.clientIP,
      userAgent: req.userAgent
    });

    logger.info('User logged in successfully', {
      userId: user.userId,
      email: user.email,
      role: user.role
    });

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          userId: user.userId,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          studentId: user.studentId,
          zone: user.zone,
          isActive: user.isActive,
          createdAt: user.createdAt
        },
        token,
        expiresIn: process.env.JWT_EXPIRES_IN || '24h'
      }
    });

  } catch (error) {
    logger.error('Login failed', error, {
      email: req.body?.email,
      ipAddress: req.clientIP
    });

    await logError(null, error, {
      action: 'LOGIN_FAILED',
      email: req.body?.email,
      ipAddress: req.clientIP,
      userAgent: req.userAgent
    });

    res.status(500).json({
      success: false,
      message: 'Login failed',
      code: 'LOGIN_ERROR'
    });
  }
};

/**
 * User logout
 * @route POST /api/auth/logout
 * @access Private
 */
export const logout = async (req, res) => {
  try {
    // Log logout event
    await logAuthEvent(req.user.userId, LOG_TYPES.USER_LOGOUT, {
      email: req.user.email,
      ipAddress: req.clientIP,
      userAgent: req.userAgent
    });

    logger.info('User logged out successfully', {
      userId: req.user.userId,
      email: req.user.email
    });

    res.json({
      success: true,
      message: 'Logout successful'
    });

  } catch (error) {
    logger.error('Logout failed', error, {
      userId: req.user?.userId,
      ipAddress: req.clientIP
    });

    res.status(500).json({
      success: false,
      message: 'Logout failed',
      code: 'LOGOUT_ERROR'
    });
  }
};

/**
 * Get current user profile
 * @route GET /api/auth/me
 * @access Private
 */
export const getProfile = async (req, res) => {
  try {
    const user = req.user;

    res.json({
      success: true,
      data: {
        user: {
          userId: user.userId,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          middleName: user.middleName,
          role: user.role,
          studentId: user.studentId,
          phone: user.phone,
          gender: user.gender,
          zone: user.zone,
          woreda: user.woreda,
          year: user.year,
          college: user.college,
          department: user.department,
          profilePicUrl: user.profilePicUrl,
          isActive: user.isActive,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt
        }
      }
    });

  } catch (error) {
    logger.error('Get profile failed', error, {
      userId: req.user?.userId
    });

    res.status(500).json({
      success: false,
      message: 'Failed to get profile',
      code: 'PROFILE_ERROR'
    });
  }
};

/**
 * Change password
 * @route PUT /api/auth/change-password
 * @access Private
 */
export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.userId;
    const email = req.user.email;

    // Verify current password
    const user = await verifyUserPassword(email, currentPassword);
    if (!user) {
      // Log failed password change attempt
      await logError(userId, new Error('Failed password change attempt'), {
        reason: 'INVALID_CURRENT_PASSWORD',
        ipAddress: req.clientIP,
        userAgent: req.userAgent
      });

      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect',
        code: 'INVALID_CURRENT_PASSWORD'
      });
    }

    // Update password
    await updateUserPassword(userId, newPassword);

    // Log successful password change
    await logAuthEvent(userId, LOG_TYPES.ADMIN_ACTION, {
      action: 'PASSWORD_CHANGED',
      email: user.email,
      ipAddress: req.clientIP,
      userAgent: req.userAgent
    });

    logger.info('Password changed successfully', {
      userId,
      email: user.email
    });

    res.json({
      success: true,
      message: 'Password changed successfully'
    });

  } catch (error) {
    logger.error('Password change failed', error, {
      userId: req.user?.userId
    });

    await logError(req.user?.userId, error, {
      action: 'PASSWORD_CHANGE_FAILED',
      ipAddress: req.clientIP,
      userAgent: req.userAgent
    });

    res.status(500).json({
      success: false,
      message: 'Password change failed',
      code: 'PASSWORD_CHANGE_ERROR'
    });
  }
};

/**
 * Refresh token
 * @route POST /api/auth/refresh
 * @access Private
 */
export const refreshToken = async (req, res) => {
  try {
    const user = req.user;

    // Generate new token
    const newToken = generateToken(user);

    logger.info('Token refreshed successfully', {
      userId: user.userId,
      email: user.email
    });

    res.json({
      success: true,
      message: 'Token refreshed successfully',
      data: {
        token: newToken,
        expiresIn: process.env.JWT_EXPIRES_IN || '24h'
      }
    });

  } catch (error) {
    logger.error('Token refresh failed', error, {
      userId: req.user?.userId
    });

    res.status(500).json({
      success: false,
      message: 'Token refresh failed',
      code: 'TOKEN_REFRESH_ERROR'
    });
  }
};

/**
 * Validate token
 * @route GET /api/auth/validate
 * @access Private
 */
export const validateToken = async (req, res) => {
  try {
    // If we reach here, token is valid (middleware already validated it)
    res.json({
      success: true,
      message: 'Token is valid',
      data: {
        valid: true,
        user: {
          userId: req.user.userId,
          email: req.user.email,
          role: req.user.role,
          isActive: req.user.isActive
        }
      }
    });

  } catch (error) {
    logger.error('Token validation failed', error);

    res.status(500).json({
      success: false,
      message: 'Token validation failed',
      code: 'TOKEN_VALIDATION_ERROR'
    });
  }
};