/**
 * Access Log Service - DynamoDB Operations
 * 
 * This service handles access logging for analytics and audit purposes
 * Implements cloud-native logging patterns:
 * - Time-series data storage
 * - User activity tracking
 * - Resource access analytics
 * - Audit trail for compliance
 */

import { 
  PutCommand, 
  GetCommand, 
  QueryCommand,
  ScanCommand 
} from '@aws-sdk/lib-dynamodb';
import { docClient, tableNames } from '../config/aws.js';
import { v4 as uuidv4 } from 'uuid';

/**
 * Log types enum
 */
export const LOG_TYPES = {
  USER_LOGIN: 'USER_LOGIN',
  USER_LOGOUT: 'USER_LOGOUT',
  USER_REGISTER: 'USER_REGISTER',
  RESOURCE_UPLOAD: 'RESOURCE_UPLOAD',
  RESOURCE_DOWNLOAD: 'RESOURCE_DOWNLOAD',
  RESOURCE_VIEW: 'RESOURCE_VIEW',
  RESOURCE_APPROVE: 'RESOURCE_APPROVE',
  RESOURCE_REJECT: 'RESOURCE_REJECT',
  RESOURCE_DELETE: 'RESOURCE_DELETE',
  ADMIN_ACTION: 'ADMIN_ACTION',
  API_ACCESS: 'API_ACCESS',
  ERROR: 'ERROR'
};

/**
 * Create an access log entry
 * @param {Object} logData - Log data
 * @returns {Promise<Object>} - Created log entry
 */
export const createAccessLog = async (logData) => {
  try {
    const logId = uuidv4();
    const timestamp = new Date().toISOString();
    
    const logEntry = {
      logId,
      userId: logData.userId || 'anonymous',
      resourceId: logData.resourceId || null,
      action: logData.action, // LOG_TYPES enum value
      details: logData.details || {},
      ipAddress: logData.ipAddress || null,
      userAgent: logData.userAgent || null,
      endpoint: logData.endpoint || null,
      method: logData.method || null,
      statusCode: logData.statusCode || null,
      responseTime: logData.responseTime || null,
      timestamp,
      date: timestamp.split('T')[0], // YYYY-MM-DD for date-based queries
      hour: new Date().getHours() // For hourly analytics
    };

    await docClient.send(new PutCommand({
      TableName: tableNames.ACCESS_LOGS,
      Item: logEntry
    }));

    // Don't log success for every access log to avoid noise
    if (logData.action === LOG_TYPES.ERROR) {
      console.log(`📝 Error logged: ${logEntry.details.message}`);
    }
    
    return logEntry;
  } catch (error) {
    console.error('❌ Error creating access log:', error.message);
    // Don't throw error to avoid breaking the main operation
    return null;
  }
};

/**
 * Get access logs for a specific user
 * @param {string} userId - User ID
 * @param {Object} options - Query options
 * @returns {Promise<Object>} - User access logs with pagination
 */
export const getUserAccessLogs = async (userId, options = {}) => {
  try {
    const { 
      limit = 50, 
      lastEvaluatedKey = null,
      startDate = null,
      endDate = null,
      action = null
    } = options;

    const params = {
      TableName: tableNames.ACCESS_LOGS,
      IndexName: 'UserActivityIndex',
      KeyConditionExpression: 'userId = :userId',
      ExpressionAttributeValues: {
        ':userId': userId
      },
      ScanIndexForward: false, // Sort by timestamp descending (newest first)
      Limit: limit
    };

    // Add date range filter if provided
    if (startDate && endDate) {
      params.KeyConditionExpression += ' AND #timestamp BETWEEN :startDate AND :endDate';
      params.ExpressionAttributeNames = { '#timestamp': 'timestamp' };
      params.ExpressionAttributeValues[':startDate'] = startDate;
      params.ExpressionAttributeValues[':endDate'] = endDate;
    }

    // Add action filter if provided
    if (action) {
      params.FilterExpression = '#action = :action';
      params.ExpressionAttributeNames = { 
        ...params.ExpressionAttributeNames,
        '#action': 'action' 
      };
      params.ExpressionAttributeValues[':action'] = action;
    }

    if (lastEvaluatedKey) {
      params.ExclusiveStartKey = lastEvaluatedKey;
    }

    const result = await docClient.send(new QueryCommand(params));

    console.log(`✅ Retrieved ${result.Items.length} access logs for user: ${userId}`);
    
    return {
      logs: result.Items || [],
      lastEvaluatedKey: result.LastEvaluatedKey || null,
      hasMore: !!result.LastEvaluatedKey
    };
  } catch (error) {
    console.error(`❌ Error getting access logs for user ${userId}:`, error.message);
    throw error;
  }
};

