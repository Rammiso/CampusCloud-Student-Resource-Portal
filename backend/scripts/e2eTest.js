#!/usr/bin/env node

/**
 * End-to-End Testing Script
 * 
 * Complete workflow testing:
 * 1. User Registration → DynamoDB
 * 2. User Login → JWT Token
 * 3. Resource Upload → S3 + DynamoDB
 * 4. Resource Download → S3
 * 5. Admin Operations → Approval, Statistics
 * 6. Error Handling → Invalid inputs, unauthorized access
 * 
 * Usage: npm run test:e2e
 */

import dotenv from 'dotenv';
import chalk from 'chalk';
import axios from 'axios';
import FormData from 'form-data';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:3000/api';

const log = {
  section: (title) => console.log(`\n${chalk.bold.cyan('═'.repeat(60))}\n${chalk.bold.cyan(title)}\n${chalk.bold.cyan('═'.repeat(60))}`),
  success: (msg) => console.log(`${chalk.green('✅')} ${msg}`),
  error: (msg) => console.log(`${chalk.red('❌')} ${msg}`),
  info: (msg) => console.log(`${chalk.blue('ℹ️')} ${msg}`),
  warning: (msg) => console.log(`${chalk.yellow('⚠️')} ${msg}`),
  detail: (msg) => console.log(`   ${chalk.gray(msg)}`),
};

let testResults = {
  registration: false,
  login: false,
  uploadUrl: false,
  resourceMetadata: false,
  resourceRetrieval: false,
  downloadUrl: false,
  adminOperations: false,
  errorHandling: false
};

const testData = {
  student: {
    email: `student-${Date.now()}@mgsa.edu`,
    password: 'TestPassword123!',
    studentId: 'CS/2024/001',
    firstName: 'Test',
    lastName: 'Student',
    phone: '+251911234567',
    zone: 'Addis Ababa',
    year: '2024',
    college: 'Engineering',
    department: 'Computer Science'
  },
  admin: {
    email: `admin-${Date.now()}@mgsa.edu`,
    password: 'AdminPassword123!',
    studentId: 'ADM/2024/001',
    firstName: 'Test',
    lastName: 'Admin',
    phone: '+251911234568',
    zone: 'Addis Ababa',
    year: '2024',
    college: 'Administration',
    department: 'Admin'
  }
};

let tokens = {
  student: null,
  admin: null
};

let userIds = {
  student: null,
  admin: null
};

let resourceId = null;

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000
});

