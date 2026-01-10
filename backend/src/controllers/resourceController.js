/**
 * Resource Controller - Cloud-Native File Management
 * 
 * This controller demonstrates cloud computing object storage concepts:
 * - SEPARATION OF COMPUTE AND STORAGE: Files in S3, metadata in DynamoDB
 * - DIRECT-TO-S3 UPLOADS: Pre-signed URLs for client-side uploads
 * - STATELESS BACKEND: No file processing on server
 * - SCALABLE ARCHITECTURE: Handles unlimited files via cloud services
 * - SECURE ACCESS: Pre-signed URLs with time-limited access
 */

import { v4 as uuidv4 } from 'uuid';
import { 
  createResource,
  getResourceById,
  getAllResources,
  getResourcesByCourse,
  updateResource,
  approveResource,
  rejectResource,
  deleteResource,
  incrementDownloadCount,
  getPendingResources,
  searchResources,
  getResourceStatistics
} from '../services/resourceService.js';
import { 
  generateUploadUrl,
  generateDownloadUrl,
  generateResourceKey,
  validateFileForUpload,
  deleteFile,
  getBucketStatistics
} from '../config/s3.js';
import { 
  logResourceEvent,
  logError,
  LOG_TYPES 
} from '../services/accessLogService.js';
import { logger } from '../middleware/logging.js';

/**
 * 1️⃣ Generate Upload URL - CORE CLOUD CONCEPT
 * @route POST /api/resources/upload-url
 * @access Private (Authenticated users only)
 * 
 * CLOUD CONCEPT: Pre-signed URLs enable direct-to-S3 uploads
 * - Reduces server bandwidth and processing load
 * - Improves scalability by offloading file handling to S3
 * - Maintains security through temporary, signed URLs
 */
export const getUploadUrl = async (req, res) => {
  try {
    const { fileName, fileType, courseCode, fileSize } = req.body;
    const userId = req.user.userId;

    // Validate required fields
    if (!fileName || !fileType || !courseCode) {
      return res.status(400).json({
        success: false,
        message: 'fileName, fileType, and courseCode are required',
        code: 'MISSING_REQUIRED_FIELDS'
      });
    }

    // CLOUD CONCEPT: Validate file before generating expensive cloud resources
    const validation = validateFileForUpload(fileName, fileType, fileSize || 0);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.error,
        code: validation.code,
        ...(validation.allowedTypes && { allowedTypes: validation.allowedTypes })
      });
    }

    // Generate unique resource ID and S3 object key
    const resourceId = uuidv4();
    
    // CLOUD CONCEPT: Hierarchical object naming for scalability
    // Format: prefix/date/user/resource.extension
    const s3Key = generateResourceKey(userId, resourceId, fileName, fileType);

    // CLOUD CONCEPT: Generate pre-signed URL for direct S3 upload
    // This eliminates server file processing and reduces bandwidth costs
    const uploadUrl = await generateUploadUrl(s3Key, fileType, 3600); // 1 hour expiry

    // Log the upload URL generation for monitoring
    await logResourceEvent(
      userId,
      resourceId,
      LOG_TYPES.ADMIN_ACTION,
      {
        action: 'UPLOAD_URL_GENERATED',
        fileName,
        fileType,
        courseCode,
        s3Key,
        ipAddress: req.clientIP,
        userAgent: req.userAgent
      }
    );

    logger.info('Upload URL generated - CLOUD BENEFIT: Direct S3 upload', {
      userId,
      resourceId,
      fileName,
      fileType,
      s3Key,
      cloudBenefit: 'Reduced server load, improved scalability'
    });

    res.json({
      success: true,
      message: 'Upload URL generated successfully',
      data: {
        uploadUrl,
        resourceId,
        s3Key,
        expiresIn: 3600,
        instructions: {
          method: 'PUT',
          headers: {
            'Content-Type': fileType
          },
          note: 'Upload file directly to this URL using PUT method'
        }
      },
      cloudConcept: 'Direct-to-S3 upload reduces server bandwidth and improves scalability'
    });

  } catch (error) {
    logger.error('Failed to generate upload URL', error, {
      userId: req.user?.userId,
      fileName: req.body?.fileName,
      cloudImpact: 'Upload URL generation failure affects user experience'
    });

    await logError(req.user?.userId, error, {
      action: 'UPLOAD_URL_GENERATION_FAILED',
      ipAddress: req.clientIP,
      userAgent: req.userAgent
    });

    res.status(500).json({
      success: false,
      message: 'Failed to generate upload URL',
      code: 'UPLOAD_URL_ERROR'
    });
  }
};

