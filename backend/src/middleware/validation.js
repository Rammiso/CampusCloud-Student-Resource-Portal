/**
 * Validation Middleware
 * 
 * This middleware handles input validation using Joi schemas
 * Implements cloud-native validation patterns:
 * - Schema-based validation
 * - Sanitization and normalization
 * - Security validation (XSS, injection prevention)
 * - File upload validation
 */

import Joi from 'joi';
import validator from 'validator';

/**
 * Generic validation middleware factory
 * @param {Object} schema - Joi validation schema
 * @param {string} source - Source of data to validate ('body', 'query', 'params')
 * @returns {Function} - Validation middleware
 */
export const validate = (schema, source = 'body') => {
  return (req, res, next) => {
    const data = req[source];
    
    const { error, value } = schema.validate(data, {
      abortEarly: false, // Return all validation errors
      stripUnknown: true, // Remove unknown fields
      convert: true // Convert types when possible
    });

    if (error) {
      const validationErrors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
        value: detail.context?.value
      }));

      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        code: 'VALIDATION_ERROR',
        errors: validationErrors
      });
    }

    // Replace original data with validated and sanitized data
    req[source] = value;
    next();
  };
};

/**
 * User registration validation schema
 */
export const userRegistrationSchema = Joi.object({
  email: Joi.string()
    .email()
    .lowercase()
    .trim()
    .max(255)
    .required()
    .messages({
      'string.email': 'Please provide a valid email address',
      'string.empty': 'Email is required',
      'string.max': 'Email must not exceed 255 characters'
    }),
    
  password: Joi.string()
    .min(8)
    .max(128)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .required()
    .messages({
      'string.min': 'Password must be at least 8 characters long',
      'string.max': 'Password must not exceed 128 characters',
      'string.pattern.base': 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
      'string.empty': 'Password is required'
    }),
    
  studentId: Joi.string()
    .pattern(/^[A-Z]{2,4}\/\d{4}\/\d{2,4}$/)
    .required()
    .messages({
      'string.pattern.base': 'Student ID must follow the format: XX/YYYY/ZZ (e.g., CS/2024/001)',
      'string.empty': 'Student ID is required'
    }),
    
  firstName: Joi.string()
    .trim()
    .min(2)
    .max(50)
    .pattern(/^[a-zA-Z\s]+$/)
    .required()
    .messages({
      'string.min': 'First name must be at least 2 characters long',
      'string.max': 'First name must not exceed 50 characters',
      'string.pattern.base': 'First name can only contain letters and spaces',
      'string.empty': 'First name is required'
    }),
    
  lastName: Joi.string()
    .trim()
    .min(2)
    .max(50)
    .pattern(/^[a-zA-Z\s]+$/)
    .required()
    .messages({
      'string.min': 'Last name must be at least 2 characters long',
      'string.max': 'Last name must not exceed 50 characters',
      'string.pattern.base': 'Last name can only contain letters and spaces',
      'string.empty': 'Last name is required'
    }),
    
  middleName: Joi.string()
    .trim()
    .max(50)
    .pattern(/^[a-zA-Z\s]*$/)
    .allow('')
    .optional()
    .messages({
      'string.max': 'Middle name must not exceed 50 characters',
      'string.pattern.base': 'Middle name can only contain letters and spaces'
    }),
    
  phone: Joi.string()
    .pattern(/^\+?[1-9]\d{1,14}$/)
    .allow('')
    .optional()
    .messages({
      'string.pattern.base': 'Please provide a valid phone number'
    }),
    
  gender: Joi.string()
    .valid('Male', 'Female', 'Other')
    .allow('')
    .optional(),
    
  zone: Joi.string()
    .valid('West Hararghe', 'East Hararghe', 'Dire Dawa', 'Harar')
    .required()
    .messages({
      'any.only': 'Zone must be one of: West Hararghe, East Hararghe, Dire Dawa, Harar',
      'string.empty': 'Zone is required'
    }),
    
  woreda: Joi.string()
    .trim()
    .max(100)
    .allow('')
    .optional(),
    
  year: Joi.string()
    .valid('1st', '2nd', '3rd', '4th', '5th', 'Graduate')
    .allow('')
    .optional(),
    
  college: Joi.string()
    .trim()
    .max(100)
    .allow('')
    .optional(),
    
  department: Joi.string()
    .trim()
    .max(100)
    .allow('')
    .optional()
});

/**
 * User login validation schema
 */
export const userLoginSchema = Joi.object({
  email: Joi.string()
    .email()
    .lowercase()
    .trim()
    .required()
    .messages({
      'string.email': 'Please provide a valid email address',
      'string.empty': 'Email is required'
    }),
    
  password: Joi.string()
    .min(1)
    .required()
    .messages({
      'string.empty': 'Password is required'
    })
});

