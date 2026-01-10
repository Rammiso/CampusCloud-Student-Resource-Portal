/**
 * Authentication Middleware
 * 
 * This middleware handles JWT-based authentication for the cloud backend
 * Implements cloud-native security patterns:
 * - Stateless authentication using JWT
 * - Role-based access control (RBAC)
 * - Request logging and audit trails
 * - Security headers and validation
 */

import jwt from 'jsonwebtoken';
import { getUserById } from '../services/userService.js';
import { logAuthEvent, logError, LOG_TYPES } from '../services/accessLogService.js';

/**
 * Extract JWT token from request headers
 * @param {Object} req - Express request object
 * @returns {string|null} - JWT token or null
 */
const extractToken = (req) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader) {
    return null;
  }

  // Support both "Bearer token" and "token" formats
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7);
  }
  
  return authHeader;
};

/**
 * Get client IP address from request
 * @param {Object} req - Express request object
 * @returns {string} - Client IP address
 */
const getClientIP = (req) => {
  return req.ip || 
         req.connection?.remoteAddress || 
         req.socket?.remoteAddress || 
         req.headers['x-forwarded-for']?.split(',')[0] || 
         'unknown';
};

/**
 * Authentication middleware
 * Verifies JWT token and attaches user to request
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Next middleware function
 */
export const authenticate = async (req, res, next) => {
  try {
    const token = extractToken(req);
    
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access token is required',
        code: 'TOKEN_MISSING'
      });
    }

    // Verify JWT token
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (jwtError) {
      let message = 'Invalid access token';
      let code = 'TOKEN_INVALID';
      
      if (jwtError.name === 'TokenExpiredError') {
        message = 'Access token has expired';
        code = 'TOKEN_EXPIRED';
      } else if (jwtError.name === 'JsonWebTokenError') {
        message = 'Malformed access token';
        code = 'TOKEN_MALFORMED';
      }

      return res.status(401).json({
        success: false,
        message,
        code
      });
    }

    // Get user from database
    const user = await getUserById(decoded.userId);
    
    if (!user) {
      // Log potential security issue
      await logError(decoded.userId, new Error('Token valid but user not found'), {
        ipAddress: getClientIP(req),
        userAgent: req.headers['user-agent'],
        endpoint: req.path,
        method: req.method
      });

      return res.status(401).json({
        success: false,
        message: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }

    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'User account is deactivated',
        code: 'USER_DEACTIVATED'
      });
    }

    // Attach user to request object
    req.user = user;
    req.token = token;
    
    // Add request metadata for logging
    req.clientIP = getClientIP(req);
    req.userAgent = req.headers['user-agent'];

    next();
  } catch (error) {
    console.error('❌ Authentication error:', error.message);
    
    // Log authentication error
    await logError(null, error, {
      ipAddress: getClientIP(req),
      userAgent: req.headers['user-agent'],
      endpoint: req.path,
      method: req.method
    });

    return res.status(500).json({
      success: false,
      message: 'Authentication service error',
      code: 'AUTH_SERVICE_ERROR'
    });
  }
};

/**
 * Optional authentication middleware
 * Attaches user to request if token is provided, but doesn't require it
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Next middleware function
 */
export const optionalAuth = async (req, res, next) => {
  try {
    const token = extractToken(req);
    
    if (!token) {
      // No token provided, continue without user
      req.user = null;
      req.clientIP = getClientIP(req);
      req.userAgent = req.headers['user-agent'];
      return next();
    }

    // Try to authenticate, but don't fail if token is invalid
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await getUserById(decoded.userId);
      
      if (user && user.isActive) {
        req.user = user;
        req.token = token;
      } else {
        req.user = null;
      }
    } catch (jwtError) {
      // Invalid token, continue without user
      req.user = null;
    }

    req.clientIP = getClientIP(req);
    req.userAgent = req.headers['user-agent'];
    
    next();
  } catch (error) {
    console.error('❌ Optional authentication error:', error.message);
    
    // Continue without user on error
    req.user = null;
    req.clientIP = getClientIP(req);
    req.userAgent = req.headers['user-agent'];
    
    next();
  }
};

/**
 * Role-based authorization middleware
 * @param {string|Array} allowedRoles - Allowed roles (string or array of strings)
 * @returns {Function} - Middleware function
 */
