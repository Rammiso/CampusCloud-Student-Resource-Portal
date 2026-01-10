/**
 * Resource Service - DynamoDB Operations
 * 
 * This service handles all resource-related database operations using DynamoDB
 * Implements cloud-native patterns for academic resource management:
 * - Course-based partitioning using GSI
 * - Metadata storage with S3 file references
 * - Download tracking and analytics
 * - Approval workflow management
 */

import { 
  PutCommand, 
  GetCommand, 
  UpdateCommand, 
  DeleteCommand, 
  QueryCommand,
  ScanCommand 
} from '@aws-sdk/lib-dynamodb';
import { docClient, tableNames } from '../config/aws.js';
import { v4 as uuidv4 } from 'uuid';

/**
 * Create a new resource
 * @param {Object} resourceData - Resource data
 * @returns {Promise<Object>} - Created resource
 */
export const createResource = async (resourceData) => {
  try {
    const resourceId = uuidv4();
    const timestamp = new Date().toISOString();
    
    const resource = {
      resourceId,
      title: resourceData.title,
      description: resourceData.description || '',
      courseCode: resourceData.courseCode,
      department: resourceData.department || '',
      fileUrl: resourceData.fileUrl, // S3 URL
      fileKey: resourceData.fileKey, // S3 object key
      fileName: resourceData.fileName,
      fileSize: resourceData.fileSize,
      fileType: resourceData.fileType,
      mimeType: resourceData.mimeType,
      uploadedBy: resourceData.uploadedBy,
      approved: false, // Default to not approved
      approvedBy: null,
      approvedAt: null,
      downloadCount: 0,
      isActive: true,
      createdAt: timestamp,
      updatedAt: timestamp
    };

    await docClient.send(new PutCommand({
      TableName: tableNames.RESOURCES,
      Item: resource,
      ConditionExpression: 'attribute_not_exists(resourceId)'
    }));

    console.log(`✅ Resource created successfully: ${resource.title}`);
    return resource;
  } catch (error) {
    console.error('❌ Error creating resource:', error.message);
    throw error;
  }
};

/**
 * Get resource by ID
 * @param {string} resourceId - Resource ID
 * @returns {Promise<Object|null>} - Resource data
 */
export const getResourceById = async (resourceId) => {
  try {
    const result = await docClient.send(new GetCommand({
      TableName: tableNames.RESOURCES,
      Key: { resourceId }
    }));

    return result.Item || null;
  } catch (error) {
    console.error(`❌ Error getting resource by ID ${resourceId}:`, error.message);
    throw error;
  }
};

/**
 * Get resources by course code using GSI
 * @param {string} courseCode - Course code
 * @param {Object} options - Query options
 * @returns {Promise<Object>} - Resources list with pagination
 */
export const getResourcesByCourse = async (courseCode, options = {}) => {
  try {
    const { 
      limit = 20, 
      lastEvaluatedKey = null, 
      approvedOnly = true 
    } = options;

    const params = {
      TableName: tableNames.RESOURCES,
      IndexName: 'CourseIndex',
      KeyConditionExpression: 'courseCode = :courseCode',
      ExpressionAttributeValues: {
        ':courseCode': courseCode
      },
      ScanIndexForward: false, // Sort by createdAt descending
      Limit: limit
    };

    // Add filter for approved resources only
    if (approvedOnly) {
      params.FilterExpression = 'approved = :approved AND isActive = :isActive';
      params.ExpressionAttributeValues[':approved'] = true;
      params.ExpressionAttributeValues[':isActive'] = true;
    }

    if (lastEvaluatedKey) {
      params.ExclusiveStartKey = lastEvaluatedKey;
    }

    const result = await docClient.send(new QueryCommand(params));

    console.log(`✅ Retrieved ${result.Items.length} resources for course: ${courseCode}`);
    
    return {
      resources: result.Items || [],
      lastEvaluatedKey: result.LastEvaluatedKey || null,
      hasMore: !!result.LastEvaluatedKey
    };
  } catch (error) {
    console.error(`❌ Error getting resources for course ${courseCode}:`, error.message);
    throw error;
  }
};

/**
 * Get all resources with filtering and pagination
 * @param {Object} options - Query options
 * @returns {Promise<Object>} - Resources list with pagination
 */
