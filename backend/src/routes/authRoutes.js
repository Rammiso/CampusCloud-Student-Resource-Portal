/**
 * Authentication Routes
 * 
 * This module defines all authentication-related API endpoints
 * Implements cloud-native API patterns:
 * - RESTful route design
 * - Middleware composition
 * - Input validation
 * - Rate limiting for security
 */

import express from 'express';
import { 
  register, 
  login, 
  logout, 
  getProfile, 
  changePassword, 
  refreshToken, 
  validateToken 
} from '../controllers/authController.js';
import { 
  authenticate, 
  rateLimit 
} from '../middleware/auth.js';
import { 
  validateUserRegistration, 
  validateUserLogin, 
  validatePasswordChange 
} from '../middleware/validation.js';

const router = express.Router();

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user
 * @access  Public
 * @rateLimit 5 requests per 15 minutes per IP
 */
router.post('/register', 
  rateLimit({ maxRequests: 5, windowMs: 15 * 60 * 1000 }),
  validateUserRegistration,
  register
);

/**
 * @route   POST /api/auth/login
 * @desc    Authenticate user and get token
 * @access  Public
 * @rateLimit 10 requests per 15 minutes per IP
 */
router.post('/login', 
  rateLimit({ maxRequests: 10, windowMs: 15 * 60 * 1000 }),
  validateUserLogin,
  login
);

/**
 * @route   POST /api/auth/logout
 * @desc    Logout user (invalidate session)
 * @access  Private
 */
router.post('/logout', 
  authenticate,
  logout
);

/**
 * @route   GET /api/auth/me
 * @desc    Get current user profile
 * @access  Private
 */
router.get('/me', 
  authenticate,
  getProfile
);

/**
 * @route   PUT /api/auth/change-password
 * @desc    Change user password
 * @access  Private
 * @rateLimit 3 requests per hour per user
 */
router.put('/change-password', 
  authenticate,
  rateLimit({ maxRequests: 3, windowMs: 60 * 60 * 1000 }),
  validatePasswordChange,
  changePassword
);

/**
 * @route   POST /api/auth/refresh
 * @desc    Refresh JWT token
 * @access  Private
 */
router.post('/refresh', 
  authenticate,
  refreshToken
);

/**
 * @route   GET /api/auth/validate
 * @desc    Validate JWT token
 * @access  Private
 */
router.get('/validate', 
  authenticate,
  validateToken
);

export default router;