export const authorize = (allowedRoles) => {
  // Normalize to array
  const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
  
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required',
          code: 'AUTH_REQUIRED'
        });
      }

      if (!roles.includes(req.user.role)) {
        // Log unauthorized access attempt
        await logError(req.user.userId, new Error('Unauthorized access attempt'), {
          requiredRoles: roles,
          userRole: req.user.role,
          ipAddress: req.clientIP,
          userAgent: req.userAgent,
          endpoint: req.path,
          method: req.method
        });

        return res.status(403).json({
          success: false,
          message: 'Insufficient permissions',
          code: 'INSUFFICIENT_PERMISSIONS',
          required: roles,
          current: req.user.role
        });
      }

      next();
    } catch (error) {
      console.error('❌ Authorization error:', error.message);
      
      await logError(req.user?.userId, error, {
        ipAddress: req.clientIP,
        userAgent: req.userAgent,
        endpoint: req.path,
        method: req.method
      });

      return res.status(500).json({
        success: false,
        message: 'Authorization service error',
        code: 'AUTH_SERVICE_ERROR'
      });
    }
  };
};

/**
 * Admin-only authorization middleware
 * Shorthand for authorize(['admin'])
 */
export const requireAdmin = authorize(['admin']);

/**
 * Student or Admin authorization middleware
 * Shorthand for authorize(['student', 'admin'])
 */
export const requireUser = authorize(['student', 'admin']);

/**
 * Generate JWT token for user
 * @param {Object} user - User object
 * @returns {string} - JWT token
 */
export const generateToken = (user) => {
  const payload = {
    userId: user.userId,
    email: user.email,
    role: user.role,
    iat: Math.floor(Date.now() / 1000)
  };

  const options = {
    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
    issuer: 'mgsa-cloud-backend',
    audience: 'mgsa-frontend'
  };

  return jwt.sign(payload, process.env.JWT_SECRET, options);
};

/**
 * Verify and decode JWT token without database lookup
 * @param {string} token - JWT token
 * @returns {Object|null} - Decoded token payload or null
 */
export const verifyToken = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    return null;
  }
};

/**
 * Middleware to log successful authentication
 * Should be used after authenticate middleware
 */
export const logAuthSuccess = async (req, res, next) => {
  if (req.user) {
    // Log successful authentication (don't await to avoid blocking)
    logAuthEvent(req.user.userId, LOG_TYPES.USER_LOGIN, {
      ipAddress: req.clientIP,
      userAgent: req.userAgent,
      endpoint: req.path,
      method: req.method
    }).catch(error => {
      console.error('Failed to log auth success:', error.message);
    });
  }
  
  next();
};

/**
 * Security headers middleware
 * Adds security-related headers to responses
 */
export const securityHeaders = (req, res, next) => {
  // Remove server information
  res.removeHeader('X-Powered-By');
  
  // Add security headers
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  
  // Add CORS headers if not handled by cors middleware
  if (!res.getHeader('Access-Control-Allow-Origin')) {
    const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'];
    const origin = req.headers.origin;
    
    if (allowedOrigins.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
    }
  }
  
  next();
};

/**
 * Rate limiting middleware (basic implementation)
 * In production, use Redis or DynamoDB for distributed rate limiting
 */
const rateLimitStore = new Map();

export const rateLimit = (options = {}) => {
  const {
    windowMs = 15 * 60 * 1000, // 15 minutes
    maxRequests = 100,
    message = 'Too many requests, please try again later'
  } = options;

  return (req, res, next) => {
    const key = req.clientIP || req.ip;
    const now = Date.now();
    
    // Clean up old entries
    for (const [ip, data] of rateLimitStore.entries()) {
      if (now - data.resetTime > windowMs) {
        rateLimitStore.delete(ip);
      }
    }
    
    // Get or create rate limit data for this IP
    let rateLimitData = rateLimitStore.get(key);
    
    if (!rateLimitData) {
      rateLimitData = {
        count: 0,
        resetTime: now + windowMs
      };
      rateLimitStore.set(key, rateLimitData);
    }
    
    // Reset if window has passed
    if (now > rateLimitData.resetTime) {
      rateLimitData.count = 0;
      rateLimitData.resetTime = now + windowMs;
    }
    
    // Increment request count
    rateLimitData.count++;
    
    // Add rate limit headers
    res.setHeader('X-RateLimit-Limit', maxRequests);
    res.setHeader('X-RateLimit-Remaining', Math.max(0, maxRequests - rateLimitData.count));
    res.setHeader('X-RateLimit-Reset', new Date(rateLimitData.resetTime).toISOString());
    
    // Check if limit exceeded
    if (rateLimitData.count > maxRequests) {
      return res.status(429).json({
        success: false,
        message,
        code: 'RATE_LIMIT_EXCEEDED',
        retryAfter: Math.ceil((rateLimitData.resetTime - now) / 1000)
      });
    }
    
    next();
  };
};