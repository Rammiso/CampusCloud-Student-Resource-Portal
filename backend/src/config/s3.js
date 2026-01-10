/**
 * S3 Service Configuration - Cloud-Native Object Storage
 * 
 * This module demonstrates cloud computing object storage concepts:
 * - SEPARATION OF COMPUTE AND STORAGE: Files stored in S3, not on server
 * - DIRECT-TO-S3 UPLOADS: Clients upload directly to S3 using pre-signed URLs
 * - STATELESS BACKEND: No file handling on server, only metadata management
 * - SCALABLE STORAGE: S3 handles unlimited file storage automatically
 * - REDUCED SERVER LOAD: Pre-signed URLs eliminate server file processing
 */

import { 
  CreateBucketCommand, 
  HeadBucketCommand,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  ListObjectsV2Command,
  PutBucketPolicyCommand
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { s3Client, s3Config } from './aws.js';

// S3 Bucket Organization - Cloud-Native Folder Structure
export const S3_PREFIXES = {
  RESOURCES: 'resources/',
  PDF: 'resources/pdf/',
  DOCS: 'resources/docs/',
  EXAMS: 'resources/exams/',
  IMAGES: 'resources/images/',
  ARCHIVES: 'resources/archives/'
};

// Allowed file types with their S3 prefixes
export const FILE_TYPE_MAPPING = {
  'application/pdf': S3_PREFIXES.PDF,
  'application/msword': S3_PREFIXES.DOCS,
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': S3_PREFIXES.DOCS,
  'application/vnd.ms-powerpoint': S3_PREFIXES.DOCS,
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': S3_PREFIXES.DOCS,
  'text/plain': S3_PREFIXES.DOCS,
  'application/zip': S3_PREFIXES.ARCHIVES,
  'application/x-rar-compressed': S3_PREFIXES.ARCHIVES,
  'image/jpeg': S3_PREFIXES.IMAGES,
  'image/png': S3_PREFIXES.IMAGES
};

/**
 * Initialize S3 bucket with cloud-native security
 * Creates the bucket if it doesn't exist and sets up proper access controls
 * CLOUD CONCEPT: Infrastructure as Code - automated resource provisioning
 * @returns {Promise<boolean>} - Success status
 */
export const initializeBucket = async () => {
  try {
    console.log(`🪣 Initializing S3 bucket: ${s3Config.bucketName}`);
    
    // Check if bucket exists
    try {
      await s3Client.send(new HeadBucketCommand({ 
        Bucket: s3Config.bucketName 
      }));
      console.log(`✅ S3 bucket already exists: ${s3Config.bucketName}`);
    } catch (error) {
      if (error.name === 'NotFound' || error.$metadata?.httpStatusCode === 404) {
        // Bucket doesn't exist, create it
        await s3Client.send(new CreateBucketCommand({ 
          Bucket: s3Config.bucketName 
        }));
        console.log(`✅ S3 bucket created successfully: ${s3Config.bucketName}`);
        
        // Set bucket policy to deny public access (security best practice)
        await setBucketPolicy();
      } else {
        throw error;
      }
    }
    
    // Create logical folder structure by uploading placeholder objects
    await createFolderStructure();
    
    return true;
  } catch (error) {
    console.error(`❌ Error initializing S3 bucket:`, error.message);
    throw error;
  }
};

/**
 * Set bucket policy to deny public access
 * CLOUD CONCEPT: Security by default - no public access to sensitive files
 */
const setBucketPolicy = async () => {
  try {
    const bucketPolicy = {
      Version: '2012-10-17',
      Statement: [
        {
          Sid: 'DenyPublicAccess',
          Effect: 'Deny',
          Principal: '*',
          Action: 's3:GetObject',
          Resource: `arn:aws:s3:::${s3Config.bucketName}/*`,
          Condition: {
            StringNotEquals: {
              'aws:PrincipalServiceName': ['lambda.amazonaws.com', 'ec2.amazonaws.com']
            }
          }
        }
      ]
    };

    await s3Client.send(new PutBucketPolicyCommand({
      Bucket: s3Config.bucketName,
      Policy: JSON.stringify(bucketPolicy)
    }));
    
    console.log('🔒 Bucket policy set - public access denied');
  } catch (error) {
    // LocalStack might not support bucket policies, continue anyway
    console.log('⚠️  Bucket policy not set (LocalStack limitation)');
  }
};

/**
 * Create logical folder structure in S3
 * CLOUD CONCEPT: Object storage organization using prefixes
 */
const createFolderStructure = async () => {
  try {
    const folders = Object.values(S3_PREFIXES);
    
    for (const folder of folders) {
      // Create a placeholder object to establish the folder structure
      await s3Client.send(new PutObjectCommand({
        Bucket: s3Config.bucketName,
        Key: `${folder}.keep`,
        Body: 'This file maintains the folder structure',
        ContentType: 'text/plain',
        Metadata: {
          'purpose': 'folder-structure',
          'created-at': new Date().toISOString()
        }
      }));
    }
    
    console.log('📁 S3 folder structure created');
  } catch (error) {
    console.log('⚠️  Could not create folder structure:', error.message);
  }
};

/**
 * Generate a pre-signed URL for file upload - CORE CLOUD CONCEPT
 * CLOUD CONCEPT: Direct-to-S3 uploads reduce server load and improve scalability
 * Client uploads directly to S3, server only provides secure temporary access
 * @param {string} key - S3 object key (file path)
 * @param {string} contentType - MIME type of the file
 * @param {number} expiresIn - URL expiration time in seconds
 * @returns {Promise<string>} - Pre-signed upload URL
 */
export const generateUploadUrl = async (key, contentType, expiresIn = s3Config.presignedUrlExpires) => {
  try {
    // CLOUD CONCEPT: Pre-signed URLs provide temporary, secure access without exposing credentials
    const command = new PutObjectCommand({
      Bucket: s3Config.bucketName,
      Key: key,
      ContentType: contentType,
      // Add metadata for tracking and compliance
      Metadata: {
        'uploaded-at': new Date().toISOString(),
        'content-type': contentType,
        'upload-method': 'presigned-url'
      }
    });

    const uploadUrl = await getSignedUrl(s3Client, command, { expiresIn });
    
    console.log(`📤 Generated upload URL for: ${key} (expires in ${expiresIn}s)`);
    console.log(`🌩️  CLOUD BENEFIT: Direct upload reduces server bandwidth and processing`);
    
    return uploadUrl;
  } catch (error) {
    console.error(`❌ Error generating upload URL for ${key}:`, error.message);
    throw error;
  }
};

/**
 * Generate a pre-signed URL for file download - SECURE ACCESS CONTROL
 * CLOUD CONCEPT: Temporary access URLs maintain security while enabling direct downloads
 * @param {string} key - S3 object key (file path)
 * @param {number} expiresIn - URL expiration time in seconds
 * @returns {Promise<string>} - Pre-signed download URL
 */
export const generateDownloadUrl = async (key, expiresIn = s3Config.presignedUrlExpires) => {
  try {
    // CLOUD CONCEPT: Pre-signed GET URLs provide secure, time-limited access to private objects
    const command = new GetObjectCommand({
      Bucket: s3Config.bucketName,
      Key: key
    });

    const downloadUrl = await getSignedUrl(s3Client, command, { expiresIn });
    
    console.log(`📥 Generated download URL for: ${key} (expires in ${expiresIn}s)`);
    console.log(`🌩️  CLOUD BENEFIT: Direct download from S3 reduces server load`);
    
    return downloadUrl;
  } catch (error) {
    console.error(`❌ Error generating download URL for ${key}:`, error.message);
    throw error;
  }
};

/**
 * Upload a file directly to S3
 * @param {string} key - S3 object key (file path)
 * @param {Buffer} body - File content
 * @param {string} contentType - MIME type of the file
 * @param {Object} metadata - Additional metadata
 * @returns {Promise<Object>} - Upload result
 */
export const uploadFile = async (key, body, contentType, metadata = {}) => {
  try {
    const command = new PutObjectCommand({
      Bucket: s3Config.bucketName,
      Key: key,
      Body: body,
      ContentType: contentType,
      Metadata: {
        'uploaded-at': new Date().toISOString(),
        'content-type': contentType,
        ...metadata
      }
    });

    const result = await s3Client.send(command);
    
    console.log(`✅ File uploaded successfully: ${key}`);
    return {
      key,
      etag: result.ETag,
      location: `s3://${s3Config.bucketName}/${key}`,
      url: await generateDownloadUrl(key)
    };
  } catch (error) {
    console.error(`❌ Error uploading file ${key}:`, error.message);
    throw error;
  }
};

/**
 * Delete a file from S3
 * @param {string} key - S3 object key (file path)
 * @returns {Promise<boolean>} - Success status
 */
export const deleteFile = async (key) => {
  try {
    await s3Client.send(new DeleteObjectCommand({
      Bucket: s3Config.bucketName,
      Key: key
    }));
    
    console.log(`🗑️  File deleted successfully: ${key}`);
    return true;
  } catch (error) {
    console.error(`❌ Error deleting file ${key}:`, error.message);
    throw error;
  }
};

/**
 * List files in a specific folder
 * @param {string} prefix - Folder prefix (e.g., 'resources/', 'profiles/')
 * @param {number} maxKeys - Maximum number of keys to return
 * @returns {Promise<Array>} - Array of file objects
 */
export const listFiles = async (prefix = '', maxKeys = 1000) => {
  try {
    const command = new ListObjectsV2Command({
      Bucket: s3Config.bucketName,
      Prefix: prefix,
      MaxKeys: maxKeys
    });

    const result = await s3Client.send(command);
    
    const files = (result.Contents || []).map(object => ({
      key: object.Key,
      size: object.Size,
      lastModified: object.LastModified,
      etag: object.ETag
    }));

    console.log(`📋 Listed ${files.length} files with prefix: ${prefix}`);
    return files;
  } catch (error) {
    console.error(`❌ Error listing files with prefix ${prefix}:`, error.message);
    throw error;
  }
};

/**
 * Generate S3 object key for resource files - CLOUD-NATIVE ORGANIZATION
 * CLOUD CONCEPT: Hierarchical object naming for scalability and organization
 * Uses logical prefixes to organize files by type, date, and user
 * @param {string} userId - User ID who uploaded the file
 * @param {string} resourceId - Resource ID
 * @param {string} originalName - Original file name
 * @param {string} contentType - MIME type for proper folder organization
 * @returns {string} - S3 object key with proper prefix
 */
export const generateResourceKey = (userId, resourceId, originalName, contentType) => {
  const timestamp = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
  const extension = originalName.split('.').pop().toLowerCase();
  
  // CLOUD CONCEPT: Use content-type to determine storage prefix for better organization
  const prefix = FILE_TYPE_MAPPING[contentType] || S3_PREFIXES.RESOURCES;
  
  // CLOUD CONCEPT: Hierarchical naming: prefix/date/user/resource.extension
  // This enables efficient querying and organization at scale
  return `${prefix}${timestamp}/${userId}/${resourceId}.${extension}`;
};

/**
 * Validate file type and size for cloud storage
 * CLOUD CONCEPT: Input validation prevents storage abuse and maintains quality
 * @param {string} fileName - Original file name
 * @param {string} contentType - MIME type
 * @param {number} fileSize - File size in bytes
 * @returns {Object} - Validation result
 */
export const validateFileForUpload = (fileName, contentType, fileSize) => {
  const maxSize = 50 * 1024 * 1024; // 50MB limit for cloud storage efficiency
  const allowedTypes = Object.keys(FILE_TYPE_MAPPING);
  
  // Validate file size
  if (fileSize > maxSize) {
    return {
      valid: false,
      error: `File size exceeds ${Math.round(maxSize / (1024 * 1024))}MB limit`,
      code: 'FILE_TOO_LARGE'
    };
  }
  
  // Validate content type
  if (!allowedTypes.includes(contentType)) {
    return {
      valid: false,
      error: `File type ${contentType} not allowed`,
      code: 'INVALID_FILE_TYPE',
      allowedTypes
    };
  }
  
  // Validate file extension matches content type
  const extension = fileName.split('.').pop().toLowerCase();
  const expectedExtensions = {
    'application/pdf': ['pdf'],
    'application/msword': ['doc'],
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['docx'],
    'application/vnd.ms-powerpoint': ['ppt'],
    'application/vnd.openxmlformats-officedocument.presentationml.presentation': ['pptx'],
    'text/plain': ['txt'],
    'application/zip': ['zip'],
    'application/x-rar-compressed': ['rar'],
    'image/jpeg': ['jpg', 'jpeg'],
    'image/png': ['png']
  };
  
  const validExtensions = expectedExtensions[contentType] || [];
  if (validExtensions.length > 0 && !validExtensions.includes(extension)) {
    return {
      valid: false,
      error: `File extension .${extension} does not match content type ${contentType}`,
      code: 'EXTENSION_MISMATCH'
    };
  }
  
  return { valid: true };
};

/**
 * Generate S3 object key for profile pictures
 * @param {string} userId - User ID
 * @param {string} originalName - Original file name
 * @returns {string} - S3 object key
 */
export const generateProfileKey = (userId, originalName) => {
  const extension = originalName.split('.').pop();
  return `profiles/${userId}/avatar.${extension}`;
};

/**
 * Get file metadata from S3
 * @param {string} key - S3 object key
 * @returns {Promise<Object>} - File metadata
 */
export const getFileMetadata = async (key) => {
  try {
    const command = new GetObjectCommand({
      Bucket: s3Config.bucketName,
      Key: key
    });

    const result = await s3Client.send(command);
    
    return {
      contentType: result.ContentType,
      contentLength: result.ContentLength,
      lastModified: result.LastModified,
      etag: result.ETag,
      metadata: result.Metadata
    };
  } catch (error) {
    console.error(`❌ Error getting metadata for ${key}:`, error.message);
    throw error;
  }
};

/**
 * Get S3 bucket statistics - CLOUD MONITORING
 * CLOUD CONCEPT: Monitor cloud resource usage for cost optimization
 * @returns {Promise<Object>} - Bucket statistics
 */
export const getBucketStatistics = async () => {
  try {
    const stats = {
      totalObjects: 0,
      totalSize: 0,
      objectsByType: {},
      oldestObject: null,
      newestObject: null
    };
    
    // List all objects in bucket
    const command = new ListObjectsV2Command({
      Bucket: s3Config.bucketName
    });
    
    const result = await s3Client.send(command);
    const objects = result.Contents || [];
    
    stats.totalObjects = objects.length;
    
    objects.forEach(obj => {
      stats.totalSize += obj.Size || 0;
      
      // Categorize by prefix
      const prefix = obj.Key.split('/')[0];
      stats.objectsByType[prefix] = (stats.objectsByType[prefix] || 0) + 1;
      
      // Track oldest and newest
      if (!stats.oldestObject || obj.LastModified < stats.oldestObject) {
        stats.oldestObject = obj.LastModified;
      }
      if (!stats.newestObject || obj.LastModified > stats.newestObject) {
        stats.newestObject = obj.LastModified;
      }
    });
    
    console.log(`📊 Bucket statistics: ${stats.totalObjects} objects, ${Math.round(stats.totalSize / (1024 * 1024))}MB total`);
    return stats;
  } catch (error) {
    console.error('❌ Error getting bucket statistics:', error.message);
    throw error;
  }
};

/**
 * Clean up expired or orphaned objects - CLOUD COST OPTIMIZATION
 * CLOUD CONCEPT: Automated cleanup prevents storage cost accumulation
 * @param {number} daysOld - Delete objects older than this many days
 * @returns {Promise<number>} - Number of objects deleted
 */
export const cleanupOldObjects = async (daysOld = 90) => {
  try {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);
    
    const command = new ListObjectsV2Command({
      Bucket: s3Config.bucketName
    });
    
    const result = await s3Client.send(command);
    const objects = result.Contents || [];
    
    let deletedCount = 0;
    
    for (const obj of objects) {
      if (obj.LastModified < cutoffDate && !obj.Key.endsWith('.keep')) {
        await deleteFile(obj.Key);
        deletedCount++;
      }
    }
    
    console.log(`🧹 Cleaned up ${deletedCount} old objects from S3`);
    return deletedCount;
  } catch (error) {
    console.error('❌ Error during cleanup:', error.message);
    throw error;
  }
};