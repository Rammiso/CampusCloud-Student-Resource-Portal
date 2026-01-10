/**
 * AWS Configuration for Cloud Computing Backend
 * 
 * This module configures AWS SDK clients for DynamoDB and S3
 * Uses LocalStack for local development and testing
 * Demonstrates cloud-native configuration patterns
 * 
 * CLOUD CONCEPTS DEMONSTRATED:
 * - IaaS: Docker containers simulate cloud servers
 * - PaaS: LocalStack provides managed cloud services  
 * - DBaaS: DynamoDB as fully managed NoSQL database
 * - Object Storage: S3 for unstructured academic files
 * - Scalability: Stateless backend design
 * - High Availability: Service separation
 */

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { S3Client } from '@aws-sdk/client-s3';
import dotenv from 'dotenv';

dotenv.config();

// CLOUD CONCEPT: Infrastructure-as-Code mindset
// Configuration driven by environment variables for different deployment targets
const awsConfig = {
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    // CLOUD CONCEPT: No hardcoded credentials - use dummy for LocalStack
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || 'test',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || 'test',
  },
};

// CLOUD CONCEPT: Vendor-neutral cloud simulation
// Same code works with LocalStack (development) and real AWS (production)
const getEndpointConfig = () => {
  const endpoint = process.env.AWS_ENDPOINT || process.env.DYNAMODB_ENDPOINT;
  
  if (endpoint) {
    return {
      endpoint,
      // CLOUD CONCEPT: Disable SSL for LocalStack (development only)
      tls: false,
      // Required for LocalStack S3 compatibility
      forcePathStyle: true
    };
  }
  
  return {}; // Use default AWS endpoints in production
};

// DynamoDB Configuration
// CLOUD CONCEPT: DBaaS - Fully managed NoSQL database service
const dynamoDBConfig = {
  ...awsConfig,
  ...getEndpointConfig(),
};

// S3 Configuration  
// CLOUD CONCEPT: Object Storage - Scalable file storage service
const s3ClientConfig = {
  ...awsConfig,
  ...getEndpointConfig(),
};

// Create DynamoDB Client
// CLOUD CONCEPT: Service-oriented architecture with managed database
const dynamoDBClient = new DynamoDBClient(dynamoDBConfig);

// Create DynamoDB Document Client (higher-level abstraction)
// CLOUD CONCEPT: Abstraction layers hide infrastructure complexity
const docClient = DynamoDBDocumentClient.from(dynamoDBClient, {
  marshallOptions: {
    // Whether to automatically convert empty strings, blobs, and sets to `null`.
    convertEmptyValues: false,
    // Whether to remove undefined values while marshalling.
    removeUndefinedValues: true,
    // Whether to convert typeof object to map attribute.
    convertClassInstanceToMap: false,
  },
  unmarshallOptions: {
    // Whether to return numbers as a string instead of converting them to native JavaScript numbers.
    wrapNumbers: false,
  },
});

// Create S3 Client
// CLOUD CONCEPT: Separation of compute and storage
const s3Client = new S3Client(s3ClientConfig);

// Table Names Configuration
// CLOUD CONCEPT: Environment-driven configuration for multi-environment deployment
export const tableNames = {
  USERS: process.env.USERS_TABLE || 'Users',
  RESOURCES: process.env.RESOURCES_TABLE || 'Resources', 
  ACCESS_LOGS: process.env.ACCESS_LOGS_TABLE || 'AccessLogs',
};

// S3 Configuration
// CLOUD CONCEPT: Object storage configuration for academic file management
export const s3Config = {
  bucketName: process.env.S3_BUCKET_NAME || 'student-resources-bucket',
  presignedUrlExpires: parseInt(process.env.S3_PRESIGNED_URL_EXPIRES) || 3600,
};

// Export configured clients
export { dynamoDBClient, docClient, s3Client };

// Health check function for AWS services
// CLOUD CONCEPT: Service monitoring and health checks for high availability
export const checkAWSHealth = async () => {
  try {
    // Test DynamoDB connection - CLOUD CONCEPT: DBaaS health check
    await dynamoDBClient.send(new (await import('@aws-sdk/client-dynamodb')).ListTablesCommand({}));
    
    // Test S3 connection - CLOUD CONCEPT: Object storage health check  
    await s3Client.send(new (await import('@aws-sdk/client-s3')).ListBucketsCommand({}));
    
    return { status: 'healthy', message: 'AWS services are accessible' };
  } catch (error) {
    return { 
      status: 'unhealthy', 
      message: 'AWS services are not accessible',
      error: error.message 
    };
  }
};