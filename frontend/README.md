# 🌩️ CampusCloud Frontend

The modern React frontend for CampusCloud - a cloud-based student resource portal with a beautiful, responsive interface.

## 🎨 Features

### 🎯 Modern UI/UX
- **Responsive Design**: Works seamlessly on desktop, tablet, and mobile
- **Dark Theme**: Futuristic dark neon design with glowing accents
- **Smooth Animations**: Powered by Framer Motion
- **Interactive Elements**: Engaging user interactions and feedback

### 🔐 Authentication
- **Secure Login/Register**: JWT-based authentication
- **Role-based Access**: Student and Admin interfaces
- **Session Management**: Persistent login with localStorage
- **Auto-redirect**: Smart routing based on user role

### 📚 Resource Management
- **File Upload**: Drag-and-drop interface with progress tracking
- **Smart Search**: Filter resources by course, department, or keywords
- **Download Tracking**: Monitor resource usage
- **Real-time Updates**: Live notifications and status updates

### 👨‍💼 Admin Dashboard
- **Resource Approval**: Review and approve student uploads
- **User Management**: Manage student accounts and permissions
- **Analytics**: View usage statistics and cloud metrics
- **Bulk Operations**: Efficient management tools

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- npm or yarn

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
```bash
cp .env.example .env
# Edit .env with your backend API URL
```

### 3. Start Development Server
```bash
npm run dev
```

Visit `http://localhost:5173` to access CampusCloud.

## 🏗️ Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── ui/             # Basic UI elements
│   ├── forms/          # Form components
│   └── layout/         # Layout components
├── pages/              # Page components
│   ├── auth/           # Authentication pages
│   ├── student/        # Student dashboard
│   └── admin/          # Admin dashboard
├── context/            # React Context providers
│   └── AuthContext.jsx # Authentication state
├── api/                # API service functions
│   ├── authService.js  # Authentication API
│   ├── resourceService.js # Resource management API
│   └── axiosInstance.js # HTTP client setup
├── hooks/              # Custom React hooks
├── utils/              # Utility functions
└── App.jsx             # Main application component
```

## 🎨 Tech Stack

### Core
- **React 19**: Latest React with concurrent features
- **Vite**: Fast build tool and dev server
- **React Router**: Client-side routing
- **Axios**: HTTP client for API calls

### UI & Styling
- **Tailwind CSS**: Utility-first CSS framework
- **Framer Motion**: Animation library
- **Lucide React**: Beautiful icon library
- **React Hot Toast**: Elegant notifications

### State Management
- **React Context**: Global state management
- **Local Storage**: Persistent authentication

### Development
- **ESLint**: Code linting
- **Vitest**: Testing framework
- **Testing Library**: Component testing utilities

## 🧪 Testing

### Run Tests
```bash
# All tests
npm test

# Integration tests
npm run test:integration

# Coverage report
npm run test:coverage

# Interactive UI
npm run test:ui
```

### Test Structure
```
tests/
├── integration.test.js  # Frontend-backend integration
├── components/          # Component unit tests
└── utils/              # Utility function tests
```

## 🔧 API Integration

### Authentication Flow
```javascript
// Login
const result = await loginUser(email, password);
if (result.success) {
  localStorage.setItem('token', result.token);
  localStorage.setItem('user', JSON.stringify(result.user));
}

// Auto-attach token to requests
axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
```

### Resource Upload
```javascript
// Get upload URL
const uploadUrl = await getUploadUrl(fileName, fileType);

// Upload directly to S3
await uploadToS3(uploadUrl, file);

// Save metadata
await saveResourceMetadata(resourceData);
```

## 🎨 Theming

### Color Palette
```css
/* Primary Colors */
--primary: #3b82f6;      /* Blue */
--secondary: #8b5cf6;    /* Purple */
--accent: #06b6d4;       /* Cyan */

/* Dark Theme */
--background: #0f172a;   /* Dark blue */
--surface: #1e293b;      /* Slate */
--text: #f8fafc;         /* Light */
```

### Typography
- **Headings**: Inter font family
- **Body**: System font stack
- **Code**: JetBrains Mono

## 📱 Responsive Design

### Breakpoints
- **Mobile**: < 640px
- **Tablet**: 640px - 1024px
- **Desktop**: > 1024px

### Mobile-First Approach
All components are designed mobile-first with progressive enhancement for larger screens.

## 🚀 Build & Deployment

### Build for Production
```bash
npm run build
```

### Preview Production Build
```bash
npm run preview
```

### Deploy to Vercel
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

## 🔍 Performance

### Optimization Features
- **Code Splitting**: Automatic route-based splitting
- **Lazy Loading**: Components loaded on demand
- **Image Optimization**: Responsive images with lazy loading
- **Bundle Analysis**: Webpack bundle analyzer integration

### Performance Metrics
- **First Contentful Paint**: < 1.5s
- **Largest Contentful Paint**: < 2.5s
- **Cumulative Layout Shift**: < 0.1
- **First Input Delay**: < 100ms

## 🤝 Contributing

### Development Workflow
1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Make your changes
4. Run tests: `npm test`
5. Run linting: `npm run lint`
6. Commit changes: `git commit -m 'Add amazing feature'`
7. Push to branch: `git push origin feature/amazing-feature`
8. Submit a pull request

### Code Style
- Use TypeScript for type safety
- Follow ESLint configuration
- Use Prettier for code formatting
- Write tests for new features

## 📜 License

MIT License - see LICENSE file for details.

---

*CampusCloud Frontend - Beautiful, fast, and accessible* ⚡✨