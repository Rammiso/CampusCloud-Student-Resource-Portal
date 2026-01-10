import { motion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import { 
  Shield, 
  Home, 
  ArrowLeft, 
  AlertTriangle, 
  Lock,
  FileX,
  Cloud
} from "lucide-react";

const AccessDenied = ({ type = "notfound" }) => {
  const navigate = useNavigate();

  const getContent = () => {
    switch (type) {
      case "notfound":
        return {
          icon: FileX,
          title: "Page Not Found",
          message: "The page you're looking for doesn't exist in our cloud portal.",
          description: "The URL may be incorrect or the page may have been moved.",
          color: "orange",
          code: "404"
        };
      case "admin":
        return {
          icon: Shield,
          title: "Admin Access Required",
          message: "You do not have administrator privileges to access this resource.",
          description: "This section is restricted to system administrators only.",
          color: "red",
          code: "403"
        };
      case "unauthorized":
        return {
          icon: Lock,
          title: "Access Denied",
          message: "You do not have permission to access this resource.",
          description: "Please contact your administrator if you believe this is an error.",
          color: "red",
          code: "403"
        };
      default:
        return {
          icon: Lock,
          title: "Access Denied",
          message: "You do not have permission to access this resource.",
          description: "Please contact your administrator if you believe this is an error.",
          color: "red",
          code: "403"
        };
    }
  };

  const content = getContent();
  const IconComponent = content.icon;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="max-w-md w-full text-center"
      >
        {/* Cloud Portal Branding */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-8"
        >
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 rounded-2xl mb-4 shadow-lg">
            <Cloud className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-lg font-semibold text-slate-700">Cloud Student Portal</h2>
        </motion.div>

        {/* Error Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl shadow-xl border border-slate-200 p-8"
        >
          {/* Error Code */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.4, type: "spring", stiffness: 200 }}
            className="text-6xl font-bold text-slate-300 mb-4"
          >
            {content.code}
          </motion.div>

          {/* Error Icon */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.4, type: "spring", stiffness: 200 }}
            className={`inline-flex items-center justify-center w-20 h-20 bg-${content.color}-100 rounded-full mb-6`}
          >
            <IconComponent className={`w-10 h-10 text-${content.color}-600`} />
          </motion.div>

          {/* Error Content */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="space-y-4"
          >
            <h1 className="text-2xl font-bold text-slate-800">
              {content.title}
            </h1>
            
            <p className="text-slate-600 font-medium">
              {content.message}
            </p>
            
            <p className="text-sm text-slate-500">
              {content.description}
            </p>
          </motion.div>

          {/* Action Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="mt-8 space-y-3"
          >
            <Link
              to="/"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              <Home className="w-5 h-5" />
              Return to Dashboard
            </Link>
            
            <button
              onClick={() => navigate(-1)}
              className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium py-3 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-5 h-5" />
              Go Back
            </button>
          </motion.div>
        </motion.div>

        {/* Help Text */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="mt-6 text-center"
        >
          <p className="text-sm text-slate-500">
            Need help? Contact your system administrator or 
            <Link to="/contact" className="text-blue-600 hover:text-blue-700 ml-1">
              submit a support request
            </Link>
          </p>
        </motion.div>

        {/* Security Notice */}
        {type !== "notfound" && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.0 }}
            className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg"
          >
            <div className="flex items-center gap-2 text-yellow-800">
              <AlertTriangle className="w-4 h-4" />
              <p className="text-sm font-medium">Security Notice</p>
            </div>
            <p className="text-xs text-yellow-700 mt-1">
              Access attempts are logged for security purposes. Unauthorized access is prohibited.
            </p>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
};

export default AccessDenied;