export const getAllResources = async (options = {}) => {
  try {
    const { 
      limit = 20, 
      lastEvaluatedKey = null, 
      approvedOnly = true,
      department = null,
      fileType = null
    } = options;

    const params = {
      TableName: tableNames.RESOURCES,
      Limit: limit
    };

    // Build filter expression
    const filterExpressions = [];
    const expressionAttributeValues = {};

    if (approvedOnly) {
      filterExpressions.push('approved = :approved');
      expressionAttributeValues[':approved'] = true;
    }

    filterExpressions.push('isActive = :isActive');
    expressionAttributeValues[':isActive'] = true;

    if (department) {
      filterExpressions.push('department = :department');
      expressionAttributeValues[':department'] = department;
    }

    if (fileType) {
      filterExpressions.push('fileType = :fileType');
      expressionAttributeValues[':fileType'] = fileType;
    }

    if (filterExpressions.length > 0) {
      params.FilterExpression = filterExpressions.join(' AND ');
      params.ExpressionAttributeValues = expressionAttributeValues;
    }

    if (lastEvaluatedKey) {
      params.ExclusiveStartKey = lastEvaluatedKey;
    }

    const result = await docClient.send(new ScanCommand(params));

    console.log(`✅ Retrieved ${result.Items.length} resources`);
    
    return {
      resources: result.Items || [],
      lastEvaluatedKey: result.LastEvaluatedKey || null,
      hasMore: !!result.LastEvaluatedKey
    };
  } catch (error) {
    console.error('❌ Error getting all resources:', error.message);
    throw error;
  }
};

/**
 * Get resources uploaded by a specific user
 * @param {string} userId - User ID
 * @param {Object} options - Query options
 * @returns {Promise<Object>} - Resources list with pagination
 */
export const getResourcesByUser = async (userId, options = {}) => {
  try {
    const { limit = 20, lastEvaluatedKey = null } = options;

    const params = {
      TableName: tableNames.RESOURCES,
      FilterExpression: 'uploadedBy = :userId AND isActive = :isActive',
      ExpressionAttributeValues: {
        ':userId': userId,
        ':isActive': true
      },
      Limit: limit
    };

    if (lastEvaluatedKey) {
      params.ExclusiveStartKey = lastEvaluatedKey;
    }

    const result = await docClient.send(new ScanCommand(params));

    console.log(`✅ Retrieved ${result.Items.length} resources for user: ${userId}`);
    
    return {
      resources: result.Items || [],
      lastEvaluatedKey: result.LastEvaluatedKey || null,
      hasMore: !!result.LastEvaluatedKey
    };
  } catch (error) {
    console.error(`❌ Error getting resources for user ${userId}:`, error.message);
    throw error;
  }
};

/**
 * Update resource
 * @param {string} resourceId - Resource ID
 * @param {Object} updateData - Data to update
 * @returns {Promise<Object>} - Updated resource
 */
export const updateResource = async (resourceId, updateData) => {
  try {
    const updateExpressions = [];
    const expressionAttributeNames = {};
    const expressionAttributeValues = {};

    // Fields that can be updated
    const allowedFields = [
      'title', 'description', 'courseCode', 'department'
    ];

    allowedFields.forEach(field => {
      if (updateData[field] !== undefined) {
        updateExpressions.push(`#${field} = :${field}`);
        expressionAttributeNames[`#${field}`] = field;
        expressionAttributeValues[`:${field}`] = updateData[field];
      }
    });

    // Always update the updatedAt timestamp
    updateExpressions.push('#updatedAt = :updatedAt');
    expressionAttributeNames['#updatedAt'] = 'updatedAt';
    expressionAttributeValues[':updatedAt'] = new Date().toISOString();

    if (updateExpressions.length === 1) { // Only updatedAt
      throw new Error('No valid fields to update');
    }

    const result = await docClient.send(new UpdateCommand({
      TableName: tableNames.RESOURCES,
      Key: { resourceId },
      UpdateExpression: `SET ${updateExpressions.join(', ')}`,
      ExpressionAttributeNames: expressionAttributeNames,
      ExpressionAttributeValues: expressionAttributeValues,
      ConditionExpression: 'attribute_exists(resourceId)',
      ReturnValues: 'ALL_NEW'
    }));

    console.log(`✅ Resource updated successfully: ${resourceId}`);
    return result.Attributes;
  } catch (error) {
    console.error(`❌ Error updating resource ${resourceId}:`, error.message);
    throw error;
  }
};