/**
 * Resource creation validation schema
 */
export const resourceCreationSchema = Joi.object({
  title: Joi.string()
    .trim()
    .min(3)
    .max(200)
    .required()
    .messages({
      'string.min': 'Title must be at least 3 characters long',
      'string.max': 'Title must not exceed 200 characters',
      'string.empty': 'Title is required'
    }),
    
  description: Joi.string()
    .trim()
    .max(1000)
    .allow('')
    .optional()
    .messages({
      'string.max': 'Description must not exceed 1000 characters'
    }),
    
  courseCode: Joi.string()
    .trim()
    .pattern(/^[A-Z]{2,4}\d{3,4}$/)
    .required()
    .messages({
      'string.pattern.base': 'Course code must follow the format: XXNNN (e.g., CS101, MATH2001)',
      'string.empty': 'Course code is required'
    }),
    
  department: Joi.string()
    .trim()
    .max(100)
    .allow('')
    .optional(),
    
  fileType: Joi.string()
    .valid('pdf', 'doc', 'docx', 'ppt', 'pptx', 'txt', 'zip', 'rar')
    .required()
    .messages({
      'any.only': 'File type must be one of: pdf, doc, docx, ppt, pptx, txt, zip, rar'
    }),
    
  fileSize: Joi.number()
    .positive()
    .max(50 * 1024 * 1024) // 50MB max
    .required()
    .messages({
      'number.positive': 'File size must be positive',
      'number.max': 'File size must not exceed 50MB'
    })
});

/**
 * User profile update validation schema
 */
export const userUpdateSchema = Joi.object({
  firstName: Joi.string()
    .trim()
    .min(2)
    .max(50)
    .pattern(/^[a-zA-Z\s]+$/)
    .optional(),
    
  lastName: Joi.string()
    .trim()
    .min(2)
    .max(50)
    .pattern(/^[a-zA-Z\s]+$/)
    .optional(),
    
  middleName: Joi.string()
    .trim()
    .max(50)
    .pattern(/^[a-zA-Z\s]*$/)
    .allow('')
    .optional(),
    
  phone: Joi.string()
    .pattern(/^\+?[1-9]\d{1,14}$/)
    .allow('')
    .optional(),
    
  gender: Joi.string()
    .valid('Male', 'Female', 'Other')
    .allow('')
    .optional(),
    
  zone: Joi.string()
    .valid('West Hararghe', 'East Hararghe', 'Dire Dawa', 'Harar')
    .optional(),
    
  woreda: Joi.string()
    .trim()
    .max(100)
    .allow('')
    .optional(),
    
  year: Joi.string()
    .valid('1st', '2nd', '3rd', '4th', '5th', 'Graduate')
    .allow('')
    .optional(),
    
  college: Joi.string()
    .trim()
    .max(100)
    .allow('')
    .optional(),
    
  department: Joi.string()
    .trim()
    .max(100)
    .allow('')
    .optional()
});

/**
 * Password change validation schema
 */
export const passwordChangeSchema = Joi.object({
  currentPassword: Joi.string()
    .required()
    .messages({
      'string.empty': 'Current password is required'
    }),
    
  newPassword: Joi.string()
    .min(8)
    .max(128)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .required()
    .messages({
      'string.min': 'New password must be at least 8 characters long',
      'string.max': 'New password must not exceed 128 characters',
      'string.pattern.base': 'New password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
      'string.empty': 'New password is required'
    }),
    
  confirmPassword: Joi.string()
    .valid(Joi.ref('newPassword'))
    .required()
    .messages({
      'any.only': 'Password confirmation does not match new password',
      'string.empty': 'Password confirmation is required'
    })
});

/**
 * Pagination validation schema
 */
export const paginationSchema = Joi.object({
  limit: Joi.number()
    .integer()
    .min(1)
    .max(100)
    .default(20)
    .optional(),
    
  lastEvaluatedKey: Joi.string()
    .allow('')
    .optional(),
    
  sortBy: Joi.string()
    .valid('createdAt', 'updatedAt', 'title', 'downloadCount')
    .default('createdAt')
    .optional(),
    
  sortOrder: Joi.string()
    .valid('asc', 'desc')
    .default('desc')
    .optional()
});

/**
 * Search validation schema
 */
export const searchSchema = Joi.object({
  q: Joi.string()
    .trim()
    .min(2)
    .max(100)
    .required()
    .messages({
      'string.min': 'Search query must be at least 2 characters long',
      'string.max': 'Search query must not exceed 100 characters',
      'string.empty': 'Search query is required'
    }),
    
  type: Joi.string()
    .valid('users', 'resources', 'all')
    .default('all')
    .optional(),
    
  ...paginationSchema.describe().keys
});