/**
 * 2️⃣ Save Resource Metadata - CLOUD SEPARATION OF CONCERNS
 * @route POST /api/resources
 * @access Private
 * 
 * CLOUD CONCEPT: Metadata stored in DynamoDB, files in S3
 * - Demonstrates separation of compute and storage
 * - Enables independent scaling of database and file storage
 * - Allows complex queries on metadata without touching files
 */
export const createNewResource = async (req, res) => {
  try {
    const { 
      resourceId, 
      s3Key, 
      title, 
      description, 
      courseCode, 
      department,
      fileName,
      fileSize,
      fileType 
    } = req.body;

    // Validate required fields
    if (!resourceId || !s3Key || !title || !courseCode || !fileName) {
      return res.status(400).json({
        success: false,
        message: 'resourceId, s3Key, title, courseCode, and fileName are required',
        code: 'MISSING_REQUIRED_FIELDS'
      });
    }

    // CLOUD CONCEPT: Store only metadata in database, file remains in S3
    // This separation allows independent scaling and optimization
    const resourceData = {
      resourceId,
      title: title.trim(),
      description: description?.trim() || '',
      courseCode: courseCode.toUpperCase(),
      department: department?.trim() || '',
      fileName,
      fileSize: parseInt(fileSize) || 0,
      fileType,
      mimeType: fileType,
      fileKey: s3Key, // S3 object key for file retrieval
      fileUrl: `s3://${process.env.S3_BUCKET_NAME}/${s3Key}`, // S3 URI
      uploadedBy: req.user.userId,
      approved: false, // Requires admin approval
      downloadCount: 0,
      isActive: true
    };

    // CLOUD CONCEPT: Save metadata to DynamoDB (NoSQL for scalability)
    const resource = await createResource(resourceData);

    // Log resource creation
    await logResourceEvent(
      req.user.userId,
      resource.resourceId,
      LOG_TYPES.RESOURCE_UPLOAD,
      {
        title: resource.title,
        courseCode: resource.courseCode,
        fileType: resource.fileType,
        fileSize: resource.fileSize,
        s3Key,
        cloudStorage: 'S3',
        database: 'DynamoDB',
        ipAddress: req.clientIP,
        userAgent: req.userAgent
      }
    );

    logger.info('Resource metadata saved - CLOUD SEPARATION: Files in S3, metadata in DynamoDB', {
      userId: req.user.userId,
      resourceId: resource.resourceId,
      title: resource.title,
      courseCode: resource.courseCode,
      s3Key,
      cloudBenefit: 'Independent scaling of storage and database'
    });

    res.status(201).json({
      success: true,
      message: 'Resource created successfully',
      data: { 
        resource: {
          ...resource,
          // Don't expose internal S3 details to client
          fileUrl: undefined,
          fileKey: undefined
        }
      },
      cloudConcept: 'Metadata in DynamoDB, files in S3 - enables independent scaling'
    });

  } catch (error) {
    logger.error('Resource creation failed', error, {
      userId: req.user?.userId,
      title: req.body?.title,
      cloudImpact: 'Metadata save failure - file exists in S3 but not accessible'
    });

    await logError(req.user?.userId, error, {
      action: 'RESOURCE_CREATION_FAILED',
      ipAddress: req.clientIP,
      userAgent: req.userAgent
    });

    res.status(500).json({
      success: false,
      message: 'Failed to create resource',
      code: 'RESOURCE_CREATION_ERROR'
    });
  }
};

