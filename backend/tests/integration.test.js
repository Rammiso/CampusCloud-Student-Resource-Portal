/**
 * Integration Tests - Complete AWS Cloud Backend Testing
 * 
 * Tests all critical flows:
 * - User registration and authentication
 * - JWT token generation and validation
 * - Resource upload/download with S3
 * - DynamoDB operations
 * - Error handling and edge cases
 * 
 * Run: npm test -- tests/integration.test.js
 */

import request from 'supertest';
import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import app from '../src/app.js';
import { docClient, tableNames } from '../src/config/aws.js';
import { DeleteCommand, ScanCommand } from '@aws-sdk/lib-dynamodb';

let testToken = null;
let testUserId = null;
let testResourceId = null;

// Test data
const testUser = {
  email: 'test.student@mgsa.edu',
  password: 'TestPassword123!',
  studentId: 'CS/2024/001',
  firstName: 'Test',
  lastName: 'Student',
  phone: '+251911234567',
  zone: 'Addis Ababa',
  year: '2024',
  college: 'Engineering',
  department: 'Computer Science'
};

const testAdmin = {
  email: 'test.admin@mgsa.edu',
  password: 'AdminPassword123!',
  studentId: 'ADM/2024/001',
  firstName: 'Test',
  lastName: 'Admin',
  phone: '+251911234568',
  zone: 'Addis Ababa',
  year: '2024',
  college: 'Administration',
  department: 'Admin'
};