/**
 * Get access logs for a specific resource
 * @param {string} resourceId - Resource ID
 * @param {Object} options - Query options
 * @returns {Promise<Array>} - Resource access logs
 */
export const getResourceAccessLogs = async (resourceId, options = {}) => {
  try {
    const { 
      limit = 100,
      startDate = null,
      endDate = null
    } = options;

    const filterExpressions = ['resourceId = :resourceId'];
    const expressionAttributeValues = {
      ':resourceId': resourceId
    };

    // Add date range filter if provided
    if (startDate && endDate) {
      filterExpressions.push('#timestamp BETWEEN :startDate AND :endDate');
      expressionAttributeValues[':startDate'] = startDate;
      expressionAttributeValues[':endDate'] = endDate;
    }

    const params = {
      TableName: tableNames.ACCESS_LOGS,
      FilterExpression: filterExpressions.join(' AND '),
      ExpressionAttributeValues: expressionAttributeValues,
      Limit: limit
    };

    if (startDate && endDate) {
      params.ExpressionAttributeNames = { '#timestamp': 'timestamp' };
    }

    const result = await docClient.send(new ScanCommand(params));

    console.log(`✅ Retrieved ${result.Items.length} access logs for resource: ${resourceId}`);
    return result.Items || [];
  } catch (error) {
    console.error(`❌ Error getting access logs for resource ${resourceId}:`, error.message);
    throw error;
  }
};

/**
 * Get system access logs (admin function)
 * @param {Object} options - Query options
 * @returns {Promise<Object>} - System access logs with pagination
 */
export const getSystemAccessLogs = async (options = {}) => {
  try {
    const { 
      limit = 100, 
      lastEvaluatedKey = null,
      action = null,
      startDate = null,
      endDate = null,
      userId = null
    } = options;

    const params = {
      TableName: tableNames.ACCESS_LOGS,
      Limit: limit
    };

    // Build filter expression
    const filterExpressions = [];
    const expressionAttributeValues = {};
    const expressionAttributeNames = {};

    if (action) {
      filterExpressions.push('#action = :action');
      expressionAttributeNames['#action'] = 'action';
      expressionAttributeValues[':action'] = action;
    }

    if (userId) {
      filterExpressions.push('userId = :userId');
      expressionAttributeValues[':userId'] = userId;
    }

    if (startDate && endDate) {
      filterExpressions.push('#timestamp BETWEEN :startDate AND :endDate');
      expressionAttributeNames['#timestamp'] = 'timestamp';
      expressionAttributeValues[':startDate'] = startDate;
      expressionAttributeValues[':endDate'] = endDate;
    }

    if (filterExpressions.length > 0) {
      params.FilterExpression = filterExpressions.join(' AND ');
      params.ExpressionAttributeValues = expressionAttributeValues;
      
      if (Object.keys(expressionAttributeNames).length > 0) {
        params.ExpressionAttributeNames = expressionAttributeNames;
      }
    }

    if (lastEvaluatedKey) {
      params.ExclusiveStartKey = lastEvaluatedKey;
    }

    const result = await docClient.send(new ScanCommand(params));

    console.log(`✅ Retrieved ${result.Items.length} system access logs`);
    
    return {
      logs: result.Items || [],
      lastEvaluatedKey: result.LastEvaluatedKey || null,
      hasMore: !!result.LastEvaluatedKey
    };
  } catch (error) {
    console.error('❌ Error getting system access logs:', error.message);
    throw error;
  }
};

/**
 * Get access analytics for a date range
 * @param {string} startDate - Start date (ISO string)
 * @param {string} endDate - End date (ISO string)
 * @returns {Promise<Object>} - Access analytics
 */
