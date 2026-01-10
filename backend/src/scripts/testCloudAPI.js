/**
 * Cloud API Testing Script
 * 
 * This script demonstrates the complete cloud-native file upload/download flow:
 * 1. User authentication
 * 2. Request pre-signed upload URL
 * 3. Direct upload to S3
 * 4. Save metadata to DynamoDB
 * 5. Request pre-signed download URL
 * 6. Direct download from S3
 * 
 * CLOUD CONCEPTS DEMONSTRATED:
 * - Separation of compute and storage
 * - Direct-to-S3 uploads/downloads
 * - Pre-signed URLs for security
 * - Stateless backend operations
 */

import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// API Configuration
const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:5000';
const TEST_USER = {
  email: 'test.student@mgsa.edu',
  password: 'TestPassword123!',
  firstName: 'Test',
  lastName: 'Student',
  studentId: 'CS/2024/999',
  zone: 'East Hararghe'
};

// Test file configuration
const TEST_FILE = {
  name: 'test-document.pdf',
  type: 'application/pdf',
  courseCode: 'CS301',
  title: 'Cloud Computing Test Document',
  description: 'A test document to demonstrate cloud-native file handling'
};

let authToken = null;
let testResourceId = null;

/**
 * Create a test PDF file for upload testing
 */
const createTestFile = () => {
  const testContent = `%PDF-1.4
1 0 obj
<<
/Type /Catalog
/Pages 2 0 R
>>
endobj

2 0 obj
<<
/Type /Pages
/Kids [3 0 R]
/Count 1
>>
endobj

3 0 obj
<<
/Type /Page
/Parent 2 0 R
/MediaBox [0 0 612 792]
/Contents 4 0 R
>>
endobj

4 0 obj
<<
/Length 44
>>
stream
BT
/F1 12 Tf
100 700 Td
(Cloud Computing Test) Tj
ET
endstream
endobj

xref
0 5
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000206 00000 n 
trailer
<<
/Size 5
/Root 1 0 R
>>
startxref
300
%%EOF`;

  const testFilePath = path.join(__dirname, TEST_FILE.name);
  fs.writeFileSync(testFilePath, testContent);
  return testFilePath;
};

/**
 * Step 1: Register and authenticate user
 */
const authenticateUser = async () => {
  try {
    console.log('🔐 Step 1: User Authentication');
    console.log('================================');
    
    // Try to login first
    try {
      const loginResponse = await axios.post(`${API_BASE_URL}/api/auth/login`, {
        email: TEST_USER.email,
        password: TEST_USER.password
      });
      
      authToken = loginResponse.data.data.token;
      console.log('✅ User logged in successfully');
      console.log(`   Token: ${authToken.substring(0, 20)}...`);
      
    } catch (loginError) {
      if (loginError.response?.status === 401) {
        // User doesn't exist, register first
        console.log('👤 Registering new test user...');
        
        await axios.post(`${API_BASE_URL}/api/auth/register`, TEST_USER);
        console.log('✅ User registered successfully');
        
        // Now login
        const loginResponse = await axios.post(`${API_BASE_URL}/api/auth/login`, {
          email: TEST_USER.email,
          password: TEST_USER.password
        });
        
        authToken = loginResponse.data.data.token;
        console.log('✅ User logged in successfully');
        console.log(`   Token: ${authToken.substring(0, 20)}...`);
      } else {
        throw loginError;
      }
    }
    
    console.log();
    return true;
    
  } catch (error) {
    console.error('❌ Authentication failed:', error.response?.data?.message || error.message);
    return false;
  }
};

/**
 * Step 2: Request pre-signed upload URL
 * CLOUD CONCEPT: Backend generates secure, temporary upload URL
 */
