/**
 * DynamoDB Service Configuration
 * 
 * This module provides DynamoDB table schemas and operations
 * Implements cloud-native NoSQL design patterns:
 * - Single-table design where appropriate
 * - Global Secondary Indexes (GSI) for query patterns
 * - Partition key design for scalability
 * - No joins (cloud-native NoSQL approach)
 */

import { 
  CreateTableCommand, 
  DescribeTableCommand, 
  DeleteTableCommand,
  ListTablesCommand 
} from '@aws-sdk/client-dynamodb';
import { dynamoDBClient, tableNames } from './aws.js';

// DynamoDB Table Schemas
export const tableSchemas = {
  // Users Table Schema
  [tableNames.USERS]: {
    TableName: tableNames.USERS,
    KeySchema: [
      {
        AttributeName: 'userId',
        KeyType: 'HASH' // Partition key
      }
    ],
    AttributeDefinitions: [
      {
        AttributeName: 'userId',
        AttributeType: 'S'
      },
      {
        AttributeName: 'email',
        AttributeType: 'S'
      }
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: 'EmailIndex',
        KeySchema: [
          {
            AttributeName: 'email',
            KeyType: 'HASH'
          }
        ],
        Projection: {
          ProjectionType: 'ALL'
        },
        ProvisionedThroughput: {
          ReadCapacityUnits: 5,
          WriteCapacityUnits: 5
        }
      }
    ],
    ProvisionedThroughput: {
      ReadCapacityUnits: 10,
      WriteCapacityUnits: 10
    }
  },

  // Resources Table Schema
  [tableNames.RESOURCES]: {
    TableName: tableNames.RESOURCES,
    KeySchema: [
      {
        AttributeName: 'resourceId',
        KeyType: 'HASH' // Partition key
      }
    ],
    AttributeDefinitions: [
      {
        AttributeName: 'resourceId',
        AttributeType: 'S'
      },
      {
        AttributeName: 'courseCode',
        AttributeType: 'S'
      },
      {
        AttributeName: 'createdAt',
        AttributeType: 'S'
      }
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: 'CourseIndex',
        KeySchema: [
          {
            AttributeName: 'courseCode',
            KeyType: 'HASH'
          },
          {
            AttributeName: 'createdAt',
            KeyType: 'RANGE'
          }
        ],
        Projection: {
          ProjectionType: 'ALL'
        },
        ProvisionedThroughput: {
          ReadCapacityUnits: 5,
          WriteCapacityUnits: 5
        }
      }
    ],
    ProvisionedThroughput: {
      ReadCapacityUnits: 10,
      WriteCapacityUnits: 10
    }
  },

  // Access Logs Table Schema (for analytics and audit)
  [tableNames.ACCESS_LOGS]: {
    TableName: tableNames.ACCESS_LOGS,
    KeySchema: [
      {
        AttributeName: 'logId',
        KeyType: 'HASH' // Partition key
      }
    ],
    AttributeDefinitions: [
      {
        AttributeName: 'logId',
        AttributeType: 'S'
      },
      {
        AttributeName: 'userId',
        AttributeType: 'S'
      },
      {
        AttributeName: 'timestamp',
        AttributeType: 'S'
      }
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: 'UserActivityIndex',
        KeySchema: [
          {
            AttributeName: 'userId',
            KeyType: 'HASH'
          },
          {
            AttributeName: 'timestamp',
            KeyType: 'RANGE'
          }
        ],
        Projection: {
          ProjectionType: 'ALL'
        },
        ProvisionedThroughput: {
          ReadCapacityUnits: 5,
          WriteCapacityUnits: 5
        }
      }
    ],
    ProvisionedThroughput: {
      ReadCapacityUnits: 5,
      WriteCapacityUnits: 5
    }
  }
};

/**
 * Create a DynamoDB table
 * @param {string} tableName - Name of the table to create
 * @returns {Promise<boolean>} - Success status
 */
export const createTable = async (tableName) => {
  try {
    const schema = tableSchemas[tableName];
    if (!schema) {
      throw new Error(`Schema not found for table: ${tableName}`);
    }

    console.log(`Creating DynamoDB table: ${tableName}`);
    await dynamoDBClient.send(new CreateTableCommand(schema));
    
    // Wait for table to be active
    await waitForTableActive(tableName);
    console.log(`✅ Table created successfully: ${tableName}`);
    return true;
  } catch (error) {
    if (error.name === 'ResourceInUseException') {
      console.log(`⚠️  Table already exists: ${tableName}`);
      return true;
    }
    console.error(`❌ Error creating table ${tableName}:`, error.message);
    throw error;
  }
};

/**
 * Delete a DynamoDB table
 * @param {string} tableName - Name of the table to delete
 * @returns {Promise<boolean>} - Success status
 */
export const deleteTable = async (tableName) => {
  try {
    console.log(`Deleting DynamoDB table: ${tableName}`);
    await dynamoDBClient.send(new DeleteTableCommand({ TableName: tableName }));
    console.log(`✅ Table deleted successfully: ${tableName}`);
    return true;
  } catch (error) {
    if (error.name === 'ResourceNotFoundException') {
      console.log(`⚠️  Table does not exist: ${tableName}`);
      return true;
    }
    console.error(`❌ Error deleting table ${tableName}:`, error.message);
    throw error;
  }
};

/**
 * Check if a table exists
 * @param {string} tableName - Name of the table to check
 * @returns {Promise<boolean>} - Table existence status
 */
export const tableExists = async (tableName) => {
  try {
    await dynamoDBClient.send(new DescribeTableCommand({ TableName: tableName }));
    return true;
  } catch (error) {
    if (error.name === 'ResourceNotFoundException') {
      return false;
    }
    throw error;
  }
};

/**
 * Wait for table to become active
 * @param {string} tableName - Name of the table
 * @param {number} maxWaitTime - Maximum wait time in seconds
 */
const waitForTableActive = async (tableName, maxWaitTime = 60) => {
  const startTime = Date.now();
  
  while (Date.now() - startTime < maxWaitTime * 1000) {
    try {
      const result = await dynamoDBClient.send(
        new DescribeTableCommand({ TableName: tableName })
      );
      
      if (result.Table.TableStatus === 'ACTIVE') {
        return;
      }
      
      console.log(`Waiting for table ${tableName} to become active...`);
      await new Promise(resolve => setTimeout(resolve, 2000));
    } catch (error) {
      console.error(`Error checking table status: ${error.message}`);
      throw error;
    }
  }
  
  throw new Error(`Table ${tableName} did not become active within ${maxWaitTime} seconds`);
};

/**
 * List all tables
 * @returns {Promise<string[]>} - Array of table names
 */
export const listTables = async () => {
  try {
    const result = await dynamoDBClient.send(new ListTablesCommand({}));
    return result.TableNames || [];
  } catch (error) {
    console.error('Error listing tables:', error.message);
    throw error;
  }
};

/**
 * Initialize all required tables
 * @returns {Promise<boolean>} - Success status
 */
export const initializeTables = async () => {
  try {
    console.log('🚀 Initializing DynamoDB tables...');
    
    const tableCreationPromises = Object.keys(tableSchemas).map(tableName => 
      createTable(tableName)
    );
    
    await Promise.all(tableCreationPromises);
    console.log('✅ All DynamoDB tables initialized successfully');
    return true;
  } catch (error) {
    console.error('❌ Error initializing tables:', error.message);
    throw error;
  }
};