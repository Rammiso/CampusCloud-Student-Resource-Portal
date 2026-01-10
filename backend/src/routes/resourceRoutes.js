/**
 * Resource Routes - Cloud-Native File Management API
 * 
 * This module defines cloud-aware resource management endpoints:
 * - Pre-signed URL generation for direct S3 uploads/downloads
 * - Metadata-only operations (files stored in S3)
 * - Scalable pagination with DynamoDB LastEvaluatedKey
 * - Secure access control with JWT authentication
 */

import express from 'express';
import { 
  getUploadUrl,
  createNewResource,
  getResources,
  getResourcesByCourseCode,
  getResource,
  getDownloadUrl,
  deleteResourceById,
  getPendingResourcesController,
  approveResourceById,
  getCloudStatistics
} from '../controllers/resourceController.js';
import { 
  authenticate, 
  requireAdmin,
  requireUser,
  rateLimit 
} from '../middleware/auth.js';
import { 
  validateResourceCreation,
  validatePagination,
  validateUploadUrlRequest
} from '../middleware/validation.js';

const router = express.Router();

// ============================================
// CLOUD-NATIVE FILE UPLOAD FLOW
// ============================================

/**
 * 1️⃣ Generate Upload URL - CORE CLOUD CONCEPT
 * @route   POST /api/resources/upload-url
 * @desc    Get pre-signed URL for direct S3 upload
 * @access  Private
 * @rateLimit 20 requests per hour per user
 * 
 * CLOUD CONCEPT: Pre-signed URLs enable direct-to-S3 uploads
 * - Eliminates server bandwidth usage
 * - Improves scalability and performance
 * - Maintains security through temporary signed URLs
 */
router.post('/upload-url',
  authenticate,
  requireUser,
  rateLimit({ maxRequests: 20, windowMs: 60 * 60 * 1000 }),
  validateUploadUrlRequest,
  getUploadUrl
);

/**
 * 2️⃣ Save Resource Metadata - SEPARATION OF CONCERNS
 * @route   POST /api/resources
 * @desc    Save resource metadata after S3 upload
 * @access  Private
 * 
 * CLOUD CONCEPT: Metadata in DynamoDB, files in S3
 * - Demonstrates separation of compute and storage
 * - Enables independent scaling of database and file storage
 */
router.post('/',
  authenticate,
  requireUser,
  validateResourceCreation,
  createNewResource
);

// ============================================
// CLOUD-NATIVE DATA RETRIEVAL
// ============================================

/**
 * 3️⃣ List Resources - CLOUD PAGINATION
 * @route   GET /api/resources
 * @desc    Get resources with DynamoDB pagination
 * @access  Private
 * 
 * CLOUD CONCEPT: LastEvaluatedKey pagination
 * - Efficient for large datasets
 * - No performance degradation with scale
 * - Stateless pagination tokens
 */
router.get('/',
  authenticate,
  requireUser,
  validatePagination,
  getResources
);

/**
 * Get resources by course - GSI QUERY
 * @route   GET /api/resources/course/:courseCode
 * @desc    Query resources by course using DynamoDB GSI
 * @access  Private
 * 
 * CLOUD CONCEPT: Global Secondary Index for efficient queries
 */
router.get('/course/:courseCode',
  authenticate,
  requireUser,
  validatePagination,
  getResourcesByCourseCode
);

/**
 * Get single resource
 * @route   GET /api/resources/:id
 * @desc    Get resource metadata (no file content)
 * @access  Private
 */
router.get('/:id',
  authenticate,
  requireUser,
  getResource
);

// ============================================
// CLOUD-NATIVE FILE DOWNLOAD
// ============================================

/**
 * 4️⃣ Download Resource - SECURE CLOUD ACCESS
 * @route   GET /api/resources/:id/download
 * @desc    Get pre-signed URL for direct S3 download
 * @access  Private
 * @rateLimit 50 downloads per hour per user
 * 
 * CLOUD CONCEPT: Pre-signed URLs for secure downloads
 * - Direct S3 access reduces server bandwidth
 * - Time-limited URLs for security
 * - No file streaming through server
 */
router.get('/:id/download',
  authenticate,
  requireUser,
  rateLimit({ maxRequests: 50, windowMs: 60 * 60 * 1000 }),
  getDownloadUrl
);

// ============================================
// RESOURCE MANAGEMENT
// ============================================

/**
 * Delete resource - CLOUD CLEANUP
 * @route   DELETE /api/resources/:id
 * @desc    Delete resource from both S3 and DynamoDB
 * @access  Private (Owner or Admin)
 * 
 * CLOUD CONCEPT: Complete cleanup prevents storage cost accumulation
 */
router.delete('/:id',
  authenticate,
  requireUser,
  deleteResourceById
);

// ============================================
// ADMIN-ONLY CLOUD MANAGEMENT
// ============================================

/**
 * Get pending resources
 * @route   GET /api/resources/admin/pending
 * @desc    Get resources awaiting approval
 * @access  Admin
 */
router.get('/admin/pending',
  authenticate,
  requireAdmin,
  validatePagination,
  getPendingResourcesController
);

/**
 * Get cloud statistics
 * @route   GET /api/resources/admin/cloud-stats
 * @desc    Get S3 and DynamoDB usage statistics
 * @access  Admin
 * 
 * CLOUD CONCEPT: Monitor cloud resource usage for cost optimization
 */
router.get('/admin/cloud-stats',
  authenticate,
  requireAdmin,
  getCloudStatistics
);

/**
 * Approve resource
 * @route   PUT /api/resources/:id/approve
 * @desc    Approve a pending resource
 * @access  Admin
 */
router.put('/:id/approve',
  authenticate,
  requireAdmin,
  approveResourceById
);

export default router;