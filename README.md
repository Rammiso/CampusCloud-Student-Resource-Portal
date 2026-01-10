# 🌩️ CampusCloud - Cloud-Based Student Resource Portal

CampusCloud is a modern, cloud-native student resource management platform built with AWS, React, and Node.js. This comprehensive portal empowers students with seamless access to academic resources while demonstrating enterprise-grade cloud computing concepts including IaaS, PaaS, DBaaS, and object storage.

Designed for **Haramaya University** students, CampusCloud provides a scalable, secure, and efficient way to share and access educational materials through cutting-edge cloud technologies.

---

## 🚀 Tech Stack

**Frontend:**
- React (Vite)
- Tailwind CSS
- Framer Motion (animations)
- Lucide Icons
- Axios for API communication

**Backend:**
- Node.js + Express.js
- AWS DynamoDB (NoSQL Database)
- AWS S3 (Object Storage)
- JWT Authentication
- LocalStack (Development Environment)

**Cloud Infrastructure:**
- AWS SDK v3
- Docker & Docker Compose
- Pre-signed URLs for direct S3 uploads
- DynamoDB Global Secondary Indexes

---

## 🎯 Core Features

### 🧑‍🎓 Student Portal
- Secure user registration and authentication
- JWT-based session management
- Role-based access control (Student/Admin)
- Profile management with cloud storage

### 🗂️ Cloud Resource Management
- Direct-to-S3 file uploads with pre-signed URLs
- Support for PDFs, documents, images, and archives
- Metadata storage in DynamoDB
- Advanced filtering and search capabilities
- Download tracking and analytics

### 🔐 Security & Scalability
- Password hashing with bcrypt
- Input validation and sanitization
- Rate limiting and CORS protection
- Horizontal scaling with stateless architecture
- Comprehensive audit logging

### 🧑‍💼 Admin Dashboard
- Resource approval workflow
- Cloud infrastructure statistics
- User management and analytics
- S3 and DynamoDB monitoring
- Bulk operations and data export

---

## 🏗️ Cloud Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    CampusCloud Frontend                     │
│  - React SPA with Authentication                            │
│  - Resource Upload/Download Interface                       │
│  - Admin Dashboard                                          │
└────────────────────┬────────────────────────────────────────┘
                     │ Axios + JWT
┌────────────────────▼────────────────────────────────────────┐
│              CampusCloud Backend API                        │
│  - Auth Routes (register, login, logout)                    │
│  - Resource Routes (upload, download, list)                 │
│  - Admin Routes (approve, delete, statistics)               │
│  - Middleware (auth, validation, logging)                   │
└────────────────────┬────────────────────────────────────────┘
                     │ AWS SDK v3
        ┌────────────┴────────────┐
        │                         │
┌───────▼──────────┐    ┌────────▼──────────┐
│   DynamoDB       │    │   S3 Bucket       │
│  - Users Table   │    │  - Academic Files │
│  - Resources     │    │  - Documents      │
│  - AccessLogs    │    │  - Media Assets   │
└──────────────────┘    └───────────────────┘
```

## 🧩 Project Structure

```
CampusCloud/
│
├── cloud-backend/                 # Node.js/Express backend
│   ├── src/
│   │   ├── app.js                # Express app setup
│   │   ├── config/               # AWS SDK configuration
│   │   │   ├── aws.js            # DynamoDB & S3 clients
│   │   │   ├── dynamodb.js       # Table schemas
│   │   │   └── s3.js             # S3 bucket setup
│   │   ├── controllers/          # Route handlers
│   │   ├── services/             # Business logic
│   │   ├── middleware/           # Auth, validation, logging
│   │   ├── routes/               # API endpoints
│   │   └── scripts/              # Setup & testing scripts
│   ├── tests/                    # Integration tests
│   ├── scripts/                  # Validation & E2E tests
│   ├── docker-compose.yml        # LocalStack setup
│   └── package.json
│
├── frontend/                     # React frontend
│   ├── src/
│   │   ├── pages/                # Page components
│   │   ├── components/           # Reusable components
│   │   ├── context/              # React Context (Auth)
│   │   ├── api/                  # API services
│   │   └── App.jsx               # Main app component
│   ├── tests/                    # Integration tests
│   └── package.json
│
├── TESTING_GUIDE.md              # Complete testing documentation
└── README.md                      # This file
```

---

## 🛠️ Quick Start

### Prerequisites
- Node.js 18+
- Docker & Docker Compose
- npm or yarn

### 1. Clone the repository

```bash
git clone <repository-url>
cd CampusCloud

# Install dependencies
cd cloud-backend && npm install
cd ../frontend && npm install
```

### 2. Start LocalStack (AWS Simulation)

```bash
cd cloud-backend
docker-compose up -d

# Verify LocalStack is running
docker ps | grep localstack
```

### 3. Configure Environment Variables

```bash
# Backend
cd cloud-backend
cp .env.example .env

