/**
 * Logging Middleware
 * 
 * This middleware handles request/response logging for the cloud backend
 * Implements cloud-native logging patterns:
 * - Structured logging with JSON format
 * - Request/response tracking
 * - Performance monitoring
 * - Error logging and audit trails
 */

import { logApiAccess, logError, LOG_TYPES } from '../services/accessLogService.js';

/**
 * Request logging middleware
 * Logs all incoming requests with timing and response information
 */
export const requestLogger = (req, res, next) => {
  const startTime = Date.now();
  const requestId = generateRequestId();
  
  // Add request ID to request object for correlation
  req.requestId = requestId;
  
  // Log request start (for debugging)
  if (process.env.NODE_ENV === 'development') {
    console.log(`🔄 [${requestId}] ${req.method} ${req.path} - Started`);
  }

  // Override res.json to capture response data
  const originalJson = res.json;
  let responseBody = null;
  
  res.json = function(data) {
    responseBody = data;
    return originalJson.call(this, data);
  };

  // Log when response finishes
  res.on('finish', async () => {
    const endTime = Date.now();
    const responseTime = endTime - startTime;
    
    // Prepare log data
    const logData = {
      requestId,
      userId: req.user?.userId,
      method: req.method,
      endpoint: req.path,
      statusCode: res.statusCode,
      responseTime,
      ipAddress: req.clientIP || req.ip,
      userAgent: req.headers['user-agent'],
      timestamp: new Date().toISOString()
    };

    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      const statusEmoji = res.statusCode >= 400 ? '❌' : '✅';
      console.log(
        `${statusEmoji} [${requestId}] ${req.method} ${req.path} - ${res.statusCode} (${responseTime}ms)`
      );
    }

    // Log to DynamoDB (don't await to avoid blocking response)
    logApiAccess(logData).catch(error => {
      console.error('Failed to log API access:', error.message);
    });
  });

  next();
};

/**
 * Error logging middleware
 * Captures and logs all errors that occur during request processing
 */
export const errorLogger = async (error, req, res, next) => {
  const requestId = req.requestId || 'unknown';
  
  // Log error to console
  console.error(`❌ [${requestId}] Error in ${req.method} ${req.path}:`, error.message);
  
  // Log error to DynamoDB
  try {
    await logError(req.user?.userId, error, {
      requestId,
      ipAddress: req.clientIP || req.ip,
      userAgent: req.headers['user-agent'],
      endpoint: req.path,
      method: req.method,
      body: req.body,
      query: req.query,
      params: req.params
    });
  } catch (logError) {
    console.error('Failed to log error to DynamoDB:', logError.message);
  }

  // Pass error to next error handler
  next(error);
};

/**
 * Performance monitoring middleware
 * Tracks slow requests and logs performance metrics
 */
export const performanceMonitor = (slowThreshold = 1000) => {
  return (req, res, next) => {
    const startTime = Date.now();
    
    res.on('finish', () => {
      const responseTime = Date.now() - startTime;
      
      // Log slow requests
      if (responseTime > slowThreshold) {
        console.warn(
          `🐌 Slow request detected: ${req.method} ${req.path} took ${responseTime}ms`
        );
        
        // Log slow request (don't await)
        logApiAccess({
          userId: req.user?.userId,
          method: req.method,
          endpoint: req.path,
          statusCode: res.statusCode,
          responseTime,
          ipAddress: req.clientIP || req.ip,
          userAgent: req.headers['user-agent'],
          slow: true
        }).catch(error => {
          console.error('Failed to log slow request:', error.message);
        });
      }
    });
    
    next();
  };
};

/**
 * Security event logging middleware
 * Logs security-related events like failed authentication attempts
 */