/**
 * Approve resource (admin function)
 * @param {string} resourceId - Resource ID
 * @param {string} approvedBy - Admin user ID
 * @returns {Promise<Object>} - Updated resource
 */
export const approveResource = async (resourceId, approvedBy) => {
  try {
    const result = await docClient.send(new UpdateCommand({
      TableName: tableNames.RESOURCES,
      Key: { resourceId },
      UpdateExpression: 'SET approved = :approved, approvedBy = :approvedBy, approvedAt = :approvedAt, updatedAt = :updatedAt',
      ExpressionAttributeValues: {
        ':approved': true,
        ':approvedBy': approvedBy,
        ':approvedAt': new Date().toISOString(),
        ':updatedAt': new Date().toISOString()
      },
      ConditionExpression: 'attribute_exists(resourceId)',
      ReturnValues: 'ALL_NEW'
    }));

    console.log(`✅ Resource approved successfully: ${resourceId}`);
    return result.Attributes;
  } catch (error) {
    console.error(`❌ Error approving resource ${resourceId}:`, error.message);
    throw error;
  }
};

/**
 * Reject resource (admin function)
 * @param {string} resourceId - Resource ID
 * @returns {Promise<Object>} - Updated resource
 */
export const rejectResource = async (resourceId) => {
  try {
    const result = await docClient.send(new UpdateCommand({
      TableName: tableNames.RESOURCES,
      Key: { resourceId },
      UpdateExpression: 'SET approved = :approved, updatedAt = :updatedAt',
      ExpressionAttributeValues: {
        ':approved': false,
        ':updatedAt': new Date().toISOString()
      },
      ConditionExpression: 'attribute_exists(resourceId)',
      ReturnValues: 'ALL_NEW'
    }));

    console.log(`✅ Resource rejected: ${resourceId}`);
    return result.Attributes;
  } catch (error) {
    console.error(`❌ Error rejecting resource ${resourceId}:`, error.message);
    throw error;
  }
};

/**
 * Increment download count
 * @param {string} resourceId - Resource ID
 * @returns {Promise<number>} - New download count
 */
export const incrementDownloadCount = async (resourceId) => {
  try {
    const result = await docClient.send(new UpdateCommand({
      TableName: tableNames.RESOURCES,
      Key: { resourceId },
      UpdateExpression: 'ADD downloadCount :increment SET updatedAt = :updatedAt',
      ExpressionAttributeValues: {
        ':increment': 1,
        ':updatedAt': new Date().toISOString()
      },
      ConditionExpression: 'attribute_exists(resourceId)',
      ReturnValues: 'ALL_NEW'
    }));

    const newCount = result.Attributes.downloadCount;
    console.log(`✅ Download count incremented to ${newCount} for resource: ${resourceId}`);
    return newCount;
  } catch (error) {
    console.error(`❌ Error incrementing download count for resource ${resourceId}:`, error.message);
    throw error;
  }
};

/**
 * Delete resource (soft delete)
 * @param {string} resourceId - Resource ID
 * @returns {Promise<boolean>} - Success status
 */
export const deleteResource = async (resourceId) => {
  try {
    await docClient.send(new UpdateCommand({
      TableName: tableNames.RESOURCES,
      Key: { resourceId },
      UpdateExpression: 'SET isActive = :isActive, updatedAt = :updatedAt',
      ExpressionAttributeValues: {
        ':isActive': false,
        ':updatedAt': new Date().toISOString()
      },
      ConditionExpression: 'attribute_exists(resourceId)'
    }));

    console.log(`✅ Resource soft deleted: ${resourceId}`);
    return true;
  } catch (error) {
    console.error(`❌ Error deleting resource ${resourceId}:`, error.message);
    throw error;
  }
};

/**
 * Permanently delete resource (hard delete)
 * @param {string} resourceId - Resource ID
 * @returns {Promise<boolean>} - Success status
 */