const getUploadUrl = async () => {
  try {
    console.log('📤 Step 2: Request Pre-signed Upload URL');
    console.log('==========================================');
    console.log('🌩️  CLOUD CONCEPT: Pre-signed URLs enable direct-to-S3 uploads');
    console.log('   - Reduces server bandwidth usage');
    console.log('   - Improves scalability and performance');
    console.log('   - Maintains security through temporary signed URLs');
    console.log();
    
    const testFilePath = createTestFile();
    const fileStats = fs.statSync(testFilePath);
    
    const response = await axios.post(
      `${API_BASE_URL}/api/resources/upload-url`,
      {
        fileName: TEST_FILE.name,
        fileType: TEST_FILE.type,
        courseCode: TEST_FILE.courseCode,
        fileSize: fileStats.size
      },
      {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    const { uploadUrl, resourceId, s3Key, expiresIn } = response.data.data;
    testResourceId = resourceId;
    
    console.log('✅ Upload URL generated successfully');
    console.log(`   Resource ID: ${resourceId}`);
    console.log(`   S3 Key: ${s3Key}`);
    console.log(`   Expires in: ${expiresIn} seconds`);
    console.log(`   Upload URL: ${uploadUrl.substring(0, 100)}...`);
    console.log();
    console.log('🌩️  CLOUD BENEFIT: Server only generates URL, doesn\'t handle file');
    console.log();
    
    return { uploadUrl, resourceId, s3Key, testFilePath };
    
  } catch (error) {
    console.error('❌ Failed to get upload URL:', error.response?.data?.message || error.message);
    throw error;
  }
};

/**
 * Step 3: Upload file directly to S3
 * CLOUD CONCEPT: Direct client-to-S3 upload bypasses server
 */
const uploadFileToS3 = async (uploadUrl, testFilePath) => {
  try {
    console.log('☁️  Step 3: Direct Upload to S3');
    console.log('================================');
    console.log('🌩️  CLOUD CONCEPT: Direct-to-S3 upload bypasses server');
    console.log('   - File never touches the backend server');
    console.log('   - Reduces server load and bandwidth costs');
    console.log('   - Scales automatically with S3');
    console.log();
    
    const fileBuffer = fs.readFileSync(testFilePath);
    
    const uploadResponse = await axios.put(uploadUrl, fileBuffer, {
      headers: {
        'Content-Type': TEST_FILE.type
      }
    });
    
    console.log('✅ File uploaded directly to S3');
    console.log(`   Status: ${uploadResponse.status}`);
    console.log(`   File size: ${fileBuffer.length} bytes`);
    console.log();
    console.log('🌩️  CLOUD BENEFIT: Zero server bandwidth used for file transfer');
    console.log();
    
    // Clean up test file
    fs.unlinkSync(testFilePath);
    
    return true;
    
  } catch (error) {
    console.error('❌ S3 upload failed:', error.response?.status, error.response?.statusText);
    throw error;
  }
};

/**
 * Step 4: Save resource metadata to DynamoDB
 * CLOUD CONCEPT: Separation of file storage and metadata
 */
const saveResourceMetadata = async (resourceId, s3Key) => {
  try {
    console.log('📊 Step 4: Save Metadata to DynamoDB');
    console.log('====================================');
    console.log('🌩️  CLOUD CONCEPT: Separation of storage and metadata');
    console.log('   - Files stored in S3 (object storage)');
    console.log('   - Metadata stored in DynamoDB (NoSQL database)');
    console.log('   - Enables independent scaling and optimization');
    console.log();
    
    const response = await axios.post(
      `${API_BASE_URL}/api/resources`,
      {
        resourceId,
        s3Key,
        title: TEST_FILE.title,
        description: TEST_FILE.description,
        courseCode: TEST_FILE.courseCode,
        department: 'Computer Science',
        fileName: TEST_FILE.name,
        fileSize: 1024,
        fileType: TEST_FILE.type
      },
      {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    console.log('✅ Resource metadata saved to DynamoDB');
    console.log(`   Resource ID: ${response.data.data.resource.resourceId}`);
    console.log(`   Title: ${response.data.data.resource.title}`);
    console.log(`   Course: ${response.data.data.resource.courseCode}`);
    console.log(`   Status: ${response.data.data.resource.approved ? 'Approved' : 'Pending Approval'}`);
    console.log();
    console.log('🌩️  CLOUD BENEFIT: Fast metadata queries without touching files');
    console.log();
    
    return response.data.data.resource;
    
  } catch (error) {
    console.error('❌ Failed to save metadata:', error.response?.data?.message || error.message);
    throw error;
  }
};

/**
 * Step 5: List resources with cloud pagination
 * CLOUD CONCEPT: DynamoDB LastEvaluatedKey pagination
 */
const listResources = async () => {
  try {
    console.log('📋 Step 5: List Resources (Cloud Pagination)');
    console.log('=============================================');
    console.log('🌩️  CLOUD CONCEPT: DynamoDB LastEvaluatedKey pagination');
    console.log('   - Efficient for large datasets');
    console.log('   - No performance degradation with scale');
    console.log('   - Stateless pagination tokens');
    console.log();
    
    const response = await axios.get(
      `${API_BASE_URL}/api/resources?limit=10`,
      {
        headers: {
          'Authorization': `Bearer ${authToken}`
        }
      }
    );
    
    const { resources, pagination } = response.data.data;
    
    console.log('✅ Resources retrieved successfully');
    console.log(`   Count: ${resources.length}`);
    console.log(`   Has more: ${pagination.hasMore}`);
    console.log(`   Pagination token: ${pagination.lastEvaluatedKey ? 'Present' : 'None'}`);
    console.log();
    
    // Show our test resource
    const testResource = resources.find(r => r.resourceId === testResourceId);
    if (testResource) {
      console.log('📄 Test resource found:');
      console.log(`   Title: ${testResource.title}`);
      console.log(`   Course: ${testResource.courseCode}`);
      console.log(`   Can download: ${testResource.canDownload}`);
    }
    
    console.log();
    console.log('🌩️  CLOUD BENEFIT: Metadata-only queries are fast and cost-effective');
    console.log();
    
    return resources;
    
  } catch (error) {
    console.error('❌ Failed to list resources:', error.response?.data?.message || error.message);
    throw error;
  }
};

/**
 * Step 6: Get pre-signed download URL
 * CLOUD CONCEPT: Secure, temporary download access
 */
const getDownloadUrl = async () => {
  try {
    console.log('📥 Step 6: Request Pre-signed Download URL');
    console.log('==========================================');
    console.log('🌩️  CLOUD CONCEPT: Pre-signed URLs for secure downloads');
    console.log('   - Time-limited access for security');
    console.log('   - Direct S3 download reduces server load');
    console.log('   - No file streaming through server');
    console.log();
    
    const response = await axios.get(
      `${API_BASE_URL}/api/resources/${testResourceId}/download`,
      {
        headers: {
          'Authorization': `Bearer ${authToken}`
        }
      }
    );
    
    const { downloadUrl, fileName, fileSize, expiresIn } = response.data.data;
    
    console.log('✅ Download URL generated successfully');
    console.log(`   File name: ${fileName}`);
    console.log(`   File size: ${fileSize} bytes`);
    console.log(`   Expires in: ${expiresIn} seconds`);
    console.log(`   Download URL: ${downloadUrl.substring(0, 100)}...`);
    console.log();
    console.log('🌩️  CLOUD BENEFIT: Direct S3 access eliminates server bandwidth usage');
    console.log();
    
    return downloadUrl;
    
  } catch (error) {
    console.error('❌ Failed to get download URL:', error.response?.data?.message || error.message);
    throw error;
  }
};

/**
 * Step 7: Download file directly from S3
 * CLOUD CONCEPT: Direct client-to-S3 download
 */
const downloadFileFromS3 = async (downloadUrl) => {
  try {
    console.log('⬇️  Step 7: Direct Download from S3');
    console.log('===================================');
    console.log('🌩️  CLOUD CONCEPT: Direct S3 download bypasses server');
    console.log('   - File streams directly from S3 to client');
    console.log('   - Server bandwidth completely eliminated');
    console.log('   - Scales with S3\'s global infrastructure');
    console.log();
    
    const downloadResponse = await axios.get(downloadUrl, {
      responseType: 'arraybuffer'
    });
    
    console.log('✅ File downloaded directly from S3');
    console.log(`   Status: ${downloadResponse.status}`);
    console.log(`   Content-Type: ${downloadResponse.headers['content-type']}`);
    console.log(`   File size: ${downloadResponse.data.length} bytes`);
    console.log();
    console.log('🌩️  CLOUD BENEFIT: Global CDN delivery for optimal performance');
    console.log();
    
    return downloadResponse.data;
    
  } catch (error) {
    console.error('❌ S3 download failed:', error.response?.status, error.response?.statusText);
    throw error;
  }
};

/**
 * Step 8: Get cloud statistics (Admin feature)
 */
const getCloudStatistics = async () => {
  try {
    console.log('📊 Step 8: Cloud Resource Statistics');
    console.log('====================================');
    console.log('🌩️  CLOUD CONCEPT: Monitor resource usage for cost optimization');
    console.log();
    
    const response = await axios.get(
      `${API_BASE_URL}/api/resources/admin/cloud-stats`,
      {
        headers: {
          'Authorization': `Bearer ${authToken}`
        }
      }
    );
    
    const { database, storage } = response.data.data;
    
    console.log('✅ Cloud statistics retrieved');
    console.log();
    console.log('📊 DynamoDB Statistics:');
    console.log(`   Service: ${database.service}`);
    console.log(`   Total resources: ${database.total}`);
    console.log(`   Approved: ${database.approved}`);
    console.log(`   Pending: ${database.pending}`);
    console.log();
    console.log('🪣 S3 Statistics:');
    console.log(`   Service: ${storage.service}`);
    console.log(`   Bucket: ${storage.bucketName}`);
    console.log(`   Total objects: ${storage.totalObjects}`);
    console.log(`   Total size: ${storage.totalSizeMB} MB`);
    console.log();
    console.log('🌩️  CLOUD BENEFIT: Detailed metrics enable cost optimization');
    console.log();
    
  } catch (error) {
    // This might fail if user is not admin, which is expected
    console.log('⚠️  Cloud statistics require admin privileges');
    console.log();
  }
};

/**
 * Main test execution
 */
const runCloudAPITest = async () => {
  try {
    console.log('🌩️  MGSA Cloud Backend - API Testing');
    console.log('=====================================');
    console.log('Testing cloud-native file upload/download flow');
    console.log();
    console.log('CLOUD CONCEPTS DEMONSTRATED:');
    console.log('• Separation of compute and storage');
    console.log('• Direct-to-S3 uploads and downloads');
    console.log('• Pre-signed URLs for security');
    console.log('• Stateless backend operations');
    console.log('• DynamoDB pagination');
    console.log('• Cloud resource monitoring');
    console.log();
    console.log('='.repeat(60));
    console.log();
    
    // Execute test steps
    const authSuccess = await authenticateUser();
    if (!authSuccess) return;
    
    const { uploadUrl, resourceId, s3Key, testFilePath } = await getUploadUrl();
    await uploadFileToS3(uploadUrl, testFilePath);
    await saveResourceMetadata(resourceId, s3Key);
    await listResources();
    const downloadUrl = await getDownloadUrl();
    await downloadFileFromS3(downloadUrl);
    await getCloudStatistics();
    
    console.log('🎉 CLOUD API TEST COMPLETED SUCCESSFULLY!');
    console.log('=========================================');
    console.log();
    console.log('✅ All cloud concepts demonstrated:');
    console.log('   • Pre-signed URLs for secure access');
    console.log('   • Direct S3 uploads/downloads');
    console.log('   • Metadata separation (DynamoDB + S3)');
    console.log('   • Stateless backend architecture');
    console.log('   • Scalable cloud pagination');
    console.log('   • Resource monitoring and analytics');
    console.log();
    console.log('🌩️  The backend successfully demonstrates cloud-native patterns!');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    process.exit(1);
  }
};

// Run the test if this script is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runCloudAPITest();
}

export default runCloudAPITest;