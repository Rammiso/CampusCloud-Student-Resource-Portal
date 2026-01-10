import { motion } from "framer-motion";
import { 
  Cloud, 
  Server, 
  Shield, 
  Database, 
  Zap, 
  Globe, 
  Users, 
  BookOpen,
  CheckCircle,
  ArrowRight,
  Layers,
  Lock,
  Smartphone
} from "lucide-react";

const SystemInfo = () => {
  const cloudFeatures = [
    {
      icon: Shield,
      title: "Secure Authentication",
      description: "JWT-based authentication with encrypted data transmission",
      color: "blue"
    },
    {
      icon: Database,
      title: "Scalable Storage",
      description: "Cloud object storage with automatic backup and versioning",
      color: "green"
    },
    {
      icon: Zap,
      title: "High Performance",
      description: "CDN-powered content delivery for fast global access",
      color: "yellow"
    },
    {
      icon: Globe,
      title: "24/7 Availability",
      description: "99.9% uptime with global server infrastructure",
      color: "purple"
    }
  ];

  const techStack = [
    {
      category: "Frontend",
      technologies: ["React 19", "Vite", "Tailwind CSS", "Framer Motion"],
      icon: Smartphone,
      color: "blue"
    },
    {
      category: "Backend",
      technologies: ["Node.js", "Express.js", "JWT Authentication", "RESTful APIs"],
      icon: Server,
      color: "green"
    },
    {
      category: "Database",
      technologies: ["MongoDB", "Mongoose ODM", "Data Encryption", "Backup Systems"],
      icon: Database,
      color: "purple"
    },
    {
      category: "Cloud Infrastructure",
      technologies: ["AWS S3", "CloudFront CDN", "Auto-scaling", "Load Balancing"],
      icon: Cloud,
      color: "orange"
    }
  ];

  const benefits = [
    "Centralized access to academic resources",
    "Secure file sharing between faculty and students",
    "Real-time synchronization across devices",
    "Automated backup and disaster recovery",
    "Role-based access control",
    "Mobile-responsive design",
    "Scalable architecture for growing user base",
    "Cost-effective cloud storage solutions"
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      {/* Hero Section */}
      <div className="relative overflow-hidden bg-gradient-to-r from-blue-600 to-indigo-700 text-white">
        <div className="absolute inset-0 bg-black/10" />
        <div className="relative max-w-7xl mx-auto px-6 py-16">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center"
          >
            <div className="inline-flex items-center justify-center w-20 h-20 bg-white/20 rounded-2xl mb-6">
              <Cloud className="w-10 h-10" />
            </div>
            <h1 className="text-4xl md:text-5xl font-bold mb-4">
              Cloud-Based Student Resource Portal
            </h1>
            <p className="text-xl text-blue-100 max-w-3xl mx-auto">
              A modern, scalable academic platform leveraging cloud computing technologies 
              to provide secure, on-demand access to educational resources.
            </p>
          </motion.div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-12">
        {/* System Overview */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-16"
        >
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-slate-800 mb-4">System Overview</h2>
            <p className="text-lg text-slate-600 max-w-3xl mx-auto">
              This cloud computing project demonstrates modern web architecture principles, 
              scalable infrastructure design, and secure data management for educational institutions.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {cloudFeatures.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + index * 0.1 }}
                className="bg-white rounded-xl shadow-lg border border-slate-200 p-6 text-center"
              >
                <div className={`inline-flex items-center justify-center w-12 h-12 bg-${feature.color}-100 rounded-lg mb-4`}>
                  <feature.icon className={`w-6 h-6 text-${feature.color}-600`} />
                </div>
                <h3 className="font-semibold text-slate-800 mb-2">{feature.title}</h3>
                <p className="text-sm text-slate-600">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* Technology Stack */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mb-16"
        >
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-slate-800 mb-4">Technology Stack</h2>
            <p className="text-lg text-slate-600">
              Built with modern, industry-standard technologies for optimal performance and scalability.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {techStack.map((stack, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, x: index % 2 === 0 ? -20 : 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5 + index * 0.1 }}
                className="bg-white rounded-xl shadow-lg border border-slate-200 p-6"
              >
                <div className="flex items-center gap-4 mb-4">
                  <div className={`p-3 bg-${stack.color}-100 rounded-lg`}>
                    <stack.icon className={`w-6 h-6 text-${stack.color}-600`} />
                  </div>
                  <h3 className="text-xl font-semibold text-slate-800">{stack.category}</h3>
                </div>
                <div className="space-y-2">
                  {stack.technologies.map((tech, techIndex) => (
                    <div key={techIndex} className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-500" />
                      <span className="text-slate-700">{tech}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* Cloud Computing Benefits */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="mb-16"
        >
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-8">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-slate-800 mb-4">Why Cloud Computing?</h2>
              <p className="text-lg text-slate-600">
                Cloud infrastructure provides numerous advantages for educational platforms.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {benefits.map((benefit, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.7 + index * 0.05 }}
                  className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg"
                >
                  <ArrowRight className="w-5 h-5 text-blue-600 flex-shrink-0" />
                  <span className="text-slate-700">{benefit}</span>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.section>

        {/* Architecture Diagram */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="mb-16"
        >
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-slate-800 mb-4">System Architecture</h2>
            <p className="text-lg text-slate-600">
              Three-tier architecture with cloud-native components for scalability and reliability.
            </p>
          </div>

          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Frontend Layer */}
              <div className="text-center">
                <div className="w-16 h-16 bg-blue-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <Smartphone className="w-8 h-8 text-blue-600" />
                </div>
                <h3 className="text-xl font-semibold text-slate-800 mb-2">Presentation Layer</h3>
                <p className="text-slate-600 mb-4">React-based responsive UI with real-time updates</p>
                <div className="space-y-2 text-sm text-slate-500">
                  <div>• Progressive Web App</div>
                  <div>• Mobile-first design</div>
                  <div>• Offline capabilities</div>
                </div>
              </div>

              {/* Backend Layer */}
              <div className="text-center">
                <div className="w-16 h-16 bg-green-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <Server className="w-8 h-8 text-green-600" />
                </div>
                <h3 className="text-xl font-semibold text-slate-800 mb-2">Application Layer</h3>
                <p className="text-slate-600 mb-4">RESTful APIs with microservices architecture</p>
                <div className="space-y-2 text-sm text-slate-500">
                  <div>• Auto-scaling servers</div>
                  <div>• Load balancing</div>
                  <div>• API rate limiting</div>
                </div>
              </div>

              {/* Data Layer */}
              <div className="text-center">
                <div className="w-16 h-16 bg-purple-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <Database className="w-8 h-8 text-purple-600" />
                </div>
                <h3 className="text-xl font-semibold text-slate-800 mb-2">Data Layer</h3>
                <p className="text-slate-600 mb-4">Distributed database with cloud storage</p>
                <div className="space-y-2 text-sm text-slate-500">
                  <div>• Encrypted at rest</div>
                  <div>• Automated backups</div>
                  <div>• Global replication</div>
                </div>
              </div>
            </div>
          </div>
        </motion.section>

        {/* Security & Compliance */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.0 }}
          className="mb-16"
        >
          <div className="bg-gradient-to-r from-slate-800 to-slate-900 rounded-2xl shadow-xl text-white p-8">
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-white/20 rounded-xl mb-4">
                <Lock className="w-8 h-8" />
              </div>
              <h2 className="text-3xl font-bold mb-4">Security & Compliance</h2>
              <p className="text-slate-300">
                Enterprise-grade security measures to protect sensitive academic data.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center p-4 bg-white/10 rounded-lg">
                <h3 className="font-semibold mb-2">Data Encryption</h3>
                <p className="text-sm text-slate-300">AES-256 encryption for data at rest and in transit</p>
              </div>
              <div className="text-center p-4 bg-white/10 rounded-lg">
                <h3 className="font-semibold mb-2">Access Control</h3>
                <p className="text-sm text-slate-300">Role-based permissions with JWT authentication</p>
              </div>
              <div className="text-center p-4 bg-white/10 rounded-lg">
                <h3 className="font-semibold mb-2">Compliance</h3>
                <p className="text-sm text-slate-300">GDPR and FERPA compliant data handling</p>
              </div>
            </div>
          </div>
        </motion.section>

        {/* Project Impact */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.2 }}
        >
          <div className="text-center">
            <h2 className="text-3xl font-bold text-slate-800 mb-4">Project Impact</h2>
            <p className="text-lg text-slate-600 mb-8 max-w-3xl mx-auto">
              This cloud computing project demonstrates practical implementation of modern web technologies, 
              scalable architecture patterns, and secure data management principles essential for 
              enterprise-level applications.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white rounded-xl shadow-lg border border-slate-200 p-6">
                <Users className="w-8 h-8 text-blue-600 mx-auto mb-4" />
                <h3 className="font-semibold text-slate-800 mb-2">Scalable User Management</h3>
                <p className="text-sm text-slate-600">Supports thousands of concurrent users with auto-scaling infrastructure</p>
              </div>
              
              <div className="bg-white rounded-xl shadow-lg border border-slate-200 p-6">
                <BookOpen className="w-8 h-8 text-green-600 mx-auto mb-4" />
                <h3 className="font-semibold text-slate-800 mb-2">Educational Value</h3>
                <p className="text-sm text-slate-600">Demonstrates real-world application of cloud computing concepts</p>
              </div>
              
              <div className="bg-white rounded-xl shadow-lg border border-slate-200 p-6">
                <Layers className="w-8 h-8 text-purple-600 mx-auto mb-4" />
                <h3 className="font-semibold text-slate-800 mb-2">Modern Architecture</h3>
                <p className="text-sm text-slate-600">Implements industry best practices for cloud-native applications</p>
              </div>
            </div>
          </div>
        </motion.section>
      </div>
    </div>
  );
};

export default SystemInfo;