export const permanentlyDeleteResource = async (resourceId) => {
  try {
    await docClient.send(new DeleteCommand({
      TableName: tableNames.RESOURCES,
      Key: { resourceId },
      ConditionExpression: 'attribute_exists(resourceId)'
    }));

    console.log(`✅ Resource permanently deleted: ${resourceId}`);
    return true;
  } catch (error) {
    console.error(`❌ Error permanently deleting resource ${resourceId}:`, error.message);
    throw error;
  }
};

/**
 * Get pending resources (admin function)
 * @param {Object} options - Query options
 * @returns {Promise<Object>} - Pending resources list
 */
export const getPendingResources = async (options = {}) => {
  try {
    const { limit = 20, lastEvaluatedKey = null } = options;

    const params = {
      TableName: tableNames.RESOURCES,
      FilterExpression: 'approved = :approved AND isActive = :isActive',
      ExpressionAttributeValues: {
        ':approved': false,
        ':isActive': true
      },
      Limit: limit
    };

    if (lastEvaluatedKey) {
      params.ExclusiveStartKey = lastEvaluatedKey;
    }

    const result = await docClient.send(new ScanCommand(params));

    console.log(`✅ Retrieved ${result.Items.length} pending resources`);
    
    return {
      resources: result.Items || [],
      lastEvaluatedKey: result.LastEvaluatedKey || null,
      hasMore: !!result.LastEvaluatedKey
    };
  } catch (error) {
    console.error('❌ Error getting pending resources:', error.message);
    throw error;
  }
};

/**
 * Search resources by title or description
 * @param {string} searchTerm - Search term
 * @param {Object} options - Search options
 * @returns {Promise<Array>} - Array of matching resources
 */
export const searchResources = async (searchTerm, options = {}) => {
  try {
    const { approvedOnly = true, limit = 20 } = options;

    const filterExpressions = ['isActive = :isActive'];
    const expressionAttributeValues = {
      ':isActive': true,
      ':searchTerm': searchTerm.toLowerCase()
    };

    if (approvedOnly) {
      filterExpressions.push('approved = :approved');
      expressionAttributeValues[':approved'] = true;
    }

    // Search in title and description
    filterExpressions.push('(contains(#title, :searchTerm) OR contains(description, :searchTerm))');

    const result = await docClient.send(new ScanCommand({
      TableName: tableNames.RESOURCES,
      FilterExpression: filterExpressions.join(' AND '),
      ExpressionAttributeNames: {
        '#title': 'title' // 'title' might be a reserved word
      },
      ExpressionAttributeValues: expressionAttributeValues,
      Limit: limit
    }));

    console.log(`✅ Found ${result.Items.length} resources matching: ${searchTerm}`);
    return result.Items || [];
  } catch (error) {
    console.error(`❌ Error searching resources with term ${searchTerm}:`, error.message);
    throw error;
  }
};

/**
 * Get resource statistics
 * @returns {Promise<Object>} - Resource statistics
 */
export const getResourceStatistics = async () => {
  try {
    // Get total resources
    const totalResult = await docClient.send(new ScanCommand({
      TableName: tableNames.RESOURCES,
      FilterExpression: 'isActive = :isActive',
      ExpressionAttributeValues: {
        ':isActive': true
      },
      Select: 'COUNT'
    }));

    // Get approved resources
    const approvedResult = await docClient.send(new ScanCommand({
      TableName: tableNames.RESOURCES,
      FilterExpression: 'approved = :approved AND isActive = :isActive',
      ExpressionAttributeValues: {
        ':approved': true,
        ':isActive': true
      },
      Select: 'COUNT'
    }));

    // Get pending resources
    const pendingResult = await docClient.send(new ScanCommand({
      TableName: tableNames.RESOURCES,
      FilterExpression: 'approved = :approved AND isActive = :isActive',
      ExpressionAttributeValues: {
        ':approved': false,
        ':isActive': true
      },
      Select: 'COUNT'
    }));

    const stats = {
      total: totalResult.Count || 0,
      approved: approvedResult.Count || 0,
      pending: pendingResult.Count || 0,
      rejectionRate: totalResult.Count > 0 
        ? ((totalResult.Count - approvedResult.Count - pendingResult.Count) / totalResult.Count * 100).toFixed(2)
        : 0
    };

    console.log('✅ Resource statistics calculated:', stats);
    return stats;
  } catch (error) {
    console.error('❌ Error getting resource statistics:', error.message);
    throw error;
  }
};