/**
 * File upload validation middleware
 * @param {Object} options - Validation options
 * @returns {Function} - Validation middleware
 */
export const validateFileUpload = (options = {}) => {
  const {
    maxSize = 50 * 1024 * 1024, // 50MB default
    allowedTypes = ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'txt', 'zip', 'rar'],
    required = true
  } = options;

  return (req, res, next) => {
    if (!req.file && required) {
      return res.status(400).json({
        success: false,
        message: 'File is required',
        code: 'FILE_REQUIRED'
      });
    }

    if (!req.file && !required) {
      return next();
    }

    const file = req.file;

    // Check file size
    if (file.size > maxSize) {
      return res.status(400).json({
        success: false,
        message: `File size must not exceed ${Math.round(maxSize / (1024 * 1024))}MB`,
        code: 'FILE_TOO_LARGE',
        maxSize: maxSize
      });
    }

    // Check file type
    const fileExtension = file.originalname.split('.').pop().toLowerCase();
    if (!allowedTypes.includes(fileExtension)) {
      return res.status(400).json({
        success: false,
        message: `File type not allowed. Allowed types: ${allowedTypes.join(', ')}`,
        code: 'FILE_TYPE_NOT_ALLOWED',
        allowedTypes: allowedTypes
      });
    }

    // Check MIME type for additional security
    const allowedMimeTypes = {
      pdf: ['application/pdf'],
      doc: ['application/msword'],
      docx: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
      ppt: ['application/vnd.ms-powerpoint'],
      pptx: ['application/vnd.openxmlformats-officedocument.presentationml.presentation'],
      txt: ['text/plain'],
      zip: ['application/zip', 'application/x-zip-compressed'],
      rar: ['application/x-rar-compressed', 'application/vnd.rar']
    };

    const expectedMimeTypes = allowedMimeTypes[fileExtension] || [];
    if (expectedMimeTypes.length > 0 && !expectedMimeTypes.includes(file.mimetype)) {
      return res.status(400).json({
        success: false,
        message: 'File content does not match file extension',
        code: 'FILE_CONTENT_MISMATCH'
      });
    }

    // Sanitize filename
    file.sanitizedName = sanitizeFilename(file.originalname);

    next();
  };
};

/**
 * XSS protection middleware
 * Sanitizes input to prevent XSS attacks
 */
export const xssProtection = (req, res, next) => {
  // Recursively sanitize object
  const sanitizeObject = (obj) => {
    if (typeof obj === 'string') {
      return validator.escape(obj);
    } else if (Array.isArray(obj)) {
      return obj.map(sanitizeObject);
    } else if (obj && typeof obj === 'object') {
      const sanitized = {};
      for (const [key, value] of Object.entries(obj)) {
        sanitized[key] = sanitizeObject(value);
      }
      return sanitized;
    }
    return obj;
  };

  // Sanitize request body
  if (req.body) {
    req.body = sanitizeObject(req.body);
  }

  // Sanitize query parameters
  if (req.query) {
    req.query = sanitizeObject(req.query);
  }

  next();
};

/**
 * SQL injection protection middleware
 * Validates input to prevent SQL injection (even though we use NoSQL)
 */
export const sqlInjectionProtection = (req, res, next) => {
  const checkForSqlInjection = (value) => {
    if (typeof value !== 'string') return false;
    
    const sqlPatterns = [
      /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION|SCRIPT)\b)/i,
      /(--|\/\*|\*\/|;|'|")/,
      /(\b(OR|AND)\b.*=.*)/i
    ];
    
    return sqlPatterns.some(pattern => pattern.test(value));
  };

  const validateObject = (obj, path = '') => {
    for (const [key, value] of Object.entries(obj)) {
      const currentPath = path ? `${path}.${key}` : key;
      
      if (typeof value === 'string' && checkForSqlInjection(value)) {
        return {
          field: currentPath,
          value: value
        };
      } else if (value && typeof value === 'object') {
        const result = validateObject(value, currentPath);
        if (result) return result;
      }
    }
    return null;
  };

  // Check body
  if (req.body) {
    const suspiciousField = validateObject(req.body);
    if (suspiciousField) {
      return res.status(400).json({
        success: false,
        message: 'Potentially malicious input detected',
        code: 'MALICIOUS_INPUT',
        field: suspiciousField.field
      });
    }
  }

  // Check query parameters
  if (req.query) {
    const suspiciousField = validateObject(req.query);
    if (suspiciousField) {
      return res.status(400).json({
        success: false,
        message: 'Potentially malicious input detected in query parameters',
        code: 'MALICIOUS_INPUT',
        field: suspiciousField.field
      });
    }
  }

  next();
};

