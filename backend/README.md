# 🌩️ CampusCloud Backend

The cloud-native backend API for CampusCloud - a modern student resource portal built with AWS, Node.js, and Express.

## 🏗️ Architecture

CampusCloud backend demonstrates enterprise-grade cloud computing concepts:

- **AWS DynamoDB**: NoSQL database for user and resource metadata
- **AWS S3**: Object storage for academic files and documents
- **LocalStack**: Local AWS simulation for development
- **Pre-signed URLs**: Direct client-to-S3 uploads for scalability
- **JWT Authentication**: Stateless authentication for horizontal scaling

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- Docker & Docker Compose
- AWS CLI (optional)

### 1. Install Dependencies
```bash
npm install
```

### 2. Start LocalStack
```bash
docker-compose up -d
```

### 3. Configure Environment
```bash
cp .env.example .env
# Edit .env with your configuration
```

### 4. Initialize Cloud Infrastructure
```bash
# Create DynamoDB tables
npm run setup:tables

# Create S3 bucket
npm run setup:s3

# Validate setup
npm run validate:aws
```

### 5. Start Development Server
```bash
npm run dev
```

The API will be available at `http://localhost:3000`

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new student
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user profile

### Resources
- `POST /api/resources/upload-url` - Get S3 upload URL
- `POST /api/resources` - Save resource metadata
- `GET /api/resources` - List all resources
- `GET /api/resources/:id/download` - Get download URL

### Admin
- `GET /api/resources/admin/pending` - Pending resources
- `PUT /api/resources/:id/approve` - Approve resource
- `GET /api/resources/admin/cloud-stats` - Cloud statistics

## 📋 Testing

### Validate Infrastructure
```bash
npm run validate:aws
```

### Run Tests
```bash
# All tests
npm run test:all

# Integration tests
npm run test:integration

# End-to-end tests
npm run test:e2e
```

## 🗄️ Database Schema

### Users Table (DynamoDB)
```javascript
{
  userId: String (PK),
  email: String (GSI),
  passwordHash: String,
  role: String,
  firstName: String,
  lastName: String,
  studentId: String,
  // ... other fields
}
```

### Resources Table (DynamoDB)
```javascript
{
  resourceId: String (PK),
  courseCode: String (GSI),
  title: String,
  s3Key: String,
  fileType: String,
  uploadedBy: String,
  approved: Boolean,
  createdAt: String
}
```

## 🔐 Security Features

- Password hashing with bcrypt
- JWT token authentication
- Input validation with Joi
- Rate limiting
- CORS protection
- XSS prevention
- SQL injection protection

## 📊 Monitoring

### View Logs
```bash
npm run logs
```

### Cloud Statistics
```bash
# Get S3 bucket stats
aws s3 ls s3://campuscloud-resources --endpoint-url http://localhost:4566 --recursive

# Query DynamoDB
aws dynamodb scan --table-name Users --endpoint-url http://localhost:4566
```

## 🐳 Docker

### Build Image
```bash
npm run docker:build
```

### Run with Docker Compose
```bash
npm run docker:up
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests: `npm run test:all`
5. Submit a pull request

## 📜 License

MIT License - see LICENSE file for details.

---

*CampusCloud Backend - Powering the future of educational technology* ☁️🎓