import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "../context/auth-context";
import {
  Cloud,
  Shield,
  Database,
  Server,
  BookOpen,
  Users,
} from "lucide-react";

const About = () => {
  const { user } = useAuth();
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let width = (canvas.width = canvas.offsetWidth);
    let height = (canvas.height = canvas.offsetHeight);

    const particleCount = 22;
    const particles = Array.from({ length: particleCount }).map(() => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1 + Math.random() * 2,
      vx: (Math.random() - 0.5) * 0.25,
      vy: (Math.random() - 0.5) * 0.25,
      a: 0.25 + Math.random() * 0.25,
    }));

    let rafId;
    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < -5) p.x = width + 5;
        if (p.x > width + 5) p.x = -5;
        if (p.y < -5) p.y = height + 5;
        if (p.y > height + 5) p.y = -5;

        ctx.beginPath();
        ctx.fillStyle = `rgba(59,130,246,${p.a})`;
        ctx.shadowColor = "rgba(59,130,246,0.4)";
        ctx.shadowBlur = 6;
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      });
      rafId = requestAnimationFrame(draw);
    };

    const resize = () => {
      width = canvas.width = canvas.offsetWidth;
      height = canvas.height = canvas.offsetHeight;
    };
    window.addEventListener("resize", resize);
    draw();
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div className="relative flex flex-col min-h-screen bg-[#0A0A0A] text-white overflow-x-hidden max-w-full">
      {/* Animated particles background */}
      <canvas
        ref={canvasRef}
        className="fixed inset-0 z-0 opacity-40 pointer-events-none"
        style={{ width: "100%", height: "100%" }}
        aria-hidden="true"
      />

      {/* Gradient accents */}
      <div className="fixed top-0 right-0 w-[600px] h-[600px] bg-blue-500/10 blur-3xl rounded-full translate-x-1/2 -translate-y-1/2 pointer-events-none" />
      <div className="fixed bottom-0 left-0 w-[600px] h-[600px] bg-purple-500/10 blur-3xl rounded-full -translate-x-1/2 translate-y-1/2 pointer-events-none" />

      <div className="relative z-10 w-full max-w-full overflow-x-hidden">
        {/* Hero Banner */}
        <section className="relative overflow-hidden w-full">
          <div className="relative z-10">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-20 md:py-28 text-center">
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="inline-block relative"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-[#0A0A0A]/80 via-[#0A0A0A]/50 to-transparent backdrop-blur-md rounded-2xl -z-10" />
                <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight px-6 py-4">
                  About{" "}
                  <span className="relative inline-block">
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400">
                      CampusCloud
                    </span>
                    <span className="absolute -bottom-2 left-0 right-0 h-1 bg-gradient-to-r from-blue-400 to-purple-400 blur-sm rounded-full" />
                    <span className="absolute -bottom-2 left-0 right-0 h-0.5 bg-gradient-to-r from-blue-400 to-purple-400 rounded-full" />
                  </span>
                </h1>
              </motion.div>
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, ease: "easeOut", delay: 0.2 }}
                className="mt-6 text-white/70 text-base sm:text-lg md:text-xl max-w-3xl mx-auto"
              >
                Your cloud-native student resource portal - secure, scalable, and always available.
              </motion.p>
            </div>
          </div>
        </section>

        {/* What This Platform Is */}
        <section className="py-16 md:py-20 w-full">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16 items-center max-w-6xl mx-auto">
              <motion.div
                initial={{ opacity: 0, x: -30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.7, ease: "easeOut" }}
                className="order-2 md:order-1"
              >
                <h2 className="text-4xl sm:text-5xl md:text-6xl font-bold font-serif mb-6 tracking-wide leading-tight">
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400">
                    What CampusCloud Is
                  </span>
                </h2>
                <p className="text-white/80 leading-relaxed tracking-wide text-base sm:text-lg font-light">
                  CampusCloud is a modern, cloud-native platform that provides university students 
                  with secure, scalable access to academic resources such as course notes, 
                  exams, and learning materials. Built using cutting-edge cloud computing 
                  technologies, it demonstrates real-world cloud architecture patterns 
                  including distributed storage, secure authentication, and on-demand 
                  resource provisioning.
                </p>
                <p className="mt-4 text-white/70 leading-relaxed tracking-wide text-base sm:text-lg font-light">
                  The platform showcases cloud-native design principles with 
                  containerized microservices, distributed architecture, and 
                  infrastructure-as-code deployment patterns.
                </p>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.7, ease: "easeOut", delay: 0.1 }}
                whileHover={{ scale: 1.03 }}
                className="order-1 md:order-2 flex justify-center"
              >
                <div className="relative group">
                  {/* Glowing border effect */}
                  <div className="absolute -inset-2 bg-gradient-to-r from-blue-500 to-purple-500 rounded-3xl blur-xl opacity-50 group-hover:opacity-100 transition-all duration-500" />
                  <div className="relative w-80 md:w-96 lg:w-[450px] h-80 md:h-96 lg:h-[450px] rounded-3xl shadow-2xl border-2 border-blue-400/30 bg-gradient-to-br from-blue-900/20 to-purple-900/20 backdrop-blur-md flex items-center justify-center transition-all duration-500 ease-in-out hover:shadow-[0_0_30px_rgba(59,130,246,0.4)]">
                    <Cloud className="w-32 h-32 text-blue-400" />
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>
        {/* Cloud Architecture Features */}
        <section className="py-16 md:py-20 w-full">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mx-auto text-center mb-12 md:mb-16">
              <motion.h2
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.6, ease: "easeOut" }}
                className="text-3xl sm:text-4xl md:text-5xl font-bold text-white"
              >
                Cloud Architecture Features
              </motion.h2>
              <motion.div
                initial={{ opacity: 0, scale: 0 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="mt-4 h-1 w-28 mx-auto bg-gradient-to-r from-blue-400 to-purple-400 rounded-full"
              />
              <motion.p
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.6, ease: "easeOut", delay: 0.3 }}
                className="mt-6 text-white/70 text-base sm:text-lg"
              >
                Demonstrating modern cloud computing concepts and best practices.
              </motion.p>
            </div>
            <div className="max-w-6xl mx-auto">
              {/* Features grid */}
              <motion.div
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, amount: 0.1 }}
                variants={{
                  hidden: {},
                  show: { transition: { staggerChildren: 0.1 } },
                }}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
              >
                {[
                  {
                    title: "Multi-Tier Architecture",
                    desc: "Separation of presentation, application, and data tiers for scalability and maintainability.",
                    icon: <Server className="w-6 h-6" />,
                    color: "from-blue-500 to-cyan-500",
                  },
                  {
                    title: "Distributed Services",
                    desc: "Docker container orchestration with service mesh communication patterns.",
                    icon: <Cloud className="w-6 h-6" />,
                    color: "from-purple-500 to-pink-500",
                  },
                  {
                    title: "Secure Authentication",
                    desc: "JWT-based stateless authentication enabling horizontal scaling and security.",
                    icon: <Shield className="w-6 h-6" />,
                    color: "from-green-500 to-emerald-500",
                  },
                  {
                    title: "NoSQL Database",
                    desc: "DynamoDB as a fully managed database service with automatic scaling.",
                    icon: <Database className="w-6 h-6" />,
                    color: "from-orange-500 to-red-500",
                  },
                  {
                    title: "Object Storage",
                    desc: "S3-compatible storage for scalable file management with pre-signed URLs.",
                    icon: <BookOpen className="w-6 h-6" />,
                    color: "from-indigo-500 to-purple-500",
                  },
                  {
                    title: "On-Demand Access",
                    desc: "Cloud-native patterns for resource provisioning and elastic scaling.",
                    icon: <Users className="w-6 h-6" />,
                    color: "from-teal-500 to-blue-500",
                  },
                ].map((feature) => (
                  <motion.div
                    key={feature.title}
                    variants={{
                      hidden: { opacity: 0, y: 30 },
                      show: { opacity: 1, y: 0 },
                    }}
                    transition={{ duration: 0.5, ease: "easeOut" }}
                    whileHover={{ y: -4, scale: 1.02 }}
                    className="group relative overflow-hidden rounded-2xl border border-white/10 hover:border-white/30 shadow-xl hover:shadow-[0_0_30px_rgba(255,255,255,0.1)] transition-all duration-500 ease-in-out"
                  >
                    {/* Background gradient */}
                    <div className={`absolute inset-0 bg-gradient-to-br ${feature.color} opacity-10`} />
                    
                    {/* Frosted glass effect */}
                    <div className="absolute inset-0 bg-white/5 backdrop-blur-md" />

                    {/* Content */}
                    <div className="relative p-6 h-full flex flex-col">
                      <div className={`w-12 h-12 flex items-center justify-center rounded-xl bg-gradient-to-br ${feature.color} text-white shadow-lg mb-4`}>
                        {feature.icon}
                      </div>
                      <h3 className="text-xl font-bold text-white mb-3 relative">
                        {feature.title}
                        <span className={`absolute -bottom-1 left-0 w-12 h-0.5 bg-gradient-to-r ${feature.color} rounded-full`} />
                      </h3>
                      <p className="text-white/80 text-sm leading-relaxed">
                        {feature.desc}
                      </p>
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            </div>
          </div>
        </section>

        {/* Get Started - Only show if user is not logged in */}
        {!user && (
          <section className="py-14 md:py-20 w-full">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8">
              <div className="max-w-3xl mx-auto text-center">
                <motion.h3
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.6, ease: "easeOut" }}
                  className="text-2xl sm:text-3xl md:text-4xl font-bold text-white"
                >
                  Experience{" "}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400">
                    CampusCloud
                  </span>{" "}
                  - where education meets the cloud with secure, scalable access to learning resources.
                </motion.h3>
                <motion.div
                  initial={{ opacity: 0, y: 15 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.6, ease: "easeOut", delay: 0.2 }}
                  className="mt-8"
                >
                  <Link
                    to="/register"
                    className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full text-white font-semibold bg-gradient-to-r from-blue-500 to-purple-500 shadow-lg hover:shadow-[0_0_25px_rgba(59,130,246,0.5)] transition-all duration-300 ease-in-out hover:scale-105"
                  >
                    <Cloud className="w-5 h-5" />
                    Get Started
                  </Link>
                </motion.div>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default About;