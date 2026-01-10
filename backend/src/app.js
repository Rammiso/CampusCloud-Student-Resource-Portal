/**
 * MGSA Cloud Backend Application
 * 
 * This is the main application file for the cloud-native Student Resource Portal
 * Implements cloud computing patterns:
 * - AWS DynamoDB for NoSQL data storage
 * - AWS S3 for object storage with pre-signed URLs
 * - LocalStack for local development
 * - Docker containerization
 * - Comprehensive logging and monitoring
 * - Security best practices
 */

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { checkAWSHealth } from './config/aws.js';
import { initializeTables } from './config/dynamodb.js';
import { initializeBucket } from './config/s3.js';
import { 
  requestLogger, 
  errorLogger, 
  performanceMonitor, 
  securityLogger,
  correlationId,
  logger 
} from './middleware/logging.js';
import { 
  securityHeaders, 
  rateLimit 
} from './middleware/auth.js';
import { 
  xssProtection, 
  sqlInjectionProtection 
} from './middleware/validation.js';

// Import routes
import authRoutes from './routes/authRoutes.js';
import resourceRoutes from './routes/resourceRoutes.js';
import userRoutes from './routes/userRoutes.js';

// Load environment variables
dotenv.config();

// Create Express application
const app = express();

// Trust proxy for accurate IP addresses in cloud environments
app.set('trust proxy', 1);

// Global middleware stack
app.use(correlationId);
app.use(securityHeaders);
app.use(requestLogger);
app.use(securityLogger);
app.use(performanceMonitor(2000)); // Log requests slower than 2 seconds

// CORS configuration for cloud deployment
const corsOptions = {
  origin: (origin, callback) => {
    const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || [
      'http://localhost:3000',
      'http://localhost:5173'
    ];
    
    // Allow requests with no origin (mobile apps, Postman, etc.)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: [
    'Origin',
    'X-Requested-With',
    'Content-Type',
    'Accept',
    'Authorization',
    'X-Correlation-ID'
  ],
  exposedHeaders: ['X-Correlation-ID', 'X-RateLimit-Limit', 'X-RateLimit-Remaining']
};

app.use(cors(corsOptions));

// Body parsing middleware
app.use(express.json({ 
  limit: '10mb',
  verify: (req, res, buf) => {
    // Store raw body for webhook verification if needed
    req.rawBody = buf;
  }
}));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Security middleware
app.use(xssProtection);
app.use(sqlInjectionProtection);

// Global rate limiting
app.use(rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 1000, // Limit each IP to 1000 requests per windowMs
  message: 'Too many requests from this IP, please try again later'
}));

// Health check endpoint (before authentication)
app.get('/health', async (req, res) => {
  try {
    const awsHealth = await checkAWSHealth();
    
    const healthStatus = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      version: process.env.npm_package_version || '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      services: {
        aws: awsHealth,
        database: awsHealth.status === 'healthy' ? 'connected' : 'disconnected',
        storage: awsHealth.status === 'healthy' ? 'connected' : 'disconnected'
      },
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      pid: process.pid
    };

    // Set appropriate status code
    const statusCode = awsHealth.status === 'healthy' ? 200 : 503;
    
    res.status(statusCode).json(healthStatus);
  } catch (error) {
    logger.error('Health check failed', error);
    
    res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: error.message
    });
  }
});

// API status endpoint
app.get('/status', (req, res) => {
  res.json({
    service: 'MGSA Cloud Backend',
    status: 'operational',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || '1.0.0',
    environment: process.env.NODE_ENV || 'development'
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/resources', resourceRoutes);
app.use('/api/users', userRoutes);

// API documentation endpoint
app.get('/api', (req, res) => {
  res.json({
    name: 'MGSA Cloud Backend API',
    version: '1.0.0',
    description: 'Cloud-native Student Resource Portal API with AWS DynamoDB and S3',
    endpoints: {
      authentication: '/api/auth',
      resources: '/api/resources',
      users: '/api/users',
      health: '/health',
      status: '/status'
    },
    documentation: {
      swagger: '/api/docs', // Future implementation
      postman: '/api/postman' // Future implementation
    },
    support: {
      email: 'support@mgsa.edu',
      github: 'https://github.com/mgsa/cloud-backend'
    }
  });
});

// 404 handler for undefined routes
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'API endpoint not found',
    code: 'ENDPOINT_NOT_FOUND',
    path: req.originalUrl,
    method: req.method,
    availableEndpoints: [
      'GET /health',
      'GET /status',
      'GET /api',
      'POST /api/auth/register',
      'POST /api/auth/login',
      'GET /api/resources',
      'POST /api/resources'
    ]
  });
});