/**
 * 3️⃣ List Resources - CLOUD-NATIVE PAGINATION
 * @route GET /api/resources
 * @access Private
 * 
 * CLOUD CONCEPT: DynamoDB pagination with LastEvaluatedKey
 * - Efficient pagination for large datasets
 * - No OFFSET/LIMIT performance issues
 * - Stateless pagination tokens
 */
export const getResources = async (req, res) => {
  try {
    const options = {
      limit: parseInt(req.query.limit) || 20,
      lastEvaluatedKey: req.query.lastEvaluatedKey ? 
        JSON.parse(decodeURIComponent(req.query.lastEvaluatedKey)) : null,
      approvedOnly: req.user.role !== 'admin', // Admins see all, users see approved only
      department: req.query.department || null,
      fileType: req.query.fileType || null,
      courseCode: req.query.courseCode || null
    };

    // CLOUD CONCEPT: Query DynamoDB with efficient pagination
    const result = await getAllResources(options);

    // CLOUD CONCEPT: Return only metadata, no file content
    // Files are accessed separately via pre-signed URLs
    const resourcesWithoutInternalData = result.resources.map(resource => ({
      ...resource,
      // Remove internal S3 details from public API
      fileKey: undefined,
      fileUrl: undefined,
      // Add computed fields
      canDownload: resource.approved || req.user.role === 'admin' || resource.uploadedBy === req.user.userId,
      uploadedByCurrentUser: resource.uploadedBy === req.user.userId
    }));

    logger.info('Resources listed - CLOUD PAGINATION: DynamoDB LastEvaluatedKey', {
      userId: req.user.userId,
      count: result.resources.length,
      hasMore: result.hasMore,
      cloudBenefit: 'Efficient pagination without performance degradation'
    });

    res.json({
      success: true,
      data: {
        resources: resourcesWithoutInternalData,
        pagination: {
          hasMore: result.hasMore,
          lastEvaluatedKey: result.lastEvaluatedKey ? 
            encodeURIComponent(JSON.stringify(result.lastEvaluatedKey)) : null,
          limit: options.limit,
          total: result.resources.length
        }
      },
      cloudConcept: 'DynamoDB pagination with LastEvaluatedKey enables efficient large dataset handling'
    });

  } catch (error) {
    logger.error('Failed to get resources', error, {
      userId: req.user?.userId,
      cloudImpact: 'Resource listing failure affects user experience'
    });

    res.status(500).json({
      success: false,
      message: 'Failed to get resources',
      code: 'GET_RESOURCES_ERROR'
    });
  }
};

/**
 * Get resources by course code - CLOUD GSI QUERY
 * @route GET /api/resources/course/:courseCode
 * @access Private
 * 
 * CLOUD CONCEPT: DynamoDB Global Secondary Index for efficient queries
 */
export const getResourcesByCourseCode = async (req, res) => {
  try {
    const { courseCode } = req.params;
    const options = {
      limit: parseInt(req.query.limit) || 20,
      lastEvaluatedKey: req.query.lastEvaluatedKey ? 
        JSON.parse(decodeURIComponent(req.query.lastEvaluatedKey)) : null,
      approvedOnly: req.user.role !== 'admin'
    };

    // CLOUD CONCEPT: Use DynamoDB GSI for efficient course-based queries
    const result = await getResourcesByCourse(courseCode.toUpperCase(), options);

    const resourcesWithoutInternalData = result.resources.map(resource => ({
      ...resource,
      fileKey: undefined,
      fileUrl: undefined,
      canDownload: resource.approved || req.user.role === 'admin' || resource.uploadedBy === req.user.userId
    }));

    logger.info('Resources by course listed - CLOUD GSI: Efficient course queries', {
      userId: req.user.userId,
      courseCode,
      count: result.resources.length,
      cloudBenefit: 'GSI enables fast queries without table scans'
    });

    res.json({
      success: true,
      data: {
        courseCode,
        resources: resourcesWithoutInternalData,
        pagination: {
          hasMore: result.hasMore,
          lastEvaluatedKey: result.lastEvaluatedKey ? 
            encodeURIComponent(JSON.stringify(result.lastEvaluatedKey)) : null,
          limit: options.limit
        }
      },
      cloudConcept: 'DynamoDB GSI enables efficient queries by course code'
    });

  } catch (error) {
    logger.error('Failed to get resources by course', error, {
      userId: req.user?.userId,
      courseCode: req.params?.courseCode
    });

    res.status(500).json({
      success: false,
      message: 'Failed to get resources by course',
      code: 'GET_COURSE_RESOURCES_ERROR'
    });
  }
};