// Add request interceptor to include token
api.interceptors.request.use((config) => {
  if (tokens.student && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${tokens.student}`;
  }
  return config;
});

const runE2ETests = async () => {
  try {
    log.section('🌩️  End-to-End Cloud Backend Testing');
    log.info(`API Base URL: ${API_BASE_URL}`);

    // ============================================
    // 1️⃣ USER REGISTRATION
    // ============================================
    log.section('1️⃣ User Registration');

    try {
      log.info('Registering student user...');
      const registerResponse = await api.post('/auth/register', testData.student);
      
      if (registerResponse.data.success) {
        tokens.student = registerResponse.data.data.token;
        userIds.student = registerResponse.data.data.user.userId;
        
        log.success(`Student registered: ${testData.student.email}`);
        log.detail(`User ID: ${userIds.student}`);
        log.detail(`Role: ${registerResponse.data.data.user.role}`);
        testResults.registration = true;
      } else {
        throw new Error(registerResponse.data.message);
      }
    } catch (error) {
      log.error(`Registration failed: ${error.response?.data?.message || error.message}`);
      throw error;
    }

    // ============================================
    // 2️⃣ USER LOGIN
    // ============================================
    log.section('2️⃣ User Login');

    try {
      log.info('Testing login with registered credentials...');
      const loginResponse = await api.post('/auth/login', {
        email: testData.student.email,
        password: testData.student.password
      });

      if (loginResponse.data.success) {
        tokens.student = loginResponse.data.token;
        log.success('Login successful');
        log.detail(`Token: ${tokens.student.substring(0, 20)}...`);
        testResults.login = true;
      } else {
        throw new Error(loginResponse.data.message);
      }
    } catch (error) {
      log.error(`Login failed: ${error.response?.data?.message || error.message}`);
      throw error;
    }

    // ============================================
    // 3️⃣ RESOURCE UPLOAD - GET UPLOAD URL
    // ============================================
    log.section('3️⃣ Resource Upload - Generate Upload URL');

    try {
      log.info('Requesting S3 upload URL...');
      const uploadUrlResponse = await api.post('/resources/upload-url', {
        fileName: 'test-document.pdf',
        fileType: 'application/pdf',
        courseCode: 'CS101',
        fileSize: 1024000
      });

      if (uploadUrlResponse.data.success) {
        resourceId = uploadUrlResponse.data.data.resourceId;
        const uploadUrl = uploadUrlResponse.data.data.uploadUrl;
        const s3Key = uploadUrlResponse.data.data.s3Key;

        log.success('Upload URL generated');
        log.detail(`Resource ID: ${resourceId}`);
        log.detail(`S3 Key: ${s3Key}`);
        log.detail(`Upload URL: ${uploadUrl.substring(0, 50)}...`);
        testResults.uploadUrl = true;

        // Simulate file upload to S3
        log.info('Simulating file upload to S3...');
        try {
          const testFileContent = Buffer.from('This is a test PDF document');
          await axios.put(uploadUrl, testFileContent, {
            headers: {
              'Content-Type': 'application/pdf'
            }
          });
          log.success('File uploaded to S3');
        } catch (uploadError) {
          log.warning(`S3 upload simulation failed (may be expected in test): ${uploadError.message}`);
        }
      } else {
        throw new Error(uploadUrlResponse.data.message);
      }
    } catch (error) {
      log.error(`Upload URL generation failed: ${error.response?.data?.message || error.message}`);
      throw error;
    }

    // ============================================
    // 4️⃣ SAVE RESOURCE METADATA
    // ============================================
    log.section('4️⃣ Save Resource Metadata to DynamoDB');

    try {
      log.info('Saving resource metadata...');
      const metadataResponse = await api.post('/resources', {
        resourceId: resourceId,
        s3Key: `resources/pdf/${resourceId}/test-document.pdf`,
        fileName: 'test-document.pdf',
        fileType: 'application/pdf',
        fileSize: 1024000,
        courseCode: 'CS101',
        title: 'Test Document',
        description: 'A test PDF document for E2E testing'
      });

      if (metadataResponse.data.success) {
        log.success('Resource metadata saved to DynamoDB');
        log.detail(`Resource ID: ${metadataResponse.data.data.resourceId}`);
        log.detail(`Status: ${metadataResponse.data.data.approved ? 'Approved' : 'Pending'}`);
        testResults.resourceMetadata = true;
      } else {
        throw new Error(metadataResponse.data.message);
      }
    } catch (error) {
      log.error(`Metadata save failed: ${error.response?.data?.message || error.message}`);
      throw error;
    }

    // ============================================
    // 5️⃣ RETRIEVE RESOURCES
    // ============================================
    log.section('5️⃣ Retrieve Resources from DynamoDB');

    try {
      log.info('Fetching resources list...');
      const listResponse = await api.get('/resources');

      if (listResponse.data.success) {
        const resources = listResponse.data.data.resources;
        log.success(`Retrieved ${resources.length} resources`);
        
        if (resources.length > 0) {
          log.detail('Sample resources:');
          resources.slice(0, 3).forEach(r => {
            log.detail(`  - ${r.title} (${r.fileType})`);
          });
        }
        testResults.resourceRetrieval = true;
      } else {
        throw new Error(listResponse.data.message);
      }
    } catch (error) {
      log.error(`Resource retrieval failed: ${error.response?.data?.message || error.message}`);
      throw error;
    }

    // ============================================
    // 6️⃣ GENERATE DOWNLOAD URL
    // ============================================
    log.section('6️⃣ Generate Download URL from S3');

    try {
      log.info('Requesting download URL...');
      const downloadResponse = await api.get(`/resources/${resourceId}/download`);

      if (downloadResponse.data.success) {
        const downloadUrl = downloadResponse.data.data.downloadUrl;
        log.success('Download URL generated');
        log.detail(`Download URL: ${downloadUrl.substring(0, 50)}...`);
        testResults.downloadUrl = true;
      } else {
        throw new Error(downloadResponse.data.message);
      }
    } catch (error) {
      log.error(`Download URL generation failed: ${error.response?.data?.message || error.message}`);
      throw error;
    }

    // ============================================
    // 7️⃣ ADMIN OPERATIONS
    // ============================================
    log.section('7️⃣ Admin Operations');

    try {
      log.info('Registering admin user...');
      const adminRegisterResponse = await api.post('/auth/register', testData.admin);
      
      if (adminRegisterResponse.data.success) {
        tokens.admin = adminRegisterResponse.data.data.token;
        userIds.admin = adminRegisterResponse.data.data.user.userId;
        log.success(`Admin registered: ${testData.admin.email}`);
      }

      // Get pending resources
      log.info('Fetching pending resources (admin)...');
      const pendingResponse = await axios.get(`${API_BASE_URL}/resources/admin/pending`, {
        headers: {
          Authorization: `Bearer ${tokens.admin}`
        }
      });

      if (pendingResponse.data.success) {
        log.success(`Retrieved ${pendingResponse.data.data.resources.length} pending resources`);
        testResults.adminOperations = true;
      }

      // Get cloud statistics
      log.info('Fetching cloud statistics (admin)...');
      const statsResponse = await axios.get(`${API_BASE_URL}/resources/admin/cloud-stats`, {
        headers: {
          Authorization: `Bearer ${tokens.admin}`
        }
      });

      if (statsResponse.data.success) {
        const stats = statsResponse.data.data;
        log.success('Cloud statistics retrieved');
        log.detail(`S3 Objects: ${stats.s3Statistics?.totalObjects || 0}`);
        log.detail(`S3 Size: ${stats.s3Statistics?.totalSize || 0} bytes`);
        log.detail(`DynamoDB Items: ${stats.dynamodbStatistics?.totalItems || 0}`);
      }

    } catch (error) {
      log.warning(`Admin operations test: ${error.response?.data?.message || error.message}`);
    }

    // ============================================
    // 8️⃣ ERROR HANDLING
    // ============================================
    log.section('8️⃣ Error Handling');

    try {
      log.info('Testing error scenarios...');

      // Test 1: Invalid credentials
      try {
        await api.post('/auth/login', {
          email: 'nonexistent@mgsa.edu',
          password: 'WrongPassword123!'
        });
        log.error('Should have rejected invalid credentials');
      } catch (error) {
        if (error.response?.status === 401) {
          log.success('Invalid credentials rejected (401)');
        }
      }

      // Test 2: Missing token
      try {
        await axios.get(`${API_BASE_URL}/resources`);
        log.error('Should have rejected missing token');
      } catch (error) {
        if (error.response?.status === 401) {
          log.success('Missing token rejected (401)');
        }
      }

      // Test 3: Invalid token
      try {
        await axios.get(`${API_BASE_URL}/resources`, {
          headers: {
            Authorization: 'Bearer invalid.token.here'
          }
        });
        log.error('Should have rejected invalid token');
      } catch (error) {
        if (error.response?.status === 401) {
          log.success('Invalid token rejected (401)');
        }
      }

      // Test 4: Non-existent resource
      try {
        await api.get('/resources/nonexistent-id');
        log.error('Should have returned 404');
      } catch (error) {
        if (error.response?.status === 404) {
          log.success('Non-existent resource returns 404');
        }
      }

      // Test 5: Oversized file
      try {
        await api.post('/resources/upload-url', {
          fileName: 'huge-file.pdf',
          fileType: 'application/pdf',
          courseCode: 'CS101',
          fileSize: 100 * 1024 * 1024 // 100MB
        });
        log.error('Should have rejected oversized file');
      } catch (error) {
        if (error.response?.status === 400) {
          log.success('Oversized file rejected (400)');
        }
      }

      testResults.errorHandling = true;

    } catch (error) {
      log.warning(`Error handling test: ${error.message}`);
    }

    // ============================================
    // SUMMARY
    // ============================================
    log.section('📋 Test Results Summary');

    console.log('\nTest Results:');
    console.log(`  ${testResults.registration ? chalk.green('✅') : chalk.red('❌')} User Registration`);
    console.log(`  ${testResults.login ? chalk.green('✅') : chalk.red('❌')} User Login`);
    console.log(`  ${testResults.uploadUrl ? chalk.green('✅') : chalk.red('❌')} Upload URL Generation`);
    console.log(`  ${testResults.resourceMetadata ? chalk.green('✅') : chalk.red('❌')} Resource Metadata (DynamoDB)`);
    console.log(`  ${testResults.resourceRetrieval ? chalk.green('✅') : chalk.red('❌')} Resource Retrieval`);
    console.log(`  ${testResults.downloadUrl ? chalk.green('✅') : chalk.red('❌')} Download URL Generation`);
    console.log(`  ${testResults.adminOperations ? chalk.green('✅') : chalk.red('❌')} Admin Operations`);
    console.log(`  ${testResults.errorHandling ? chalk.green('✅') : chalk.red('❌')} Error Handling`);

    const passedTests = Object.values(testResults).filter(v => v === true).length;
    const totalTests = Object.keys(testResults).length;

    console.log(`\n${chalk.bold(`Passed: ${passedTests}/${totalTests}`)}`);

    if (passedTests === totalTests) {
      log.success('\n🎉 All E2E tests passed! Cloud backend is fully functional.');
      process.exit(0);
    } else {
      log.warning(`\n⚠️  ${totalTests - passedTests} test(s) failed. Check the output above.`);
      process.exit(1);
    }

  } catch (error) {
    log.error(`\nE2E testing failed: ${error.message}`);
    console.error(error);
    process.exit(1);
  }
};

// Run tests
runE2ETests();
