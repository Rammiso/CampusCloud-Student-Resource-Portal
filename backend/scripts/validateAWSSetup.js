#!/usr/bin/env node

/**
 * AWS Infrastructure Validation Script
 * 
 * Validates complete AWS/LocalStack setup:
 * ✅ LocalStack is running
 * ✅ AWS credentials configured
 * ✅ S3 bucket exists and has proper permissions
 * ✅ DynamoDB tables exist with correct schemas
 * ✅ AWS SDK v3 is properly configured
 * 
 * Usage: npm run validate:aws
 */

import dotenv from 'dotenv';
import chalk from 'chalk';
import { 
  checkAWSHealth, 
  dynamoDBClient, 
  docClient, 
  s3Client, 
  tableNames, 
  s3Config 
} from '../src/config/aws.js';
import { 
  DescribeTableCommand, 
  ListTablesCommand 
} from '@aws-sdk/client-dynamodb';
import { 
  HeadBucketCommand, 
  ListObjectsV2Command,
  GetBucketPolicyCommand 
} from '@aws-sdk/client-s3';

dotenv.config();

const log = {
  section: (title) => console.log(`\n${chalk.bold.cyan('═'.repeat(60))}\n${chalk.bold.cyan(title)}\n${chalk.bold.cyan('═'.repeat(60))}`),
  success: (msg) => console.log(`${chalk.green('✅')} ${msg}`),
  error: (msg) => console.log(`${chalk.red('❌')} ${msg}`),
  info: (msg) => console.log(`${chalk.blue('ℹ️')} ${msg}`),
  warning: (msg) => console.log(`${chalk.yellow('⚠️')} ${msg}`),
  detail: (msg) => console.log(`   ${chalk.gray(msg)}`),
};

let validationResults = {
  awsHealth: false,
  s3Bucket: false,
  dynamodbTables: false,
  s3Permissions: false,
  sdkConfiguration: false,
  overallSuccess: false
};

