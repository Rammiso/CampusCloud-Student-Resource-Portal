# 🌩️ CampusCloud Testing Guide

Complete validation and testing procedures for CampusCloud - the AWS-integrated student resource portal.

## Table of Contents
1. [Environment Setup](#environment-setup)
2. [AWS Infrastructure Validation](#aws-infrastructure-validation)
3. [Backend Testing](#backend-testing)
4. [Frontend Testing](#frontend-testing)
5. [End-to-End Testing](#end-to-end-testing)
6. [Troubleshooting](#troubleshooting)

---

## Environment Setup

### Prerequisites
- Node.js 18+ and npm
- Docker and Docker Compose (for LocalStack)
- AWS CLI (optional, for debugging)

### 1. Start LocalStack

```bash
cd backend

# Start LocalStack with Docker Compose
docker-compose up -d

# Verify LocalStack is running
docker ps | grep localstack
```

Expected output:
```
localstack/localstack:latest   Up 2 minutes   0.0.0.0:4566->4566/tcp
```

### 2. Configure Environment Variables

```bash
# Backend
cd backend
cp .env.example .env

# Verify .env contains:
AWS_REGION=us-east-1
AWS_ENDPOINT=http://localhost:4566
AWS_ACCESS_KEY_ID=test
AWS_SECRET_ACCESS_KEY=test
S3_BUCKET_NAME=campuscloud-resources
DYNAMODB_USERS_TABLE=CampusCloud_Users
DYNAMODB_RESOURCES_TABLE=CampusCloud_Resources
DYNAMODB_LOGS_TABLE=CampusCloud_AccessLogs
JWT_SECRET=your-secret-key-here
```

### 3. Install Dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

---

## AWS Infrastructure Validation

### Step 1: Validate AWS Setup

```bash
cd backend

# Run AWS validation script
npm run validate:aws
```

**Expected Output:**
```
✅ AWS services are accessible
✅ S3 bucket exists: campuscloud-resources
✅ Bucket policy denies public access (secure)
✅ Found 3 DynamoDB tables
✅ All required tables exist
✅ AWS SDK v3 is properly configured
✅ DynamoDB write operation successful
🎉 All validations passed! CampusCloud infrastructure is ready.
```

### Step 2: Initialize Cloud Infrastructure

```bash
# Create DynamoDB tables
npm run setup:tables

# Create S3 bucket and folders
npm run setup:s3

# Seed admin user (optional)
npm run seed:admin
```

### Step 3: Verify Infrastructure

```bash
# List DynamoDB tables
aws dynamodb list-tables --endpoint-url http://localhost:4566

# List S3 buckets
aws s3 ls --endpoint-url http://localhost:4566

# List S3 objects
aws s3 ls s3://campuscloud-resources --endpoint-url http://localhost:4566 --recursive
```

---

## Backend Testing

### Unit Tests

```bash
cd backend

# Run all unit tests
npm test

# Run specific test file
npm test -- tests/auth.test.js

# Run with coverage
npm test -- --coverage
```

### Integration Tests

```bash
# Run integration tests
npm run test:integration

# Expected output:
# ✅ User Registration
# ✅ User Login
# ✅ Resource Upload
# ✅ Resource Retrieval
# ✅ Admin Operations
# ✅ Error Handling
```

### API Testing with Postman

1. **Import Collection**
   - Open Postman
   - Import: `backend/postman/CampusCloud-API.postman_collection.json`

2. **Set Environment**
   - Select environment: `LocalStack Development`
   - Base URL: `http://localhost:3000/api`

3. **Test Endpoints**
   - Auth → Register
   - Auth → Login
   - Resources → Get Upload URL
   - Resources → Upload Metadata
   - Resources → List Resources
   - Resources → Download

---

## Frontend Testing

### Unit Tests

```bash
cd frontend

# Run all tests
npm test

# Run specific test file
npm test -- tests/AuthContext.test.js

# Run with coverage
npm test -- --coverage
```

### Integration Tests

```bash
# Run frontend integration tests
npm run test:integration

# Expected output:
# ✅ Authentication Integration
# ✅ Resource Upload Integration
# ✅ Resource Retrieval Integration
# ✅ Error Handling Integration
# ✅ Role-Based Access Control
```

### Manual Testing

1. **Start Frontend Dev Server**
   ```bash
   npm run dev
   ```

2. **Test Registration**
   - Navigate to `/register`
   - Fill form with test data
   - Verify user created in DynamoDB
   - Verify token stored in localStorage

3. **Test Login**
   - Navigate to `/login`
   - Use registered credentials
   - Verify token in localStorage
   - Verify redirect to dashboard

4. **Test Resource Upload**
   - Navigate to `/upload`
   - Select PDF file (< 50MB)
   - Verify upload progress
   - Verify file in S3
   - Verify metadata in DynamoDB

5. **Test Resource Download**
   - Navigate to `/resources`
   - Click download on resource
   - Verify file downloads from S3

---

## End-to-End Testing

### Complete Workflow Test

```bash
cd backend

# Run full E2E test suite
npm run test:e2e

# Expected output:
# 1️⃣ User Registration ✅
# 2️⃣ User Login ✅
# 3️⃣ Resource Upload - Generate Upload URL ✅
# 4️⃣ Save Resource Metadata to DynamoDB ✅
# 5️⃣ Retrieve Resources from DynamoDB ✅
# 6️⃣ Generate Download URL from S3 ✅
# 7️⃣ Admin Operations ✅
# 8️⃣ Error Handling ✅
# 🎉 All E2E tests passed!
```

### Test Scenarios

#### Scenario 1: Complete Student Journey
```
1. Register new student
2. Login with credentials
3. Upload PDF resource
4. View uploaded resource
5. Download resource
6. Logout
```

#### Scenario 2: Admin Operations
```
1. Register admin user
2. Login as admin
3. View pending resources
4. Approve resource
5. View cloud statistics
6. Delete resource
```

#### Scenario 3: Error Handling
```
1. Try login with wrong password → 401
2. Try access without token → 401
3. Try upload oversized file → 400
4. Try upload unsupported type → 400
5. Try download non-existent file → 404
```

---

## Testing Checklist

### ✅ Authentication
- [ ] User registration with valid data
- [ ] User registration with duplicate email (rejected)
- [ ] User registration with invalid email (rejected)
- [ ] User registration with weak password (rejected)
- [ ] User login with correct credentials
- [ ] User login with wrong password (rejected)
- [ ] User login with non-existent email (rejected)
- [ ] JWT token stored in localStorage
- [ ] JWT token included in API requests
- [ ] Token expiration handling
- [ ] User logout clears token

### ✅ Resource Upload
- [ ] Generate S3 upload URL
- [ ] Upload file to S3 via pre-signed URL
- [ ] Save resource metadata to DynamoDB
- [ ] File size validation (max 50MB)
- [ ] File type validation (PDF, DOC, DOCX, etc.)
- [ ] Upload progress tracking
- [ ] Error handling for oversized files
- [ ] Error handling for unsupported types

### ✅ Resource Retrieval
- [ ] List all resources
- [ ] Filter resources by course
- [ ] Filter resources by department
- [ ] Search resources by title
- [ ] Pagination with DynamoDB LastEvaluatedKey
- [ ] Get resource details
- [ ] Generate S3 download URL
- [ ] Download file from S3
- [ ] Increment download count

### ✅ Admin Operations
- [ ] View pending resources
- [ ] Approve resource
- [ ] Reject resource
- [ ] Delete resource (S3 + DynamoDB)
- [ ] View cloud statistics
- [ ] View S3 bucket stats
- [ ] View DynamoDB stats
- [ ] Access control (admin only)

### ✅ Error Handling
- [ ] 400 Bad Request (validation errors)
- [ ] 401 Unauthorized (missing/invalid token)
- [ ] 403 Forbidden (insufficient permissions)
- [ ] 404 Not Found (resource doesn't exist)
- [ ] 409 Conflict (duplicate email)
- [ ] 429 Too Many Requests (rate limiting)
- [ ] 500 Internal Server Error (server errors)
- [ ] Network error handling
- [ ] Timeout handling

### ✅ Security
- [ ] Password hashing (bcrypt)
- [ ] JWT token validation
- [ ] CORS headers
- [ ] Rate limiting
- [ ] Input validation and sanitization
- [ ] XSS protection
- [ ] SQL injection prevention
- [ ] S3 bucket policy (deny public access)
- [ ] Pre-signed URL expiration

---

## Performance Testing

### Load Testing

```bash
# Install Apache Bench
# macOS: brew install httpd
# Ubuntu: sudo apt-get install apache2-utils

# Test registration endpoint (10 concurrent requests, 100 total)
ab -n 100 -c 10 -p data.json -T application/json http://localhost:3000/api/auth/register

# Test resource listing (50 concurrent requests, 500 total)
ab -n 500 -c 50 -H "Authorization: Bearer <token>" http://localhost:3000/api/resources
```

### Expected Performance
- Registration: < 500ms
- Login: < 300ms
- Resource upload URL: < 200ms
- Resource listing: < 500ms
- Resource download: < 1000ms

---

## Troubleshooting

### LocalStack Not Running

```bash
# Check if container is running
docker ps | grep localstack

# Start LocalStack
docker-compose up -d

# View logs
docker-compose logs -f localstack
```

### AWS Credentials Error

```bash
# Verify credentials in .env
cat .env | grep AWS_

# Test AWS connection
aws sts get-caller-identity --endpoint-url http://localhost:4566
```

### DynamoDB Table Not Found

```bash
# List tables
aws dynamodb list-tables --endpoint-url http://localhost:4566

# Create tables
npm run setup:tables

# Verify table creation
aws dynamodb describe-table \
  --table-name CampusCloud_Users \
  --endpoint-url http://localhost:4566
```

### S3 Bucket Not Found

```bash
# List buckets
aws s3 ls --endpoint-url http://localhost:4566

# Create bucket
npm run setup:s3

# Verify bucket
aws s3api head-bucket \
  --bucket campuscloud-resources \
  --endpoint-url http://localhost:4566
```

---

## Test Reports

### Generate Test Report

```bash
# Generate HTML report
npm run test:report

# Open report
open coverage/index.html
```

### Sample Report Output

```
CampusCloud Test Summary
========================
Total Tests: 45
Passed: 45
Failed: 0
Skipped: 0
Duration: 12.5s

Coverage
========
Statements: 92%
Branches: 88%
Functions: 95%
Lines: 91%

Cloud Infrastructure
====================
✅ AWS Health: Healthy
✅ S3 Bucket: Operational
✅ DynamoDB: Operational
✅ Pre-signed URLs: Working
✅ Data Operations: Working
```

---

## Support

For issues or questions:
1. Check [Troubleshooting](#troubleshooting) section
2. Review test logs: `npm run logs`
3. Check AWS/LocalStack status: `npm run validate:aws`
4. Review error messages in browser console
5. Check backend logs: `docker-compose logs -f`

---

*CampusCloud Testing Guide - Ensuring quality and reliability* ✅🌩️