import { useMemo, useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../context/auth-context";
import { 
  Cloud, 
  Download, 
  FileText, 
  Filter, 
  Search, 
  Upload,
  Database,
  Shield,
  Clock,
  User,
  Tag
} from "lucide-react";

const DEPARTMENTS = [
  "Computer Science",
  "Information Systems", 
  "Software Engineering",
  "Information Technology",
  "Business Administration",
  "Economics",
  "Accounting",
  "Management",
  "Engineering",
  "Mathematics",
  "Physics",
  "Chemistry",
  "Biology",
  "English Literature",
  "Psychology",
  "Sociology",
  "All Departments"
];

const FILE_TYPES = ["All Types", "PDF", "DOCX", "PPTX", "Images", "Archives"];

const Resources = () => {
  const { user, isAdmin } = useAuth();
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState("All Departments");
  const [selectedFileType, setSelectedFileType] = useState("All Types");
  const [downloading, setDownloading] = useState(null);

  // Mock data for demonstration
  useEffect(() => {
    const mockResources = [
      {
        id: 1,
        title: "Cloud Computing Fundamentals",
        description: "Introduction to cloud computing concepts and AWS services",
        department: "Computer Science",
        fileType: "PDF",
        fileName: "cloud-computing-fundamentals.pdf",
        fileSize: "2.4 MB",
        uploadedBy: "Dr. Smith",
        uploadDate: "2024-01-15",
        downloads: 156,
        tags: ["cloud", "aws", "fundamentals"]
      },
      {
        id: 2,
        title: "Database Systems in the Cloud",
        description: "Scalable database solutions using cloud technologies",
        department: "Information Systems",
        fileType: "PPTX",
        fileName: "cloud-databases.pptx",
        fileSize: "5.2 MB",
        uploadedBy: "Prof. Johnson",
        uploadDate: "2024-01-12",
        downloads: 89,
        tags: ["database", "cloud", "scalability"]
      },
      {
        id: 3,
        title: "Software Engineering Project Template",
        description: "Cloud-based project structure and deployment guide",
        department: "Software Engineering",
        fileType: "Archives",
        fileName: "project-template.zip",
        fileSize: "15.8 MB",
        uploadedBy: "Dr. Wilson",
        uploadDate: "2024-01-10",
        downloads: 234,
        tags: ["project", "template", "deployment"]
      },
      {
        id: 4,
        title: "Data Structures and Algorithms",
        description: "Comprehensive guide to data structures with cloud examples",
        department: "Computer Science",
        fileType: "PDF",
        fileName: "data-structures.pdf",
        fileSize: "3.1 MB",
        uploadedBy: "Prof. Davis",
        uploadDate: "2024-01-08",
        downloads: 178,
        tags: ["algorithms", "data-structures", "programming"]
      }
    ];

    setTimeout(() => {
      setResources(mockResources);
      setLoading(false);
    }, 1000);
  }, []);

  const filteredResources = useMemo(() => {
    return resources.filter(resource => {
      const matchesSearch = resource.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           resource.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           resource.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));
      
      const matchesDepartment = selectedDepartment === "All Departments" || 
                               resource.department === selectedDepartment;
      
      const matchesFileType = selectedFileType === "All Types" || 
                             resource.fileType === selectedFileType;
      
      return matchesSearch && matchesDepartment && matchesFileType;
    });
  }, [resources, searchTerm, selectedDepartment, selectedFileType]);

  const handleDownload = async (resourceId, fileName) => {
    setDownloading(resourceId);
    
    // Simulate download process
    setTimeout(() => {
      // Update download count
      setResources(prev => prev.map(resource => 
        resource.id === resourceId 
          ? { ...resource, downloads: resource.downloads + 1 }
          : resource
      ));
      setDownloading(null);
      
      // In a real app, you would trigger the actual download here
      console.log(`Downloading ${fileName}`);
    }, 2000);
  };

  const getFileIcon = (fileType) => {
    switch (fileType) {
      case "PDF":
        return <FileText className="w-5 h-5 text-red-500" />;
      case "DOCX":
        return <FileText className="w-5 h-5 text-blue-500" />;
      case "PPTX":
        return <FileText className="w-5 h-5 text-orange-500" />;
      case "Images":
        return <FileText className="w-5 h-5 text-green-500" />;
      case "Archives":
        return <FileText className="w-5 h-5 text-purple-500" />;
      default:
        return <FileText className="w-5 h-5 text-gray-500" />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-blue-600 rounded-lg">
              <Database className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-slate-800">Cloud Resource Library</h1>
          </div>
          <p className="text-slate-600">
            Access academic resources stored securely in cloud storage with on-demand availability.
          </p>
        </motion.div>

        {/* Search and Filters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6 mb-8"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search resources..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              />
            </div>

            {/* Department Filter */}
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <select
                value={selectedDepartment}
                onChange={(e) => setSelectedDepartment(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors appearance-none"
              >
                {DEPARTMENTS.map(dept => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
            </div>

            {/* File Type Filter */}
            <div className="relative">
              <FileText className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <select
                value={selectedFileType}
                onChange={(e) => setSelectedFileType(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors appearance-none"
              >
                {FILE_TYPES.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
          </div>
        </motion.div>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8"
        >
          <div className="bg-white rounded-xl shadow-lg border border-slate-200 p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Database className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-slate-600">Total Resources</p>
                <p className="text-xl font-bold text-slate-800">{resources.length}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg border border-slate-200 p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <Download className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-slate-600">Total Downloads</p>
                <p className="text-xl font-bold text-slate-800">
                  {resources.reduce((sum, r) => sum + r.downloads, 0)}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg border border-slate-200 p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Shield className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-slate-600">Secure Storage</p>
                <p className="text-xl font-bold text-slate-800">Cloud</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg border border-slate-200 p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-orange-100 rounded-lg">
                <Clock className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <p className="text-sm text-slate-600">24/7 Access</p>
                <p className="text-xl font-bold text-slate-800">Available</p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Resources Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className="text-slate-600">Loading cloud resources...</p>
            </div>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            <AnimatePresence>
              {filteredResources.map((resource, index) => (
                <motion.div
                  key={resource.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ delay: index * 0.1 }}
                  className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6 hover:shadow-xl transition-shadow"
                >
                  {/* Header */}
                  <div className="flex items-start gap-3 mb-4">
                    <div className="p-2 bg-slate-100 rounded-lg">
                      {getFileIcon(resource.fileType)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-slate-800 truncate" title={resource.title}>
                        {resource.title}
                      </h3>
                      <p className="text-sm text-slate-600 mt-1 line-clamp-2">
                        {resource.description}
                      </p>
                    </div>
                  </div>

                  {/* Metadata */}
                  <div className="space-y-3 mb-4">
                    <div className="flex items-center gap-2 text-sm text-slate-600">
                      <User className="w-4 h-4" />
                      <span>Uploaded by {resource.uploadedBy}</span>
                    </div>
                    
                    <div className="flex items-center gap-2 text-sm text-slate-600">
                      <Clock className="w-4 h-4" />
                      <span>{new Date(resource.uploadDate).toLocaleDateString()}</span>
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-600">{resource.fileSize}</span>
                      <span className="text-green-600 font-medium">
                        {resource.downloads} downloads
                      </span>
                    </div>
                  </div>

                  {/* Tags */}
                  <div className="flex flex-wrap gap-2 mb-4">
                    {resource.tags.map((tag, tagIndex) => (
                      <span
                        key={tagIndex}
                        className="inline-flex items-center gap-1 px-2 py-1 bg-blue-50 text-blue-700 text-xs rounded-full"
                      >
                        <Tag className="w-3 h-3" />
                        {tag}
                      </span>
                    ))}
                  </div>

                  {/* Download Button */}
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleDownload(resource.id, resource.fileName)}
                    disabled={downloading === resource.id}
                    className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-medium py-3 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
                  >
                    {downloading === resource.id ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        Downloading...
                      </>
                    ) : (
                      <>
                        <Download className="w-4 h-4" />
                        Download from Cloud
                      </>
                    )}
                  </motion.button>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}

        {/* Empty State */}
        {!loading && filteredResources.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-12"
          >
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Database className="w-8 h-8 text-slate-400" />
            </div>
            <h3 className="text-xl font-semibold text-slate-800 mb-2">No Resources Found</h3>
            <p className="text-slate-600">
              Try adjusting your search criteria or filters to find resources.
            </p>
          </motion.div>
        )}

        {/* Cloud Features Info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="mt-12 bg-gradient-to-r from-blue-600 to-indigo-700 rounded-2xl shadow-xl text-white p-8"
        >
          <div className="text-center mb-6">
            <Cloud className="w-12 h-12 mx-auto mb-4" />
            <h2 className="text-2xl font-bold mb-2">Cloud Storage Benefits</h2>
            <p className="text-blue-100">
              Our resources are stored using enterprise-grade cloud infrastructure
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <Shield className="w-8 h-8 mx-auto mb-3 text-blue-200" />
              <h3 className="font-semibold mb-2">Secure & Encrypted</h3>
              <p className="text-sm text-blue-100">
                All files are encrypted and stored securely in the cloud
              </p>
            </div>

            <div className="text-center">
              <Database className="w-8 h-8 mx-auto mb-3 text-blue-200" />
              <h3 className="font-semibold mb-2">Scalable Storage</h3>
              <p className="text-sm text-blue-100">
                Unlimited storage capacity that grows with your needs
              </p>
            </div>

            <div className="text-center">
              <Clock className="w-8 h-8 mx-auto mb-3 text-blue-200" />
              <h3 className="font-semibold mb-2">Always Available</h3>
              <p className="text-sm text-blue-100">
                24/7 access from anywhere with 99.9% uptime guarantee
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Resources;
