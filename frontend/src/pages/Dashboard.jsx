import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useAuth } from "../context/auth-context";
import { 
  Cloud, 
  FileText, 
  Users, 
  Download, 
  Upload, 
  Clock, 
  Shield, 
  Database,
  TrendingUp,
  BookOpen,
  Server
} from "lucide-react";

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalResources: 0,
    recentUploads: 0,
    totalUsers: 0,
    storageUsed: 0
  });

  useEffect(() => {
    // Simulate loading stats
    const loadStats = () => {
      setStats({
        totalResources: 156,
        recentUploads: 12,
        totalUsers: 1247,
        storageUsed: 2.4
      });
    };

    const timer = setTimeout(loadStats, 500);
    return () => clearTimeout(timer);
  }, []);

  const isAdmin = user?.role === "admin";

  const recentFiles = [
    { name: "Cloud Computing Lecture 5.pdf", uploadedBy: "Dr. Smith", date: "2 hours ago", size: "2.4 MB" },
    { name: "Database Systems Assignment.docx", uploadedBy: "Prof. Johnson", date: "5 hours ago", size: "1.2 MB" },
    { name: "Software Engineering Project.zip", uploadedBy: "Dr. Wilson", date: "1 day ago", size: "15.8 MB" },
    { name: "Data Structures Notes.pdf", uploadedBy: "Prof. Davis", date: "2 days ago", size: "3.1 MB" }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-blue-600 rounded-lg">
              <Cloud className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-slate-800">
              CampusCloud Dashboard
            </h1>
          </div>
          <p className="text-slate-600">
            Welcome back, {user?.name || user?.email}! 
            {isAdmin ? " Manage your cloud-based academic resources." : " Access your cloud-hosted learning materials."}
          </p>
        </motion.div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white rounded-xl shadow-lg border border-slate-200 p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Total Resources</p>
                <p className="text-2xl font-bold text-slate-800">{stats.totalResources}</p>
              </div>
              <div className="p-3 bg-blue-100 rounded-lg">
                <FileText className="w-6 h-6 text-blue-600" />
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-2">Stored in cloud storage</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-xl shadow-lg border border-slate-200 p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Recent Uploads</p>
                <p className="text-2xl font-bold text-slate-800">{stats.recentUploads}</p>
              </div>
              <div className="p-3 bg-green-100 rounded-lg">
                <Upload className="w-6 h-6 text-green-600" />
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-2">This week</p>
          </motion.div>

          {isAdmin && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="bg-white rounded-xl shadow-lg border border-slate-200 p-6"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-600">Active Users</p>
                  <p className="text-2xl font-bold text-slate-800">{stats.totalUsers}</p>
                </div>
                <div className="p-3 bg-purple-100 rounded-lg">
                  <Users className="w-6 h-6 text-purple-600" />
                </div>
              </div>
              <p className="text-xs text-slate-500 mt-2">Registered students</p>
            </motion.div>
          )}

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: isAdmin ? 0.4 : 0.3 }}
            className="bg-white rounded-xl shadow-lg border border-slate-200 p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Storage Used</p>
                <p className="text-2xl font-bold text-slate-800">{stats.storageUsed} GB</p>
              </div>
              <div className="p-3 bg-orange-100 rounded-lg">
                <Database className="w-6 h-6 text-orange-600" />
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-2">Cloud storage capacity</p>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Files */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="lg:col-span-2 bg-white rounded-xl shadow-lg border border-slate-200 p-6"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-slate-800">Recent Files</h2>
              <Clock className="w-5 h-5 text-slate-400" />
            </div>
            
            <div className="space-y-4">
              {recentFiles.map((file, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.6 + index * 0.1 }}
                  className="flex items-center justify-between p-4 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <FileText className="w-4 h-4 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-medium text-slate-800">{file.name}</p>
                      <p className="text-sm text-slate-500">
                        Uploaded by {file.uploadedBy} • {file.date}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-slate-600">{file.size}</p>
                    <button className="text-blue-600 hover:text-blue-700 text-sm">
                      <Download className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Cloud Features */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="bg-white rounded-xl shadow-lg border border-slate-200 p-6"
          >
            <h2 className="text-xl font-semibold text-slate-800 mb-6">Cloud Features</h2>
            
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg">
                <Shield className="w-5 h-5 text-blue-600" />
                <div>
                  <p className="font-medium text-slate-800">Secure Storage</p>
                  <p className="text-xs text-slate-600">End-to-end encryption</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
                <Server className="w-5 h-5 text-green-600" />
                <div>
                  <p className="font-medium text-slate-800">Scalable Access</p>
                  <p className="text-xs text-slate-600">24/7 availability</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 bg-purple-50 rounded-lg">
                <TrendingUp className="w-5 h-5 text-purple-600" />
                <div>
                  <p className="font-medium text-slate-800">Real-time Sync</p>
                  <p className="text-xs text-slate-600">Instant updates</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 bg-orange-50 rounded-lg">
                <BookOpen className="w-5 h-5 text-orange-600" />
                <div>
                  <p className="font-medium text-slate-800">Academic Focus</p>
                  <p className="text-xs text-slate-600">Education-optimized</p>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="mt-6 pt-6 border-t border-slate-200">
              <h3 className="font-medium text-slate-800 mb-3">Quick Actions</h3>
              <div className="space-y-2">
                <button className="w-full text-left p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                  Browse Resources
                </button>
                {isAdmin && (
                  <button className="w-full text-left p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors">
                    Upload New File
                  </button>
                )}
                <button className="w-full text-left p-2 text-purple-600 hover:bg-purple-50 rounded-lg transition-colors">
                  View Profile
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;