# Frontend
cd ../frontend
cp .env.example .env
```

### 4. Initialize Cloud Infrastructure

```bash
cd cloud-backend

# Create DynamoDB tables
npm run setup:tables

# Create S3 bucket
npm run setup:s3

# Validate setup
npm run validate:aws
```

### 5. Start CampusCloud Services

```bash
# Terminal 1: Backend API
cd cloud-backend
npm run dev

# Terminal 2: Frontend
cd ../frontend
npm run dev
```

Visit `http://localhost:5173` to access CampusCloud.

## 📋 Testing CampusCloud

### Validate AWS Infrastructure

```bash
cd cloud-backend
npm run validate:aws
```

### Run Integration Tests

```bash
# Backend integration tests
npm run test:integration

# Frontend integration tests
cd ../frontend
npm run test:integration
```

### End-to-End Testing

```bash
cd cloud-backend
npm run test:e2e
```

### Full Test Suite

```bash
npm run test:all
```

## 🔧 CampusCloud API Endpoints

### Authentication
- `POST /api/auth/register` - Register new student
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/me` - Get current user profile
- `PUT /api/auth/change-password` - Change password

### Resources
- `POST /api/resources/upload-url` - Get S3 upload URL
- `POST /api/resources` - Save resource metadata
- `GET /api/resources` - List all resources
- `GET /api/resources/:id` - Get resource details
- `GET /api/resources/:id/download` - Get download URL
- `DELETE /api/resources/:id` - Delete resource

### Admin
- `GET /api/resources/admin/pending` - Pending resources
- `PUT /api/resources/:id/approve` - Approve resource
- `GET /api/resources/admin/cloud-stats` - Cloud statistics

## 📊 Cloud Infrastructure Monitoring

### View Backend Logs
```bash
# CampusCloud backend logs
npm run logs

# LocalStack logs
docker-compose logs -f localstack
```

### Database Operations
```bash
# Query DynamoDB tables
aws dynamodb scan \
  --table-name Users \
  --endpoint-url http://localhost:4566

# List S3 objects
aws s3 ls s3://campuscloud-resources \
  --endpoint-url http://localhost:4566 --recursive
```


🧠 Vision & Mission
Vision: To produce capable, responsible, and united students who contribute positively to their community.
Mission: To empower Haramaya University students through education, mentorship, and service — ensuring that no student is left behind.

🖼️ Preview
(Add your screenshots here after deployment)

Home Page	Dashboard	Gallery

🤝 Contributors
Role	Name
Lead Developer	Musab Hassen
Backend Developer	Yihune Belay, Sultan Adinan
Frontend Developer	Ezedin, Nadhi, Gifti
Design & Content	MGSA Team

📜 License
Released under the MIT License.
© 2025 Murti Guuto Students Association (MGSA)

🌟 Support
If you like this project, give it a ⭐ on GitHub and share it with your friends!
Together, let’s empower more students.
```

## 🧠 Vision & Mission

**Vision:** To create a cutting-edge, cloud-native platform that revolutionizes how students access and share academic resources.

**Mission:** To empower Haramaya University students through innovative cloud technology, ensuring seamless access to educational materials while demonstrating modern software engineering practices.

## 🌟 CampusCloud Features

### ✅ Cloud-Native Architecture
- **Scalable**: Built on AWS infrastructure for unlimited growth
- **Secure**: Enterprise-grade security with JWT authentication
- **Fast**: Direct S3 uploads eliminate server bottlenecks
- **Reliable**: DynamoDB ensures 99.99% uptime

### ✅ Student Experience
- **Intuitive Interface**: Modern React UI with smooth animations
- **Mobile Responsive**: Access CampusCloud from any device
- **Real-time Updates**: Live notifications and progress tracking
- **Smart Search**: Advanced filtering and search capabilities

### ✅ Admin Control
- **Resource Management**: Approve, reject, and organize content
- **Analytics Dashboard**: Monitor usage and performance metrics
- **User Administration**: Manage student accounts and permissions
- **Cloud Monitoring**: Real-time AWS infrastructure insights

## 🖼️ CampusCloud Preview
*Screenshots will be added after deployment*

| Home Page | Dashboard | Admin Panel |
|-----------|-----------|-------------|
| Coming Soon | Coming Soon | Coming Soon |

## 🤝 CampusCloud Contributors

| Role | Name |
|------|------|
| Lead Developer | Musab Hassen |
| Backend Developer | Yihune Belay, Sultan Adinan |
| Frontend Developer | Ezedin, Nadhi, Gifti |
| Cloud Architecture | CampusCloud Team |
| Design & Content | MGSA Team |

## 📜 License

Released under the MIT License.
© 2025 CampusCloud - Cloud-Based Student Resource Portal

## 🌟 Support CampusCloud

If you find CampusCloud helpful, give it a ⭐ on GitHub and share it with your fellow students!

**Together, let's build the future of educational technology.**

---

*CampusCloud - Where Education Meets the Cloud* ☁️📚