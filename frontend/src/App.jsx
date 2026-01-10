import React, { useEffect, useState } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  useLocation,
} from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Home from "./pages/Home";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Resources from "./pages/Resources";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import Profile from "./pages/Profile";
import Dashboard from "./pages/Dashboard";
import UploadResource from "./pages/UploadResource";
import SystemInfo from "./pages/SystemInfo";
import AdminDashboard from "./pages/AdminDashboard";
import AdminMessages from "./pages/AdminMessages";
import AccessDenied from "./pages/AccessDenied";
import ProtectedRoute from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import ScrollToTop from "./components/ScrollToTop";

const AnimatedMain = () => {
  const location = useLocation();
  const [show, setShow] = useState(false);
  
  useEffect(() => {
    setShow(false);
    const id = setTimeout(() => setShow(true), 10);
    return () => clearTimeout(id);
  }, [location.pathname]);
  
  return (
    <main
      role="main"
      aria-live="polite"
      className="flex-grow w-full max-w-full pt-20"
    >
      <div
        key={location.pathname}
        className={`transform transition-all duration-300 ease-out ${
          show ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
        }`}
      >
        <ScrollToTop />
        <Routes location={location}>
          {/* Public Routes */}
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/system-info" element={<SystemInfo />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />

          {/* Protected Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/contact"
            element={
              <ProtectedRoute>
                <Contact />
              </ProtectedRoute>
            }
          />
          <Route
            path="/resources"
            element={
              <ProtectedRoute>
                <Resources />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
          
          {/* Admin Routes */}
          <Route
            path="/upload"
            element={
              <ProtectedRoute role="admin">
                <UploadResource />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute role="admin">
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/messages"
            element={
              <ProtectedRoute role="admin">
                <AdminMessages />
              </ProtectedRoute>
            }
          />
          
          {/* Access Denied Routes */}
          <Route path="/unauthorized" element={<AccessDenied type="unauthorized" />} />
          <Route path="/access-denied" element={<AccessDenied type="admin" />} />
          
          {/* Fallback Route for 404 */}
          <Route path="*" element={<AccessDenied type="notfound" />} />
        </Routes>
      </div>
    </main>
  );
};

function App() {
  return (
    <Router>
      <AuthProvider>
        <div className="flex flex-col min-h-screen w-full max-w-full bg-mgsa-bgWhite text-mgsa-darkText font-sans">
          <Navbar />
          <AnimatedMain />
          <Footer />
        </div>
      </AuthProvider>
    </Router>
  );
}

export default App;