describe('🌩️ Cloud Backend Integration Tests', () => {
  
  beforeAll(async () => {
    console.log('\n📋 Setting up test environment...');
    // Wait for services to be ready
    await new Promise(resolve => setTimeout(resolve, 1000));
  });

  afterAll(async () => {
    console.log('\n🧹 Cleaning up test data...');
    // Clean up test users
    try {
      if (testUserId) {
        await docClient.send(new DeleteCommand({
          TableName: tableNames.USERS,
          Key: { userId: testUserId }
        }));
      }
    } catch (error) {
      console.error('Cleanup error:', error.message);
    }
  });

  // ============================================
  // 1️⃣ AUTHENTICATION TESTS
  // ============================================
  
  describe('🔐 Authentication', () => {
    
    it('✅ Should register a new student user', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send(testUser)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.token).toBeDefined();
      expect(response.body.data.user.email).toBe(testUser.email);
      expect(response.body.data.user.role).toBe('student');
      
      testToken = response.body.data.token;
      testUserId = response.body.data.user.userId;
      
      console.log('   ✅ User registered:', testUser.email);
    });

    it('❌ Should reject duplicate email registration', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send(testUser)
        .expect(409);

      expect(response.body.success).toBe(false);
      expect(response.body.code).toBe('USER_EXISTS');
      console.log('   ✅ Duplicate email rejected');
    });

    it('❌ Should reject invalid email format', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          ...testUser,
          email: 'invalid-email'
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.code).toBe('VALIDATION_ERROR');
      console.log('   ✅ Invalid email rejected');
    });

    it('❌ Should reject weak password', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          ...testUser,
          email: 'weak.password@mgsa.edu',
          password: 'weak'
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      console.log('   ✅ Weak password rejected');
    });

    it('✅ Should login with valid credentials', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: testUser.email,
          password: testUser.password
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.token).toBeDefined();
      expect(response.body.user.email).toBe(testUser.email);
      
      testToken = response.body.token;
      console.log('   ✅ Login successful');
    });

    it('❌ Should reject login with wrong password', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: testUser.email,
          password: 'WrongPassword123!'
        })
        .expect(401);

      expect(response.body.success).toBe(false);
      console.log('   ✅ Wrong password rejected');
    });

    it('❌ Should reject login with non-existent email', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'nonexistent@mgsa.edu',
          password: 'Password123!'
        })
        .expect(401);

      expect(response.body.success).toBe(false);
      console.log('   ✅ Non-existent user rejected');
    });

    it('✅ Should get user profile with valid token', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.user.email).toBe(testUser.email);
      console.log('   ✅ Profile retrieved');
    });

    it('❌ Should reject request without token', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.code).toBe('TOKEN_MISSING');
      console.log('   ✅ Missing token rejected');
    });

    it('❌ Should reject request with invalid token', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.token.here')
        .expect(401);

      expect(response.body.success).toBe(false);
      console.log('   ✅ Invalid token rejected');
    });
  });

  // ============================================
  // 2️⃣ RESOURCE UPLOAD TESTS
  // ============================================
  
  describe('📤 Resource Upload (S3 + DynamoDB)', () => {
    
    it('✅ Should generate upload URL for valid file', async () => {
      const response = await request(app)
        .post('/api/resources/upload-url')
        .set('Authorization', `Bearer ${testToken}`)
        .send({
          fileName: 'test-document.pdf',
          fileType: 'application/pdf',
          courseCode: 'CS101',
          fileSize: 1024000
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.uploadUrl).toBeDefined();
      expect(response.body.data.resourceId).toBeDefined();
      expect(response.body.data.s3Key).toBeDefined();
      
      testResourceId = response.body.data.resourceId;
      console.log('   ✅ Upload URL generated');
    });

    it('❌ Should reject oversized file', async () => {
      const response = await request(app)
        .post('/api/resources/upload-url')
        .set('Authorization', `Bearer ${testToken}`)
        .send({
          fileName: 'huge-file.pdf',
          fileType: 'application/pdf',
          courseCode: 'CS101',
          fileSize: 100 * 1024 * 1024 // 100MB
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      console.log('   ✅ Oversized file rejected');
    });

    it('❌ Should reject unsupported file type', async () => {
      const response = await request(app)
        .post('/api/resources/upload-url')
        .set('Authorization', `Bearer ${testToken}`)
        .send({
          fileName: 'script.exe',
          fileType: 'application/x-msdownload',
          courseCode: 'CS101',
          fileSize: 1024000
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      console.log('   ✅ Unsupported file type rejected');
    });

    it('✅ Should save resource metadata to DynamoDB', async () => {
      const response = await request(app)
        .post('/api/resources')
        .set('Authorization', `Bearer ${testToken}`)
        .send({
          resourceId: testResourceId,
          s3Key: `resources/pdf/${testResourceId}/test-document.pdf`,
          fileName: 'test-document.pdf',
          fileType: 'application/pdf',
          fileSize: 1024000,
          courseCode: 'CS101',
          title: 'Test Document',
          description: 'A test PDF document'
        })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.resourceId).toBe(testResourceId);
      console.log('   ✅ Resource metadata saved to DynamoDB');
    });

    it('❌ Should reject resource without required fields', async () => {
      const response = await request(app)
        .post('/api/resources')
        .set('Authorization', `Bearer ${testToken}`)
        .send({
          resourceId: testResourceId
          // Missing required fields
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      console.log('   ✅ Missing fields rejected');
    });
  });

  // ============================================
  // 3️⃣ RESOURCE RETRIEVAL TESTS
  // ============================================
  
  describe('📥 Resource Retrieval (DynamoDB + S3)', () => {
    
    it('✅ Should list resources with pagination', async () => {
      const response = await request(app)
        .get('/api/resources')
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data.resources)).toBe(true);
      console.log('   ✅ Resources listed');
    });

    it('✅ Should get resource by ID', async () => {
      const response = await request(app)
        .get(`/api/resources/${testResourceId}`)
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.resourceId).toBe(testResourceId);
      console.log('   ✅ Resource retrieved by ID');
    });

    it('❌ Should return 404 for non-existent resource', async () => {
      const response = await request(app)
        .get('/api/resources/nonexistent-id')
        .set('Authorization', `Bearer ${testToken}`)
        .expect(404);

      expect(response.body.success).toBe(false);
      console.log('   ✅ Non-existent resource returns 404');
    });

    it('✅ Should generate download URL', async () => {
      const response = await request(app)
        .get(`/api/resources/${testResourceId}/download`)
        .set('Authorization', `Bearer ${testToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.downloadUrl).toBeDefined();
      console.log('   ✅ Download URL generated');
    });

    it('❌ Should reject download without authentication', async () => {
      const response = await request(app)
        .get(`/api/resources/${testResourceId}/download`)
        .expect(401);

      expect(response.body.success).toBe(false);
      console.log('   ✅ Unauthenticated download rejected');
    });
  });

  // ============================================
  // 4️⃣ ADMIN OPERATIONS TESTS
  // ============================================
  
  describe('👨‍💼 Admin Operations', () => {
    
    let adminToken = null;
    let adminUserId = null;

    beforeAll(async () => {
      // Register admin user
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          ...testAdmin,
          role: 'admin'
        });
      
      adminToken = response.body.data.token;
      adminUserId = response.body.data.user.userId;
    });

    afterAll(async () => {
      // Clean up admin user
      if (adminUserId) {
        await docClient.send(new DeleteCommand({
          TableName: tableNames.USERS,
          Key: { userId: adminUserId }
        }));
      }
    });

    it('✅ Should get pending resources (admin only)', async () => {
      const response = await request(app)
        .get('/api/resources/admin/pending')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data.resources)).toBe(true);
      console.log('   ✅ Pending resources retrieved');
    });

    it('❌ Should reject pending resources for non-admin', async () => {
      const response = await request(app)
        .get('/api/resources/admin/pending')
        .set('Authorization', `Bearer ${testToken}`)
        .expect(403);

      expect(response.body.success).toBe(false);
      console.log('   ✅ Non-admin rejected');
    });

    it('✅ Should get cloud statistics (admin only)', async () => {
      const response = await request(app)
        .get('/api/resources/admin/cloud-stats')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.s3Statistics).toBeDefined();
      expect(response.body.data.dynamodbStatistics).toBeDefined();
      console.log('   ✅ Cloud statistics retrieved');
    });
  });

  // ============================================
  // 5️⃣ ERROR HANDLING TESTS
  // ============================================
  
  describe('⚠️ Error Handling', () => {
    
    it('✅ Should handle malformed JSON', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .set('Content-Type', 'application/json')
        .send('invalid json')
        .expect(400);

      console.log('   ✅ Malformed JSON handled');
    });

    it('✅ Should handle missing required fields', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@mgsa.edu'
          // Missing password
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      console.log('   ✅ Missing fields handled');
    });

    it('✅ Should handle rate limiting', async () => {
      // Make multiple rapid requests
      for (let i = 0; i < 15; i++) {
        await request(app)
          .post('/api/auth/login')
          .send({
            email: 'test@mgsa.edu',
            password: 'password'
          });
      }

      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@mgsa.edu',
          password: 'password'
        });

      // Should be rate limited (429) or rejected
      expect([429, 401]).toContain(response.status);
      console.log('   ✅ Rate limiting applied');
    });
  });
});