/**
 * 4️⃣ Download Resource - SECURE CLOUD ACCESS
 * @route GET /api/resources/:id/download
 * @access Private
 * 
 * CLOUD CONCEPT: Pre-signed URLs for secure, temporary file access
 * - No file streaming through server (reduces bandwidth)
 * - Time-limited access for security
 * - Direct S3 download for better performance
 */
export const getDownloadUrl = async (req, res) => {
  try {
    const { id: resourceId } = req.params;
    
    // CLOUD CONCEPT: Get metadata from DynamoDB first
    const resource = await getResourceById(resourceId);

    if (!resource) {
      return res.status(404).json({
        success: false,
        message: 'Resource not found',
        code: 'RESOURCE_NOT_FOUND'
      });
    }

    // CLOUD CONCEPT: Authorization check before generating expensive pre-signed URL
    const canDownload = resource.approved || 
                       req.user.role === 'admin' || 
                       resource.uploadedBy === req.user.userId;

    if (!canDownload) {
      await logError(req.user.userId, new Error('Unauthorized download attempt'), {
        resourceId,
        resourceTitle: resource.title,
        userRole: req.user.role,
        ipAddress: req.clientIP
      });

      return res.status(403).json({
        success: false,
        message: 'Access denied to download this resource',
        code: 'DOWNLOAD_ACCESS_DENIED'
      });
    }

    // CLOUD CONCEPT: Generate pre-signed URL for direct S3 download
    // This eliminates server bandwidth usage and improves performance
    const downloadUrl = await generateDownloadUrl(resource.fileKey, 3600); // 1 hour expiry

    // CLOUD CONCEPT: Update download count atomically in DynamoDB
    const newDownloadCount = await incrementDownloadCount(resourceId);

    // Log download event for analytics
    await logResourceEvent(
      req.user.userId,
      resourceId,
      LOG_TYPES.RESOURCE_DOWNLOAD,
      {
        title: resource.title,
        downloadCount: newDownloadCount,
        fileSize: resource.fileSize,
        directDownload: true,
        cloudStorage: 'S3',
        ipAddress: req.clientIP,
        userAgent: req.userAgent
      }
    );

    logger.info('Download URL generated - CLOUD BENEFIT: Direct S3 download', {
      userId: req.user.userId,
      resourceId,
      title: resource.title,
      downloadCount: newDownloadCount,
      cloudBenefit: 'Direct S3 download reduces server bandwidth'
    });

    res.json({
      success: true,
      message: 'Download URL generated successfully',
      data: {
        downloadUrl,
        fileName: resource.fileName,
        fileSize: resource.fileSize,
        fileType: resource.fileType,
        expiresIn: 3600,
        downloadCount: newDownloadCount,
        instructions: {
          method: 'GET',
          note: 'Download file directly from this URL'
        }
      },
      cloudConcept: 'Pre-signed URLs enable direct S3 downloads, reducing server load'
    });

  } catch (error) {
    logger.error('Failed to generate download URL', error, {
      userId: req.user?.userId,
      resourceId: req.params?.id,
      cloudImpact: 'Download URL generation failure prevents file access'
    });

    await logError(req.user?.userId, error, {
      action: 'DOWNLOAD_URL_GENERATION_FAILED',
      resourceId: req.params?.id,
      ipAddress: req.clientIP,
      userAgent: req.userAgent
    });

    res.status(500).json({
      success: false,
      message: 'Failed to generate download URL',
      code: 'DOWNLOAD_URL_ERROR'
    });
  }
};

