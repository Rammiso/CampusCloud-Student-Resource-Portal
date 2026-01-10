/**
 * User Service - DynamoDB Operations
 * 
 * This service handles all user-related database operations using DynamoDB
 * Implements cloud-native NoSQL patterns:
 * - Single-item operations using partition keys
 * - GSI queries for email lookups
 * - Atomic updates and conditional writes
 * - Proper error handling for cloud services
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
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

/**
 * Create a new user
 * @param {Object} userData - User data
 * @returns {Promise<Object>} - Created user (without password)
 */
export const createUser = async (userData) => {
  try {
    const userId = uuidv4();
    const hashedPassword = await bcrypt.hash(userData.password, 12);
    
    const user = {
      userId,
      email: userData.email.toLowerCase(),
      passwordHash: hashedPassword,
      role: userData.role || 'student',
      studentId: userData.studentId,
      firstName: userData.firstName,
      lastName: userData.lastName,
      middleName: userData.middleName || '',
      phone: userData.phone || '',
      gender: userData.gender || '',
      zone: userData.zone,
      woreda: userData.woreda || '',
      year: userData.year || '',
      college: userData.college || '',
      department: userData.department || '',
      profilePicUrl: userData.profilePicUrl || '',
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    // Check if email already exists using GSI
    const existingUser = await getUserByEmail(userData.email);
    if (existingUser) {
      throw new Error('Email already exists');
    }

    // Create user in DynamoDB
    await docClient.send(new PutCommand({
      TableName: tableNames.USERS,
      Item: user,
      ConditionExpression: 'attribute_not_exists(userId)' // Ensure no duplicate userId
    }));

    console.log(`✅ User created successfully: ${user.email}`);
    
    // Return user without password hash
    const { passwordHash, ...userWithoutPassword } = user;
    return userWithoutPassword;
  } catch (error) {
    console.error('❌ Error creating user:', error.message);
    throw error;
  }
};

/**
 * Get user by ID
 * @param {string} userId - User ID
 * @returns {Promise<Object|null>} - User data (without password)
 */
export const getUserById = async (userId) => {
  try {
    const result = await docClient.send(new GetCommand({
      TableName: tableNames.USERS,
      Key: { userId }
    }));

    if (!result.Item) {
      return null;
    }

    // Remove password hash from response
    const { passwordHash, ...userWithoutPassword } = result.Item;
    return userWithoutPassword;
  } catch (error) {
    console.error(`❌ Error getting user by ID ${userId}:`, error.message);
    throw error;
  }
};

/**
 * Get user by email using GSI
 * @param {string} email - User email
 * @returns {Promise<Object|null>} - User data (without password)
 */
export const getUserByEmail = async (email) => {
  try {
    const result = await docClient.send(new QueryCommand({
      TableName: tableNames.USERS,
      IndexName: 'EmailIndex',
      KeyConditionExpression: 'email = :email',
      ExpressionAttributeValues: {
        ':email': email.toLowerCase()
      }
    }));

    if (!result.Items || result.Items.length === 0) {
      return null;
    }

    // Remove password hash from response
    const { passwordHash, ...userWithoutPassword } = result.Items[0];
    return userWithoutPassword;
  } catch (error) {
    console.error(`❌ Error getting user by email ${email}:`, error.message);
    throw error;
  }
};

/**
 * Get user by email with password (for authentication)
 * @param {string} email - User email
 * @returns {Promise<Object|null>} - User data (with password hash)
 */
export const getUserByEmailWithPassword = async (email) => {
  try {
    const result = await docClient.send(new QueryCommand({
      TableName: tableNames.USERS,
      IndexName: 'EmailIndex',
      KeyConditionExpression: 'email = :email',
      ExpressionAttributeValues: {
        ':email': email.toLowerCase()
      }
    }));

    if (!result.Items || result.Items.length === 0) {
      return null;
    }

    return result.Items[0];
  } catch (error) {
    console.error(`❌ Error getting user with password by email ${email}:`, error.message);
    throw error;
  }
};

/**
 * Update user profile
 * @param {string} userId - User ID
 * @param {Object} updateData - Data to update
 * @returns {Promise<Object>} - Updated user data
 */
export const updateUser = async (userId, updateData) => {
  try {
    // Build update expression dynamically
    const updateExpressions = [];
    const expressionAttributeNames = {};
    const expressionAttributeValues = {};

    // Fields that can be updated
    const allowedFields = [
      'firstName', 'lastName', 'middleName', 'phone', 'gender',
      'zone', 'woreda', 'year', 'college', 'department', 'profilePicUrl'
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
      TableName: tableNames.USERS,
      Key: { userId },
      UpdateExpression: `SET ${updateExpressions.join(', ')}`,
      ExpressionAttributeNames: expressionAttributeNames,
      ExpressionAttributeValues: expressionAttributeValues,
      ConditionExpression: 'attribute_exists(userId)', // Ensure user exists
      ReturnValues: 'ALL_NEW'
    }));

    console.log(`✅ User updated successfully: ${userId}`);
    
    // Remove password hash from response
    const { passwordHash, ...userWithoutPassword } = result.Attributes;
    return userWithoutPassword;
  } catch (error) {
    console.error(`❌ Error updating user ${userId}:`, error.message);
    throw error;
  }
};

/**
 * Update user password
 * @param {string} userId - User ID
 * @param {string} newPassword - New password
 * @returns {Promise<boolean>} - Success status
 */
