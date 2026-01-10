/**
 * DynamoDB Tables Setup Script
 * 
 * This script initializes all required DynamoDB tables for the MGSA Cloud Backend
 * Run this script to set up the database schema in LocalStack or AWS
 * 
 * Usage:
 *   npm run setup:tables
 *   node src/scripts/setupTables.js
 */

import dotenv from 'dotenv';
import { initializeTables, listTables } from '../config/dynamodb.js';
import { initializeBucket } from '../config/s3.js';
import { checkAWSHealth } from '../config/aws.js';

// Load environment variables
dotenv.config();

const setupCloudServices = async () => {
  try {
    console.log('🚀 MGSA Cloud Backend - Database Setup');
    console.log('=====================================');
    console.log();

    // Check AWS services connectivity
    console.log('🔍 Checking AWS services connectivity...');
    const awsHealth = await checkAWSHealth();
    
    if (awsHealth.status !== 'healthy') {
      console.error('❌ AWS services are not accessible:');
      console.error('   ', awsHealth.message);
      console.error('   Error:', awsHealth.error);
      console.log();
      console.log('💡 Make sure LocalStack is running:');
      console.log('   docker-compose up localstack');
      process.exit(1);
    }

    console.log('✅ AWS services are accessible');
    console.log();

    // List existing tables
    console.log('📋 Checking existing tables...');
    const existingTables = await listTables();
    
    if (existingTables.length > 0) {
      console.log('📊 Existing tables found:');
      existingTables.forEach(table => {
        console.log(`   - ${table}`);
      });
      console.log();
    } else {
      console.log('📊 No existing tables found');
      console.log();
    }

    // Initialize DynamoDB tables
    console.log('🏗️  Initializing DynamoDB tables...');
    await initializeTables();
    console.log();

    // Initialize S3 bucket
    console.log('🪣 Initializing S3 bucket...');
    await initializeBucket();
    console.log();

    // List all tables after setup
    console.log('📋 Final table list:');
    const finalTables = await listTables();
    finalTables.forEach(table => {
      console.log(`   ✅ ${table}`);
    });
    console.log();

    console.log('🎉 Cloud services setup completed successfully!');
    console.log();
    console.log('📝 Next steps:');
    console.log('   1. Run: npm run seed:admin (to create admin user)');
    console.log('   2. Run: npm start (to start the backend server)');
    console.log();

  } catch (error) {
    console.error('❌ Setup failed:', error.message);
    console.error();
    console.error('🔧 Troubleshooting:');
    console.error('   1. Ensure LocalStack is running: docker-compose up localstack');
    console.error('   2. Check environment variables in .env file');
    console.error('   3. Verify AWS credentials and endpoints');
    console.error();
    process.exit(1);
  }
};

// Run setup if this script is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  setupCloudServices();
}

export default setupCloudServices;