/**
 * Get single resource details
 * @route GET /api/resources/:id
 * @access Private
 */
export const getResource = async (req, res) => {
  try {
    const { id: resourceId } = req.params;
    const resource = await getResourceById(resourceId);

    if (!resource) {
      return res.status(404).json({
        success: false,
        message: 'Resource not found',
        code: 'RESOURCE_NOT_FOUND'
      });
    }

    // Check access permissions
    const canAccess = resource.approved || 
                     req.user.role === 'admin' || 
                     resource.uploadedBy === req.user.userId;

    if (!canAccess) {
      return res.status(403).json({
        success: false,
        message: 'Access denied to this resource',
        code: 'RESOURCE_ACCESS_DENIED'
      });
    }

    // Log resource view
    await logResourceEvent(
      req.user.userId,
      resourceId,
      LOG_TYPES.RESOURCE_VIEW,
      {
        title: resource.title,
        ipAddress: req.clientIP,
        userAgent: req.userAgent
      }
    );

    // Remove internal fields
    const publicResource = {
      ...resource,
      fileKey: undefined,
      fileUrl: undefined,
      canDownload: canAccess,
      uploadedByCurrentUser: resource.uploadedBy === req.user.userId
    };

    res.json({
      success: true,
      data: { resource: publicResource }
    });

  } catch (error) {
    logger.error('Failed to get resource', error, {
      userId: req.user?.userId,
      resourceId: req.params?.id
    });

    res.status(500).json({
      success: false,
      message: 'Failed to get resource',
      code: 'GET_RESOURCE_ERROR'
    });
  }
};

/**
 * Delete resource - CLOUD CLEANUP
 * @route DELETE /api/resources/:id
 * @access Private (Owner or Admin)
 * 
 * CLOUD CONCEPT: Clean up both metadata and storage
 */
export const deleteResourceById = async (req, res) => {
  try {
    const { id: resourceId } = req.params;
    const resource = await getResourceById(resourceId);

    if (!resource) {
      return res.status(404).json({
        success: false,
        message: 'Resource not found',
        code: 'RESOURCE_NOT_FOUND'
      });
    }

    // Check permissions
    if (req.user.role !== 'admin' && resource.uploadedBy !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied to delete this resource',
        code: 'DELETE_ACCESS_DENIED'
      });
    }

    // CLOUD CONCEPT: Clean up both S3 object and DynamoDB record
    try {
      // Delete file from S3
      await deleteFile(resource.fileKey);
      console.log(`🗑️  S3 object deleted: ${resource.fileKey}`);
    } catch (s3Error) {
      console.warn(`⚠️  Could not delete S3 object: ${s3Error.message}`);
      // Continue with metadata deletion even if S3 deletion fails
    }

    // Delete metadata from DynamoDB
    await deleteResource(resourceId);

    // Log deletion
    await logResourceEvent(
      req.user.userId,
      resourceId,
      LOG_TYPES.RESOURCE_DELETE,
      {
        title: resource.title,
        s3Key: resource.fileKey,
        cloudCleanup: 'Both S3 and DynamoDB',
        ipAddress: req.clientIP,
        userAgent: req.userAgent
      }
    );

    logger.info('Resource deleted - CLOUD CLEANUP: S3 + DynamoDB', {
      userId: req.user.userId,
      resourceId,
      title: resource.title,
      s3Key: resource.fileKey,
      cloudBenefit: 'Complete cleanup prevents storage cost accumulation'
    });

    res.json({
      success: true,
      message: 'Resource deleted successfully',
      cloudConcept: 'Complete cleanup of both S3 storage and DynamoDB metadata'
    });

  } catch (error) {
    logger.error('Failed to delete resource', error, {
      userId: req.user?.userId,
      resourceId: req.params?.id,
      cloudImpact: 'Incomplete deletion may leave orphaned S3 objects'
    });

    res.status(500).json({
      success: false,
      message: 'Failed to delete resource',
      code: 'DELETE_RESOURCE_ERROR'
    });
  }
};

// Admin-only endpoints