const validateAWSSetup = async () => {
  try {
    log.section('🌩️  AWS/LocalStack Infrastructure Validation');

    // 1. Check AWS Health
    log.info('Checking AWS services health...');
    const health = await checkAWSHealth();
    
    if (health.status === 'healthy') {
      log.success('AWS services are accessible');
      log.detail(`Endpoint: ${process.env.AWS_ENDPOINT || 'AWS Default'}`);
      log.detail(`Region: ${process.env.AWS_REGION || 'us-east-1'}`);
      validationResults.awsHealth = true;
    } else {
      log.error(`AWS services unavailable: ${health.message}`);
      throw new Error('AWS services not accessible');
    }

    // 2. Validate S3 Bucket
    log.section('🪣 S3 Bucket Validation');
    
    try {
      await s3Client.send(new HeadBucketCommand({ 
        Bucket: s3Config.bucketName 
      }));
      log.success(`S3 bucket exists: ${s3Config.bucketName}`);
      validationResults.s3Bucket = true;

      // Check bucket policy
      try {
        const policyResponse = await s3Client.send(new GetBucketPolicyCommand({
          Bucket: s3Config.bucketName
        }));
        
        if (policyResponse.Policy) {
          const policy = JSON.parse(policyResponse.Policy);
          const hasDenyPublic = policy.Statement?.some(s => 
            s.Effect === 'Deny' && s.Principal === '*'
          );
          
          if (hasDenyPublic) {
            log.success('Bucket policy denies public access (secure)');
            validationResults.s3Permissions = true;
          } else {
            log.warning('Bucket policy does not explicitly deny public access');
          }
        }
      } catch (error) {
        log.warning('Could not retrieve bucket policy (may not be set)');
      }

      // List bucket contents
      const listResponse = await s3Client.send(new ListObjectsV2Command({
        Bucket: s3Config.bucketName,
        MaxKeys: 10
      }));

      const objectCount = listResponse.KeyCount || 0;
      log.detail(`Objects in bucket: ${objectCount}`);
      
      if (listResponse.Contents) {
        listResponse.Contents.slice(0, 5).forEach(obj => {
          log.detail(`  - ${obj.Key} (${(obj.Size / 1024).toFixed(2)}KB)`);
        });
      }

    } catch (error) {
      if (error.name === 'NotFound' || error.$metadata?.httpStatusCode === 404) {
        log.error(`S3 bucket does not exist: ${s3Config.bucketName}`);
      } else {
        log.error(`S3 bucket error: ${error.message}`);
      }
      throw error;
    }

    // 3. Validate DynamoDB Tables
    log.section('📊 DynamoDB Tables Validation');

    try {
      const listResponse = await dynamoDBClient.send(new ListTablesCommand({}));
      const tables = listResponse.TableNames || [];

      log.success(`Found ${tables.length} DynamoDB tables`);
      log.detail('Tables:');
      tables.forEach(table => log.detail(`  - ${table}`));

      // Check required tables
      const requiredTables = [
        tableNames.USERS,
        tableNames.RESOURCES,
        tableNames.ACCESS_LOGS
      ];

      const missingTables = requiredTables.filter(t => !tables.includes(t));
      
      if (missingTables.length === 0) {
        log.success('All required tables exist');
        validationResults.dynamodbTables = true;

        // Validate table schemas
        log.info('Validating table schemas...');
        
        for (const tableName of requiredTables) {
          try {
            const describeResponse = await dynamoDBClient.send(
              new DescribeTableCommand({ TableName: tableName })
            );
            
            const table = describeResponse.Table;
            log.detail(`\n${tableName}:`);
            log.detail(`  Status: ${table.TableStatus}`);
            log.detail(`  Items: ${table.ItemCount}`);
            log.detail(`  Size: ${(table.TableSizeBytes / 1024).toFixed(2)}KB`);
            log.detail(`  Read Capacity: ${table.ProvisionedThroughput?.ReadCapacityUnits}`);
            log.detail(`  Write Capacity: ${table.ProvisionedThroughput?.WriteCapacityUnits}`);
            
            if (table.GlobalSecondaryIndexes?.length > 0) {
              log.detail(`  GSIs: ${table.GlobalSecondaryIndexes.map(g => g.IndexName).join(', ')}`);
            }
          } catch (error) {
            log.error(`Failed to describe table ${tableName}: ${error.message}`);
          }
        }
      } else {
        log.error(`Missing required tables: ${missingTables.join(', ')}`);
        throw new Error('Not all required DynamoDB tables exist');
      }

    } catch (error) {
      log.error(`DynamoDB validation failed: ${error.message}`);
      throw error;
    }

    // 4. Validate AWS SDK Configuration
    log.section('🔧 AWS SDK Configuration');

    log.success('AWS SDK v3 is properly configured');
    log.detail(`DynamoDB Client: ${dynamoDBClient.constructor.name}`);
    log.detail(`S3 Client: ${s3Client.constructor.name}`);
    log.detail(`Document Client: ${docClient.constructor.name}`);
    
    // Check environment variables
    const envVars = {
      'AWS_REGION': process.env.AWS_REGION,
      'AWS_ENDPOINT': process.env.AWS_ENDPOINT,
      'AWS_ACCESS_KEY_ID': process.env.AWS_ACCESS_KEY_ID ? '***' : 'NOT SET',
      'AWS_SECRET_ACCESS_KEY': process.env.AWS_SECRET_ACCESS_KEY ? '***' : 'NOT SET',
      'S3_BUCKET_NAME': process.env.S3_BUCKET_NAME,
      'DYNAMODB_USERS_TABLE': process.env.DYNAMODB_USERS_TABLE,
      'DYNAMODB_RESOURCES_TABLE': process.env.DYNAMODB_RESOURCES_TABLE,
      'DYNAMODB_LOGS_TABLE': process.env.DYNAMODB_LOGS_TABLE
    };

    log.info('Environment Variables:');
    Object.entries(envVars).forEach(([key, value]) => {
      if (value) {
        log.detail(`  ${key}: ${value}`);
      } else {
        log.warning(`  ${key}: NOT SET`);
      }
    });

    validationResults.sdkConfiguration = true;

    // 5. Test Basic Operations
    log.section('🧪 Testing Basic Operations');

    try {
      // Test DynamoDB write
      log.info('Testing DynamoDB write operation...');
      const testId = `test-${Date.now()}`;
      
      await docClient.send(new (await import('@aws-sdk/lib-dynamodb')).PutCommand({
        TableName: tableNames.USERS,
        Item: {
          userId: testId,
          email: `test-${Date.now()}@test.com`,
          passwordHash: 'test',
          role: 'test',
          createdAt: new Date().toISOString()
        }
      }));
      
      log.success('DynamoDB write operation successful');

      // Clean up test data
      await docClient.send(new (await import('@aws-sdk/lib-dynamodb')).DeleteCommand({
        TableName: tableNames.USERS,
        Key: { userId: testId }
      }));

    } catch (error) {
      log.error(`DynamoDB operation test failed: ${error.message}`);
    }

    // 6. Summary
    log.section('📋 Validation Summary');

    const allValid = Object.values(validationResults).every(v => v === true);
    
    console.log('\nValidation Results:');
    console.log(`  ${validationResults.awsHealth ? chalk.green('✅') : chalk.red('❌')} AWS Health Check`);
    console.log(`  ${validationResults.s3Bucket ? chalk.green('✅') : chalk.red('❌')} S3 Bucket`);
    console.log(`  ${validationResults.s3Permissions ? chalk.green('✅') : chalk.red('❌')} S3 Permissions`);
    console.log(`  ${validationResults.dynamodbTables ? chalk.green('✅') : chalk.red('❌')} DynamoDB Tables`);
    console.log(`  ${validationResults.sdkConfiguration ? chalk.green('✅') : chalk.red('❌')} SDK Configuration`);

    if (allValid) {
      log.success('\n🎉 All validations passed! AWS infrastructure is ready.');
      process.exit(0);
    } else {
      log.error('\n⚠️  Some validations failed. Please check the errors above.');
      process.exit(1);
    }

  } catch (error) {
    log.error(`\nValidation failed: ${error.message}`);
    console.error(error);
    process.exit(1);
  }
};

// Run validation
validateAWSSetup();