export const updateUserPassword = async (userId, newPassword) => {
  try {
    const hashedPassword = await bcrypt.hash(newPassword, 12);

    await docClient.send(new UpdateCommand({
      TableName: tableNames.USERS,
      Key: { userId },
      UpdateExpression: 'SET passwordHash = :passwordHash, updatedAt = :updatedAt',
      ExpressionAttributeValues: {
        ':passwordHash': hashedPassword,
        ':updatedAt': new Date().toISOString()
      },
      ConditionExpression: 'attribute_exists(userId)' // Ensure user exists
    }));

    console.log(`✅ Password updated successfully for user: ${userId}`);
    return true;
  } catch (error) {
    console.error(`❌ Error updating password for user ${userId}:`, error.message);
    throw error;
  }
};

/**
 * Verify user password
 * @param {string} email - User email
 * @param {string} password - Password to verify
 * @returns {Promise<Object|null>} - User data if password is correct
 */
export const verifyUserPassword = async (email, password) => {
  try {
    const user = await getUserByEmailWithPassword(email);
    if (!user) {
      return null;
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      return null;
    }

    // Remove password hash from response
    const { passwordHash, ...userWithoutPassword } = user;
    return userWithoutPassword;
  } catch (error) {
    console.error(`❌ Error verifying password for ${email}:`, error.message);
    throw error;
  }
};

/**
 * Delete user
 * @param {string} userId - User ID
 * @returns {Promise<boolean>} - Success status
 */
export const deleteUser = async (userId) => {
  try {
    await docClient.send(new DeleteCommand({
      TableName: tableNames.USERS,
      Key: { userId },
      ConditionExpression: 'attribute_exists(userId)' // Ensure user exists
    }));

    console.log(`✅ User deleted successfully: ${userId}`);
    return true;
  } catch (error) {
    console.error(`❌ Error deleting user ${userId}:`, error.message);
    throw error;
  }
};

/**
 * Get all users (admin function)
 * @param {Object} options - Query options
 * @returns {Promise<Object>} - Users list with pagination
 */
export const getAllUsers = async (options = {}) => {
  try {
    const { limit = 50, lastEvaluatedKey = null } = options;

    const params = {
      TableName: tableNames.USERS,
      Limit: limit,
      ProjectionExpression: 'userId, email, #role, studentId, firstName, lastName, isActive, createdAt',
      ExpressionAttributeNames: {
        '#role': 'role' // 'role' is a reserved keyword in DynamoDB
      }
    };

    if (lastEvaluatedKey) {
      params.ExclusiveStartKey = lastEvaluatedKey;
    }

    const result = await docClient.send(new ScanCommand(params));

    console.log(`✅ Retrieved ${result.Items.length} users`);
    
    return {
      users: result.Items || [],
      lastEvaluatedKey: result.LastEvaluatedKey || null,
      hasMore: !!result.LastEvaluatedKey
    };
  } catch (error) {
    console.error('❌ Error getting all users:', error.message);
    throw error;
  }
};

/**
 * Search users by email or student ID
 * @param {string} searchTerm - Search term
 * @returns {Promise<Array>} - Array of matching users
 */
export const searchUsers = async (searchTerm) => {
  try {
    // First try to find by email using GSI
    const userByEmail = await getUserByEmail(searchTerm);
    if (userByEmail) {
      return [userByEmail];
    }

    // If not found by email, scan for student ID
    const result = await docClient.send(new ScanCommand({
      TableName: tableNames.USERS,
      FilterExpression: 'contains(studentId, :searchTerm)',
      ExpressionAttributeValues: {
        ':searchTerm': searchTerm
      },
      ProjectionExpression: 'userId, email, #role, studentId, firstName, lastName, isActive, createdAt',
      ExpressionAttributeNames: {
        '#role': 'role'
      },
      Limit: 10 // Limit search results
    }));

    console.log(`✅ Found ${result.Items.length} users matching: ${searchTerm}`);
    return result.Items || [];
  } catch (error) {
    console.error(`❌ Error searching users with term ${searchTerm}:`, error.message);
    throw error;
  }
};

/**
 * Update user role (admin function)
 * @param {string} userId - User ID
 * @param {string} newRole - New role (admin/student)
 * @returns {Promise<Object>} - Updated user data
 */
export const updateUserRole = async (userId, newRole) => {
  try {
    if (!['admin', 'student'].includes(newRole)) {
      throw new Error('Invalid role. Must be "admin" or "student"');
    }

    const result = await docClient.send(new UpdateCommand({
      TableName: tableNames.USERS,
      Key: { userId },
      UpdateExpression: 'SET #role = :role, updatedAt = :updatedAt',
      ExpressionAttributeNames: {
        '#role': 'role'
      },
      ExpressionAttributeValues: {
        ':role': newRole,
        ':updatedAt': new Date().toISOString()
      },
      ConditionExpression: 'attribute_exists(userId)',
      ReturnValues: 'ALL_NEW'
    }));

    console.log(`✅ User role updated to ${newRole} for user: ${userId}`);
    
    // Remove password hash from response
    const { passwordHash, ...userWithoutPassword } = result.Attributes;
    return userWithoutPassword;
  } catch (error) {
    console.error(`❌ Error updating role for user ${userId}:`, error.message);
    throw error;
  }
};