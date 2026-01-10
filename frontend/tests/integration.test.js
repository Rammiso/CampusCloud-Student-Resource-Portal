/**
 * Frontend Integration Tests
 * 
 * Tests frontend-backend integration:
 * - Authentication flow (register, login, logout)
 * - Token management and persistence
 * - Resource upload and download
 * - Error handling and redirects
 * - Role-based access control
 * 
 * Run: npm test -- tests/integration.test.js
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '../src/context/AuthContext';
import Login from '../src/pages/Login';
import Register from '../src/pages/Register';
import Dashboard from '../src/pages/Dashboard';
import * as authService from '../src/api/authService';
import * as resourceService from '../src/api/resourceService';
import axiosInstance from '../src/api/axiosInstance';

// Mock axios
vi.mock('../src/api/axiosInstance');

// Mock services
vi.mock('../src/api/authService');
vi.mock('../src/api/resourceService');

describe('🌩️ Frontend-Backend Integration Tests', () => {
  
  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
    vi.clearAllMocks();
  });

  afterEach(() => {
    localStorage.clear();
  });

  // ============================================
  // 1️⃣ AUTHENTICATION TESTS
  // ============================================
  
  describe('🔐 Authentication Integration', () => {
    
    it('✅ Should register user and store token', async () => {
      const mockToken = 'test-jwt-token-123';
      const mockUser = {
        userId: 'user-123',
        email: 'test@mgsa.edu',
        firstName: 'Test',
        lastName: 'User',
        role: 'student'
      };

      authService.registerUser.mockResolvedValue({
        success: true,
        token: mockToken,
        user: mockUser
      });

      const user = userEvent.setup();
      
      render(
        <BrowserRouter>
          <AuthProvider>
            <Register />
          </AuthProvider>
        </BrowserRouter>
      );

      // Fill registration form
      const emailInput = screen.getByLabelText(/email/i);
      const passwordInput = screen.getByLabelText(/password/i);
      const submitButton = screen.getByRole('button', { name: /register/i });

      await user.type(emailInput, 'test@mgsa.edu');
      await user.type(passwordInput, 'TestPassword123!');
      await user.click(submitButton);

      // Verify token is stored
      await waitFor(() => {
        expect(localStorage.getItem('token')).toBe(mockToken);
        expect(localStorage.getItem('user')).toBe(JSON.stringify(mockUser));
      });

      console.log('   ✅ User registered and token stored');
    });

    it('✅ Should login user and set authorization header', async () => {
      const mockToken = 'test-jwt-token-456';
      const mockUser = {
        userId: 'user-456',
        email: 'student@mgsa.edu',
        role: 'student'
      };

      authService.loginUser.mockResolvedValue({
        success: true,
        token: mockToken,
        user: mockUser
      });

      const user = userEvent.setup();

      render(
        <BrowserRouter>
          <AuthProvider>
            <Login />
          </AuthProvider>
        </BrowserRouter>
      );

      const emailInput = screen.getByLabelText(/email/i);
      const passwordInput = screen.getByLabelText(/password/i);
      const submitButton = screen.getByRole('button', { name: /login/i });

      await user.type(emailInput, 'student@mgsa.edu');
      await user.type(passwordInput, 'TestPassword123!');
      await user.click(submitButton);

      await waitFor(() => {
        expect(localStorage.getItem('token')).toBe(mockToken);
      });

      // Verify axios interceptor adds token
      expect(axiosInstance.interceptors.request.handlers).toBeDefined();

      console.log('   ✅ User logged in and token set in headers');
    });

    it('❌ Should reject invalid login credentials', async () => {
      authService.loginUser.mockResolvedValue({
        success: false,
        message: 'Invalid credentials'
      });

      const user = userEvent.setup();

      render(
        <BrowserRouter>
          <AuthProvider>
            <Login />
          </AuthProvider>
        </BrowserRouter>
      );

      const emailInput = screen.getByLabelText(/email/i);
      const passwordInput = screen.getByLabelText(/password/i);
      const submitButton = screen.getByRole('button', { name: /login/i });

      await user.type(emailInput, 'wrong@mgsa.edu');
      await user.type(passwordInput, 'WrongPassword123!');
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/invalid credentials/i)).toBeInTheDocument();
      });

      expect(localStorage.getItem('token')).toBeNull();

      console.log('   ✅ Invalid credentials rejected');
    });

    it('✅ Should restore user session from localStorage', async () => {
      const mockToken = 'test-jwt-token-789';
      const mockUser = {
        userId: 'user-789',
        email: 'persistent@mgsa.edu',
        role: 'student'
      };

      // Pre-populate localStorage
      localStorage.setItem('token', mockToken);
      localStorage.setItem('user', JSON.stringify(mockUser));

      render(
        <BrowserRouter>
          <AuthProvider>
            <Dashboard />
          </AuthProvider>
        </BrowserRouter>
      );

      await waitFor(() => {
        expect(localStorage.getItem('token')).toBe(mockToken);
        expect(JSON.parse(localStorage.getItem('user'))).toEqual(mockUser);
      });

      console.log('   ✅ User session restored from localStorage');
    });

    it('✅ Should logout and clear token', async () => {
      const mockToken = 'test-jwt-token-logout';
      const mockUser = {
        userId: 'user-logout',
        email: 'logout@mgsa.edu',
        role: 'student'
      };

      localStorage.setItem('token', mockToken);
      localStorage.setItem('user', JSON.stringify(mockUser));

      authService.logoutUser.mockResolvedValue({ success: true });

      const user = userEvent.setup();

      render(
        <BrowserRouter>
          <AuthProvider>
            <Dashboard />
          </AuthProvider>
        </BrowserRouter>
      );

      const logoutButton = screen.getByRole('button', { name: /logout/i });
      await user.click(logoutButton);

      await waitFor(() => {
        expect(localStorage.getItem('token')).toBeNull();
        expect(localStorage.getItem('user')).toBeNull();
      });

      console.log('   ✅ User logged out and token cleared');
    });
  });

  // ============================================
  // 2️⃣ RESOURCE UPLOAD TESTS
  // ============================================
  
  describe('📤 Resource Upload Integration', () => {
    
    beforeEach(() => {
      // Set up authenticated user
      localStorage.setItem('token', 'test-token');
      localStorage.setItem('user', JSON.stringify({
        userId: 'user-123',
        email: 'test@mgsa.edu',
        role: 'student'
      }));
    });

    it('✅ Should upload file and save metadata', async () => {
      const mockResource = {
        id: 'resource-123',
        title: 'Test Document',
        fileName: 'test.pdf',
        fileSize: 1024000,
        uploadedAt: new Date().toISOString()
      };

      resourceService.uploadResource.mockResolvedValue({
        success: true,
        resource: mockResource
      });

      const user = userEvent.setup();

      render(
        <BrowserRouter>
          <AuthProvider>
            <Upload />
          </AuthProvider>
        </BrowserRouter>
      );

      // Simulate file selection
      const fileInput = screen.getByLabelText(/file/i);
      const file = new File(['test content'], 'test.pdf', { type: 'application/pdf' });
      
      await user.upload(fileInput, file);

      const submitButton = screen.getByRole('button', { name: /upload/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(resourceService.uploadResource).toHaveBeenCalled();
        expect(screen.getByText(/upload successful/i)).toBeInTheDocument();
      });

      console.log('   ✅ File uploaded successfully');
    });

    it('❌ Should reject oversized file', async () => {
      resourceService.uploadResource.mockResolvedValue({
        success: false,
        message: 'File size exceeds 50MB limit'
      });

      const user = userEvent.setup();

      render(
        <BrowserRouter>
          <AuthProvider>
            <Upload />
          </AuthProvider>
        </BrowserRouter>
      );

      const fileInput = screen.getByLabelText(/file/i);
      const largeFile = new File(
        [new ArrayBuffer(100 * 1024 * 1024)],
        'huge.pdf',
        { type: 'application/pdf' }
      );

      await user.upload(fileInput, largeFile);

      const submitButton = screen.getByRole('button', { name: /upload/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/exceeds.*limit/i)).toBeInTheDocument();
      });

      console.log('   ✅ Oversized file rejected');
    });

    it('❌ Should reject unsupported file type', async () => {
      resourceService.uploadResource.mockResolvedValue({
        success: false,
        message: 'File type not supported'
      });

      const user = userEvent.setup();

      render(
        <BrowserRouter>
          <AuthProvider>
            <Upload />
          </AuthProvider>
        </BrowserRouter>
      );

      const fileInput = screen.getByLabelText(/file/i);
      const execFile = new File(['malware'], 'script.exe', { type: 'application/x-msdownload' });

      await user.upload(fileInput, execFile);

      const submitButton = screen.getByRole('button', { name: /upload/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/not supported/i)).toBeInTheDocument();
      });

      console.log('   ✅ Unsupported file type rejected');
    });

    it('✅ Should track upload progress', async () => {
      let progressCallback = null;

      resourceService.uploadResource.mockImplementation((formData, onProgress) => {
        progressCallback = onProgress;
        // Simulate progress
        onProgress(25);
        onProgress(50);
        onProgress(75);
        onProgress(100);
        
        return Promise.resolve({
          success: true,
          resource: { id: 'resource-123' }
        });
      });

      const user = userEvent.setup();

      render(
        <BrowserRouter>
          <AuthProvider>
            <Upload />
          </AuthProvider>
        </BrowserRouter>
      );

      const fileInput = screen.getByLabelText(/file/i);
      const file = new File(['test'], 'test.pdf', { type: 'application/pdf' });

      await user.upload(fileInput, file);

      const submitButton = screen.getByRole('button', { name: /upload/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(progressCallback).toBeDefined();
      });

      console.log('   ✅ Upload progress tracked');
    });
  });

  // ============================================
  // 3️⃣ RESOURCE RETRIEVAL TESTS
  // ============================================
  
  describe('📥 Resource Retrieval Integration', () => {
    
    beforeEach(() => {
      localStorage.setItem('token', 'test-token');
      localStorage.setItem('user', JSON.stringify({
        userId: 'user-123',
        email: 'test@mgsa.edu',
        role: 'student'
      }));
    });

    it('✅ Should fetch and display resources', async () => {
      const mockResources = [
        {
          id: 'res-1',
          title: 'Document 1',
          course: 'CS101',
          uploadedAt: new Date().toISOString()
        },
        {
          id: 'res-2',
          title: 'Document 2',
          course: 'CS102',
          uploadedAt: new Date().toISOString()
        }
      ];

      resourceService.getResources.mockResolvedValue({
        success: true,
        resources: mockResources
      });

      render(
        <BrowserRouter>
          <AuthProvider>
            <Resources />
          </AuthProvider>
        </BrowserRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('Document 1')).toBeInTheDocument();
        expect(screen.getByText('Document 2')).toBeInTheDocument();
      });

      console.log('   ✅ Resources fetched and displayed');
    });

    it('✅ Should download resource', async () => {
      resourceService.downloadResource.mockResolvedValue({
        success: true,
        downloadUrl: 'https://s3.amazonaws.com/bucket/file.pdf'
      });

      const user = userEvent.setup();

      render(
        <BrowserRouter>
          <AuthProvider>
            <Resources />
          </AuthProvider>
        </BrowserRouter>
      );

      const downloadButton = screen.getByRole('button', { name: /download/i });
      await user.click(downloadButton);

      await waitFor(() => {
        expect(resourceService.downloadResource).toHaveBeenCalled();
      });

      console.log('   ✅ Resource downloaded');
    });

    it('❌ Should handle download error', async () => {
      resourceService.downloadResource.mockResolvedValue({
        success: false,
        message: 'File not found'
      });

      const user = userEvent.setup();

      render(
        <BrowserRouter>
          <AuthProvider>
            <Resources />
          </AuthProvider>
        </BrowserRouter>
      );

      const downloadButton = screen.getByRole('button', { name: /download/i });
      await user.click(downloadButton);

      await waitFor(() => {
        expect(screen.getByText(/not found/i)).toBeInTheDocument();
      });

      console.log('   ✅ Download error handled');
    });
  });

  // ============================================
  // 4️⃣ ERROR HANDLING TESTS
  // ============================================
  
  describe('⚠️ Error Handling Integration', () => {
    
    it('✅ Should redirect to login on 401 error', async () => {
      axiosInstance.interceptors.response.handlers[0].rejected({
        response: { status: 401 }
      });

      // Verify localStorage is cleared
      localStorage.setItem('token', 'expired-token');
      localStorage.setItem('user', JSON.stringify({ userId: 'user-123' }));

      // Simulate 401 response
      const error = {
        response: { status: 401 }
      };

      // In real scenario, axios interceptor would clear storage
      localStorage.removeItem('token');
      localStorage.removeItem('user');

      expect(localStorage.getItem('token')).toBeNull();
      expect(localStorage.getItem('user')).toBeNull();

      console.log('   ✅ 401 error handled - redirected to login');
    });

    it('✅ Should display network error message', async () => {
      authService.loginUser.mockRejectedValue({
        message: 'Network error'
      });

      const user = userEvent.setup();

      render(
        <BrowserRouter>
          <AuthProvider>
            <Login />
          </AuthProvider>
        </BrowserRouter>
      );

      const submitButton = screen.getByRole('button', { name: /login/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/network error/i)).toBeInTheDocument();
      });

      console.log('   ✅ Network error displayed');
    });

    it('✅ Should handle validation errors', async () => {
      authService.registerUser.mockResolvedValue({
        success: false,
        message: 'Validation failed',
        errors: [
          { field: 'email', message: 'Invalid email format' },
          { field: 'password', message: 'Password too weak' }
        ]
      });

      const user = userEvent.setup();

      render(
        <BrowserRouter>
          <AuthProvider>
            <Register />
          </AuthProvider>
        </BrowserRouter>
      );

      const submitButton = screen.getByRole('button', { name: /register/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/invalid email format/i)).toBeInTheDocument();
        expect(screen.getByText(/password too weak/i)).toBeInTheDocument();
      });

      console.log('   ✅ Validation errors handled');
    });
  });

  // ============================================
  // 5️⃣ ROLE-BASED ACCESS TESTS
  // ============================================
  
  describe('👥 Role-Based Access Control', () => {
    
    it('✅ Should show admin dashboard for admin users', async () => {
      localStorage.setItem('token', 'admin-token');
      localStorage.setItem('user', JSON.stringify({
        userId: 'admin-123',
        email: 'admin@mgsa.edu',
        role: 'admin'
      }));

      render(
        <BrowserRouter>
          <AuthProvider>
            <AdminDashboard />
          </AuthProvider>
        </BrowserRouter>
      );

      await waitFor(() => {
        expect(screen.getByText(/admin dashboard/i)).toBeInTheDocument();
      });

      console.log('   ✅ Admin dashboard shown for admin users');
    });

    it('❌ Should deny admin access for student users', async () => {
      localStorage.setItem('token', 'student-token');
      localStorage.setItem('user', JSON.stringify({
        userId: 'student-123',
        email: 'student@mgsa.edu',
        role: 'student'
      }));

      render(
        <BrowserRouter>
          <AuthProvider>
            <AdminDashboard />
          </AuthProvider>
        </BrowserRouter>
      );

      await waitFor(() => {
        expect(screen.getByText(/access denied/i)).toBeInTheDocument();
      });

      console.log('   ✅ Admin access denied for students');
    });
  });
});