/**
 * Get pending resources (admin only)
 * @route GET /api/resources/admin/pending
 * @access Admin
 */
export const getPendingResourcesController = async (req, res) => {
  try {
    const options = {
      limit: parseInt(req.query.limit) || 20,
      lastEvaluatedKey: req.query.lastEvaluatedKey ? 
        JSON.parse(decodeURIComponent(req.query.lastEvaluatedKey)) : null
    };

    const result = await getPendingResources(options);

    res.json({
      success: true,
      data: {
        resources: result.resources.map(resource => ({
          ...resource,
          fileKey: undefined,
          fileUrl: undefined
        })),
        pagination: {
          hasMore: result.hasMore,
          lastEvaluatedKey: result.lastEvaluatedKey ? 
            encodeURIComponent(JSON.stringify(result.lastEvaluatedKey)) : null,
          limit: options.limit
        }
      }
    });

  } catch (error) {
    logger.error('Failed to get pending resources', error, {
      userId: req.user?.userId
    });

    res.status(500).json({
      success: false,
      message: 'Failed to get pending resources',
      code: 'GET_PENDING_RESOURCES_ERROR'
    });
  }
};

/**
 * Approve resource (admin only)
 * @route PUT /api/resources/:id/approve
 * @access Admin
 */
export const approveResourceById = async (req, res) => {
  try {
    const { id: resourceId } = req.params;
    const resource = await getResourceById(resourceId);

    if (!resource) {
      return res.status(404).json({
        success: false,
        message: 'Resource not found',
        code: 'RESOURCE_NOT_FOUND'
      });
    }

    const approvedResource = await approveResource(resourceId, req.user.userId);

    // Log approval
    await logResourceEvent(
      req.user.userId,
      resourceId,
      LOG_TYPES.RESOURCE_APPROVE,
      {
        title: resource.title,
        uploadedBy: resource.uploadedBy,
        ipAddress: req.clientIP,
        userAgent: req.userAgent
      }
    );

    logger.info('Resource approved', {
      adminId: req.user.userId,
      resourceId,
      title: resource.title
    });

    res.json({
      success: true,
      message: 'Resource approved successfully',
      data: { 
        resource: {
          ...approvedResource,
          fileKey: undefined,
          fileUrl: undefined
        }
      }
    });

  } catch (error) {
    logger.error('Failed to approve resource', error, {
      userId: req.user?.userId,
      resourceId: req.params?.id
    });

    res.status(500).json({
      success: false,
      message: 'Failed to approve resource',
      code: 'APPROVE_RESOURCE_ERROR'
    });
  }
};

/**
 * Get cloud storage statistics (admin only)
 * @route GET /api/resources/admin/cloud-stats
 * @access Admin
 */
export const getCloudStatistics = async (req, res) => {
  try {
    // Get DynamoDB statistics
    const dbStats = await getResourceStatistics();
    
    // Get S3 statistics
    const s3Stats = await getBucketStatistics();

    logger.info('Cloud statistics retrieved', {
      adminId: req.user.userId,
      dbResources: dbStats.total,
      s3Objects: s3Stats.totalObjects,
      s3SizeMB: Math.round(s3Stats.totalSize / (1024 * 1024))
    });

    res.json({
      success: true,
      data: {
        database: {
          service: 'DynamoDB',
          ...dbStats
        },
        storage: {
          service: 'S3',
          bucketName: process.env.S3_BUCKET_NAME,
          ...s3Stats,
          totalSizeMB: Math.round(s3Stats.totalSize / (1024 * 1024))
        },
        cloudBenefits: [
          'Unlimited scalability',
          'Pay-per-use pricing',
          'High availability and durability',
          'Automatic backups and versioning'
        ]
      },
      cloudConcept: 'Cloud services provide detailed usage metrics for cost optimization'
    });

  } catch (error) {
    logger.error('Failed to get cloud statistics', error, {
      userId: req.user?.userId
    });

    res.status(500).json({
      success: false,
      message: 'Failed to get cloud statistics',
      code: 'GET_CLOUD_STATS_ERROR'
    });
  }
};