export const getAccessAnalytics = async (startDate, endDate) => {
  try {
    const params = {
      TableName: tableNames.ACCESS_LOGS,
      FilterExpression: '#timestamp BETWEEN :startDate AND :endDate',
      ExpressionAttributeNames: {
        '#timestamp': 'timestamp'
      },
      ExpressionAttributeValues: {
        ':startDate': startDate,
        ':endDate': endDate
      }
    };

    const result = await docClient.send(new ScanCommand(params));
    const logs = result.Items || [];

    // Calculate analytics
    const analytics = {
      totalAccess: logs.length,
      uniqueUsers: new Set(logs.map(log => log.userId)).size,
      actionBreakdown: {},
      hourlyBreakdown: {},
      dailyBreakdown: {},
      topResources: {},
      topUsers: {}
    };

    // Process logs for analytics
    logs.forEach(log => {
      // Action breakdown
      analytics.actionBreakdown[log.action] = (analytics.actionBreakdown[log.action] || 0) + 1;

      // Hourly breakdown
      const hour = new Date(log.timestamp).getHours();
      analytics.hourlyBreakdown[hour] = (analytics.hourlyBreakdown[hour] || 0) + 1;

      // Daily breakdown
      const date = log.timestamp.split('T')[0];
      analytics.dailyBreakdown[date] = (analytics.dailyBreakdown[date] || 0) + 1;

      // Top resources
      if (log.resourceId) {
        analytics.topResources[log.resourceId] = (analytics.topResources[log.resourceId] || 0) + 1;
      }

      // Top users
      if (log.userId !== 'anonymous') {
        analytics.topUsers[log.userId] = (analytics.topUsers[log.userId] || 0) + 1;
      }
    });

    // Convert objects to sorted arrays for top items
    analytics.topResources = Object.entries(analytics.topResources)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .map(([resourceId, count]) => ({ resourceId, count }));

    analytics.topUsers = Object.entries(analytics.topUsers)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .map(([userId, count]) => ({ userId, count }));

    console.log(`✅ Access analytics calculated for ${logs.length} logs`);
    return analytics;
  } catch (error) {
    console.error('❌ Error getting access analytics:', error.message);
    throw error;
  }
};

/**
 * Log user authentication event
 * @param {string} userId - User ID
 * @param {string} action - LOGIN or LOGOUT
 * @param {Object} metadata - Additional metadata
 * @returns {Promise<Object>} - Log entry
 */
export const logAuthEvent = async (userId, action, metadata = {}) => {
  return await createAccessLog({
    userId,
    action,
    details: {
      ...metadata,
      timestamp: new Date().toISOString()
    },
    ipAddress: metadata.ipAddress,
    userAgent: metadata.userAgent
  });
};

/**
 * Log resource access event
 * @param {string} userId - User ID
 * @param {string} resourceId - Resource ID
 * @param {string} action - Action type (DOWNLOAD, VIEW, etc.)
 * @param {Object} metadata - Additional metadata
 * @returns {Promise<Object>} - Log entry
 */
export const logResourceEvent = async (userId, resourceId, action, metadata = {}) => {
  return await createAccessLog({
    userId,
    resourceId,
    action,
    details: {
      ...metadata,
      timestamp: new Date().toISOString()
    },
    ipAddress: metadata.ipAddress,
    userAgent: metadata.userAgent
  });
};

/**
 * Log API access event
 * @param {Object} requestData - Request data
 * @returns {Promise<Object>} - Log entry
 */
export const logApiAccess = async (requestData) => {
  return await createAccessLog({
    userId: requestData.userId || 'anonymous',
    action: LOG_TYPES.API_ACCESS,
    details: {
      endpoint: requestData.endpoint,
      method: requestData.method,
      statusCode: requestData.statusCode,
      responseTime: requestData.responseTime
    },
    ipAddress: requestData.ipAddress,
    userAgent: requestData.userAgent,
    endpoint: requestData.endpoint,
    method: requestData.method,
    statusCode: requestData.statusCode,
    responseTime: requestData.responseTime
  });
};

/**
 * Log error event
 * @param {string} userId - User ID (optional)
 * @param {Error} error - Error object
 * @param {Object} metadata - Additional metadata
 * @returns {Promise<Object>} - Log entry
 */
export const logError = async (userId, error, metadata = {}) => {
  return await createAccessLog({
    userId: userId || 'system',
    action: LOG_TYPES.ERROR,
    details: {
      message: error.message,
      stack: error.stack,
      ...metadata
    },
    ipAddress: metadata.ipAddress,
    userAgent: metadata.userAgent,
    endpoint: metadata.endpoint,
    method: metadata.method
  });
};

/**
 * Clean up old logs (data retention)
 * @param {number} daysToKeep - Number of days to keep logs
 * @returns {Promise<number>} - Number of logs deleted
 */
export const cleanupOldLogs = async (daysToKeep = 90) => {
  try {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);
    const cutoffTimestamp = cutoffDate.toISOString();

    // Note: In a production environment, you would typically use DynamoDB TTL
    // or implement a more efficient cleanup process using batch operations
    console.log(`🧹 Cleanup would remove logs older than ${cutoffTimestamp}`);
    console.log('⚠️  Implement TTL or batch deletion for production use');
    
    return 0; // Placeholder return
  } catch (error) {
    console.error('❌ Error cleaning up old logs:', error.message);
    throw error;
  }
};