/**
 * Sanitize filename for safe storage
 * @param {string} filename - Original filename
 * @returns {string} - Sanitized filename
 */
function sanitizeFilename(filename) {
  return filename
    .replace(/[^a-zA-Z0-9.-]/g, '_') // Replace special chars with underscore
    .replace(/_{2,}/g, '_') // Replace multiple underscores with single
    .replace(/^_+|_+$/g, '') // Remove leading/trailing underscores
    .toLowerCase();
}

/**
 * File upload URL request validation schema - CLOUD SECURITY
 */
export const uploadUrlRequestSchema = Joi.object({
  fileName: Joi.string()
    .trim()
    .min(1)
    .max(255)
    .pattern(/^[^<>:"/\\|?*]+\.[a-zA-Z0-9]+$/)
    .required()
    .messages({
      'string.min': 'File name is required',
      'string.max': 'File name must not exceed 255 characters',
      'string.pattern.base': 'File name contains invalid characters or missing extension',
      'string.empty': 'File name is required'
    }),
    
  fileType: Joi.string()
    .valid(
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'text/plain',
      'application/zip',
      'application/x-rar-compressed',
      'image/jpeg',
      'image/png'
    )
    .required()
    .messages({
      'any.only': 'File type not supported',
      'string.empty': 'File type is required'
    }),
    
  courseCode: Joi.string()
    .trim()
    .pattern(/^[A-Z]{2,4}\d{3,4}$/)
    .required()
    .messages({
      'string.pattern.base': 'Course code must follow the format: XXNNN (e.g., CS101, MATH2001)',
      'string.empty': 'Course code is required'
    }),
    
  fileSize: Joi.number()
    .positive()
    .max(50 * 1024 * 1024) // 50MB max for cloud storage
    .optional()
    .messages({
      'number.positive': 'File size must be positive',
      'number.max': 'File size must not exceed 50MB'
    })
});

/**
 * Resource metadata save validation schema - CLOUD METADATA
 */
export const resourceMetadataSchema = Joi.object({
  resourceId: Joi.string()
    .uuid()
    .required()
    .messages({
      'string.uuid': 'Invalid resource ID format',
      'string.empty': 'Resource ID is required'
    }),
    
  s3Key: Joi.string()
    .trim()
    .min(1)
    .max(1024)
    .required()
    .messages({
      'string.min': 'S3 key is required',
      'string.max': 'S3 key too long',
      'string.empty': 'S3 key is required'
    }),
    
  title: Joi.string()
    .trim()
    .min(3)
    .max(200)
    .required()
    .messages({
      'string.min': 'Title must be at least 3 characters long',
      'string.max': 'Title must not exceed 200 characters',
      'string.empty': 'Title is required'
    }),
    
  description: Joi.string()
    .trim()
    .max(1000)
    .allow('')
    .optional()
    .messages({
      'string.max': 'Description must not exceed 1000 characters'
    }),
    
  courseCode: Joi.string()
    .trim()
    .pattern(/^[A-Z]{2,4}\d{3,4}$/)
    .required()
    .messages({
      'string.pattern.base': 'Course code must follow the format: XXNNN (e.g., CS101, MATH2001)',
      'string.empty': 'Course code is required'
    }),
    
  department: Joi.string()
    .trim()
    .max(100)
    .allow('')
    .optional(),
    
  fileName: Joi.string()
    .trim()
    .min(1)
    .max(255)
    .required()
    .messages({
      'string.min': 'File name is required',
      'string.max': 'File name must not exceed 255 characters',
      'string.empty': 'File name is required'
    }),
    
  fileSize: Joi.number()
    .positive()
    .max(50 * 1024 * 1024)
    .optional()
    .messages({
      'number.positive': 'File size must be positive',
      'number.max': 'File size must not exceed 50MB'
    }),
    
  fileType: Joi.string()
    .valid(
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'text/plain',
      'application/zip',
      'application/x-rar-compressed',
      'image/jpeg',
      'image/png'
    )
    .required()
    .messages({
      'any.only': 'File type not supported'
    })
});

/**
 * Validation middleware exports
 */
export const validateUserRegistration = validate(userRegistrationSchema);
export const validateUserLogin = validate(userLoginSchema);
export const validateResourceCreation = validate(resourceMetadataSchema);
export const validateUserUpdate = validate(userUpdateSchema);
export const validatePasswordChange = validate(passwordChangeSchema);
export const validatePagination = validate(paginationSchema, 'query');
export const validateSearch = validate(searchSchema, 'query');
export const validateUploadUrlRequest = validate(uploadUrlRequestSchema);