export const securityLogger = (req, res, next) => {
  const originalStatus = res.status;
  
  res.status = function(statusCode) {
    // Log security events
    if (statusCode === 401 || statusCode === 403) {
      const securityEvent = {
        type: statusCode === 401 ? 'UNAUTHORIZED_ACCESS' : 'FORBIDDEN_ACCESS',
        userId: req.user?.userId || 'anonymous',
        endpoint: req.path,
        method: req.method,
        ipAddress: req.clientIP || req.ip,
        userAgent: req.headers['user-agent'],
        timestamp: new Date().toISOString()
      };
      
      console.warn(`🚨 Security event: ${securityEvent.type} from ${securityEvent.ipAddress}`);
      
      // Log security event (don't await)
      logError(req.user?.userId, new Error(`Security event: ${securityEvent.type}`), {
        securityEvent,
        endpoint: req.path,
        method: req.method,
        ipAddress: req.clientIP || req.ip,
        userAgent: req.headers['user-agent']
      }).catch(error => {
        console.error('Failed to log security event:', error.message);
      });
    }
    
    return originalStatus.call(this, statusCode);
  };
  
  next();
};

/**
 * Request sanitization middleware
 * Sanitizes request data for logging (removes sensitive information)
 */
export const sanitizeRequest = (req, res, next) => {
  // Create sanitized versions of request data for logging
  req.sanitizedBody = sanitizeObject(req.body);
  req.sanitizedQuery = sanitizeObject(req.query);
  req.sanitizedHeaders = sanitizeHeaders(req.headers);
  
  next();
};

/**
 * Health check logging middleware
 * Skips logging for health check endpoints to reduce noise
 */
export const skipHealthCheckLogs = (req, res, next) => {
  // Skip logging for health check endpoints
  if (req.path === '/health' || req.path === '/ping' || req.path === '/status') {
    req.skipLogging = true;
  }
  
  next();
};

/**
 * Generate unique request ID
 * @returns {string} - Unique request identifier
 */
function generateRequestId() {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Sanitize object by removing sensitive fields
 * @param {Object} obj - Object to sanitize
 * @returns {Object} - Sanitized object
 */
function sanitizeObject(obj) {
  if (!obj || typeof obj !== 'object') {
    return obj;
  }
  
  const sensitiveFields = [
    'password',
    'passwordHash',
    'token',
    'accessToken',
    'refreshToken',
    'secret',
    'key',
    'authorization'
  ];
  
  const sanitized = { ...obj };
  
  for (const field of sensitiveFields) {
    if (sanitized[field]) {
      sanitized[field] = '[REDACTED]';
    }
  }
  
  return sanitized;
}

/**
 * Sanitize headers by removing sensitive information
 * @param {Object} headers - Request headers
 * @returns {Object} - Sanitized headers
 */
function sanitizeHeaders(headers) {
  const sanitized = { ...headers };
  
  const sensitiveHeaders = [
    'authorization',
    'cookie',
    'x-api-key',
    'x-auth-token'
  ];
  
  for (const header of sensitiveHeaders) {
    if (sanitized[header]) {
      sanitized[header] = '[REDACTED]';
    }
  }
  
  return sanitized;
}

/**
 * Structured logger utility
 * Creates structured log entries with consistent format
 */
export const createLogger = (service = 'mgsa-backend') => {
  return {
    info: (message, data = {}) => {
      console.log(JSON.stringify({
        level: 'info',
        service,
        message,
        timestamp: new Date().toISOString(),
        ...data
      }));
    },
    
    warn: (message, data = {}) => {
      console.warn(JSON.stringify({
        level: 'warn',
        service,
        message,
        timestamp: new Date().toISOString(),
        ...data
      }));
    },
    
    error: (message, error = null, data = {}) => {
      console.error(JSON.stringify({
        level: 'error',
        service,
        message,
        error: error ? {
          message: error.message,
          stack: error.stack,
          name: error.name
        } : null,
        timestamp: new Date().toISOString(),
        ...data
      }));
    },
    
    debug: (message, data = {}) => {
      if (process.env.NODE_ENV === 'development') {
        console.debug(JSON.stringify({
          level: 'debug',
          service,
          message,
          timestamp: new Date().toISOString(),
          ...data
        }));
      }
    }
  };
};

// Create default logger instance
export const logger = createLogger();

/**
 * Correlation ID middleware
 * Adds correlation ID to all logs for request tracing
 */
export const correlationId = (req, res, next) => {
  const correlationId = req.headers['x-correlation-id'] || generateRequestId();
  
  req.correlationId = correlationId;
  res.setHeader('X-Correlation-ID', correlationId);
  
  next();
};