// Global error handler
app.use(errorLogger);
app.use((error, req, res, next) => {
  // Handle CORS errors
  if (error.message === 'Not allowed by CORS') {
    return res.status(403).json({
      success: false,
      message: 'CORS policy violation',
      code: 'CORS_ERROR',
      origin: req.headers.origin
    });
  }

  // Handle JSON parsing errors
  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON in request body',
      code: 'INVALID_JSON'
    });
  }

  // Handle payload too large errors
  if (error.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      message: 'Request payload too large',
      code: 'PAYLOAD_TOO_LARGE'
    });
  }

  // Default error response
  const statusCode = error.statusCode || error.status || 500;
  const message = process.env.NODE_ENV === 'production' 
    ? 'Internal server error' 
    : error.message;

  res.status(statusCode).json({
    success: false,
    message,
    code: 'INTERNAL_ERROR',
    ...(process.env.NODE_ENV === 'development' && {
      stack: error.stack,
      details: error
    })
  });
});

// Initialize cloud services and start server
const startServer = async () => {
  try {
    logger.info('🚀 Starting MGSA Cloud Backend...');
    
    // Check AWS services connectivity
    logger.info('🔍 Checking AWS services...');
    const awsHealth = await checkAWSHealth();
    
    if (awsHealth.status !== 'healthy') {
      logger.error('❌ AWS services are not accessible', null, awsHealth);
      if (process.env.NODE_ENV === 'production') {
        process.exit(1);
      }
    } else {
      logger.info('✅ AWS services are accessible');
    }

    // Initialize DynamoDB tables
    logger.info('📊 Initializing DynamoDB tables...');
    await initializeTables();
    logger.info('✅ DynamoDB tables initialized');

    // Initialize S3 bucket
    logger.info('🪣 Initializing S3 bucket...');
    await initializeBucket();
    logger.info('✅ S3 bucket initialized');

    // Start HTTP server
    const PORT = process.env.PORT || 5000;
    const server = app.listen(PORT, '0.0.0.0', () => {
      logger.info(`🌟 MGSA Cloud Backend is running on port ${PORT}`, {
        port: PORT,
        environment: process.env.NODE_ENV || 'development',
        nodeVersion: process.version,
        platform: process.platform,
        architecture: process.arch
      });
    });

    // Graceful shutdown handling
    const gracefulShutdown = (signal) => {
      logger.info(`📴 Received ${signal}. Starting graceful shutdown...`);
      
      server.close((err) => {
        if (err) {
          logger.error('❌ Error during server shutdown', err);
          process.exit(1);
        }
        
        logger.info('✅ Server closed successfully');
        process.exit(0);
      });

      // Force shutdown after 30 seconds
      setTimeout(() => {
        logger.error('⏰ Forced shutdown due to timeout');
        process.exit(1);
      }, 30000);
    };

    // Handle shutdown signals
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

    // Handle uncaught exceptions
    process.on('uncaughtException', (error) => {
      logger.error('💥 Uncaught Exception', error);
      process.exit(1);
    });

    // Handle unhandled promise rejections
    process.on('unhandledRejection', (reason, promise) => {
      logger.error('🚫 Unhandled Rejection', new Error(reason), {
        promise: promise.toString()
      });
      process.exit(1);
    });

  } catch (error) {
    logger.error('❌ Failed to start server', error);
    process.exit(1);
  }
};

// Start the server
startServer();

export default app;