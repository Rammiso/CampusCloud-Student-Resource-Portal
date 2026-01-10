import { Link, Navigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { useAuth } from "../context/auth-context";
import { Cloud, Shield, Database, Server, BookOpen, Users } from "lucide-react";
import Particles from "react-tsparticles";
import { loadSlim } from "tsparticles-slim";
import { useCallback, useEffect, useMemo, useState } from "react";

const HERO_BG =
  "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1600&q=80";

const Home = () => {
  const { user } = useAuth();

  // Redirect authenticated users to dashboard
  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  // Initialize particles
  const particlesInit = useCallback(async (engine) => {
    await loadSlim(engine);
  }, []);

  // Section-level particle config (background)
  const prefersReducedMotion = useReducedMotion();
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktop(mediaQuery.matches);
    update();
    mediaQuery.addEventListener("change", update);
    return () => mediaQuery.removeEventListener("change", update);
  }, []);

  const enableParticles = isDesktop && !prefersReducedMotion;

  const sectionParticlesConfig = {
    particles: {
      number: { value: 18, density: { enable: true, value_area: 1000 } },
      color: { value: ["#3B82F6", "#8B5CF6"] },
      shape: { type: "circle" },
      opacity: {
        value: 0.25,
        random: true,
        anim: { enable: false, speed: 0.5, opacity_min: 0.1, sync: false },
      },
      size: {
        value: 2.5,
        random: true,
      },
      line_linked: { enable: false },
      move: {
        enable: true,
        speed: 0.5,
        direction: "none",
        random: true,
        straight: false,
        out_mode: "out",
        bounce: false,
      },
    },
    interactivity: {
      events: { onhover: { enable: false }, onclick: { enable: false } },
    },
    retina_detect: true,
  };

  // Features for cloud computing platform
  const features = useMemo(
    () => [
      {
        title: "Secure Cloud Storage",
        desc: "Access your academic resources from anywhere with enterprise-grade security.",
        icon: <Shield className="w-6 h-6" />,
        color: "from-green-500 to-emerald-500",
      },
      {
        title: "Scalable Architecture",
        desc: "Built on cloud-native technologies that scale with your learning needs.",
        icon: <Server className="w-6 h-6" />,
        color: "from-blue-500 to-cyan-500",
      },
      {
        title: "On-Demand Access",
        desc: "Get instant access to course materials, notes, and resources 24/7.",
        icon: <BookOpen className="w-6 h-6" />,
        color: "from-purple-500 to-pink-500",
      },
      {
        title: "Collaborative Learning",
        desc: "Connect with peers and share knowledge in a secure cloud environment.",
        icon: <Users className="w-6 h-6" />,
        color: "from-orange-500 to-red-500",
      },
      {
        title: "NoSQL Database",
        desc: "Fast, reliable data storage with automatic scaling and backup.",
        icon: <Database className="w-6 h-6" />,
        color: "from-indigo-500 to-purple-500",
      },
      {
        title: "Cloud-Native Design",
        desc: "Modern architecture patterns for high availability and performance.",
        icon: <Cloud className="w-6 h-6" />,
        color: "from-teal-500 to-blue-500",
      },
    ],
    []
  );

  return (
    <div className="flex flex-col w-full max-w-full">
      {/* Hero Section */}
      <section className="relative min-h-[85vh] grid place-items-center overflow-hidden text-white">
        {/* Background image */}
        <div
          className="absolute inset-0 bg-cover bg-center blur-sm"
          style={{ backgroundImage: `url(${HERO_BG})` }}
          aria-hidden="true"
        />
        {/* Soft dark overlay for readability */}
        <div className="absolute inset-0 bg-black/50" aria-hidden="true" />

        {/* Content */}
        <div className="relative z-10 w-full">
          <div className="container mx-auto px-2 sm:px-4">
            <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-4">
              {/* Text content on the left */}
              <div className="text-white text-center lg:text-left lg:ml-10">
                <motion.h1
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={prefersReducedMotion ? undefined : { duration: 0.5, ease: "easeInOut" }}
                  className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold tracking-tight"
                >
                  Welcome to{" "}
                  <span className="inline-block px-2.5 py-1 rounded-lg bg-gradient-to-r from-blue-500 to-purple-500 text-white shadow-lg">
                    CampusCloud
                  </span>
                </motion.h1>

                <motion.p
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={prefersReducedMotion ? undefined : { duration: 0.5, ease: "easeInOut", delay: 0.1 }}
                  className="mt-4 max-w-2xl mx-auto lg:mx-0 text-base sm:text-lg md:text-xl text-white/90"
                >
                  Your cloud-based student resource portal providing secure, scalable access to academic materials powered by modern cloud technologies.
                </motion.p>

                <motion.div
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={prefersReducedMotion ? undefined : { duration: 0.5, ease: "easeInOut", delay: 0.2 }}
                  className="mt-8 flex flex-col sm:flex-row items-center lg:items-start gap-3 sm:gap-4 justify-center lg:justify-start"
                >
                  {!user && (
                    <Link
                      to="/register"
                      className="group inline-flex items-center justify-center px-6 py-3 rounded-full text-white font-semibold bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 shadow-md hover:shadow-lg transition-all duration-300 ease-in-out hover:scale-105"
                    >
                      Get Started
                      <span className="ml-2 transition-transform group-hover:translate-x-0.5">
                        →
                      </span>
                    </Link>
                  )}
                  <Link
                    to="/about"
                    className="inline-flex items-center justify-center px-6 py-3 rounded-full border border-blue-400 text-blue-400 bg-white/10 backdrop-blur-sm hover:bg-blue-500 hover:text-white transition-all duration-300 ease-in-out hover:scale-105"
                  >
                    Learn More
                  </Link>
                </motion.div>
              </div>

              {/* Cloud icon on the right */}
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={prefersReducedMotion ? undefined : { duration: 0.5, ease: "easeInOut", delay: 0.15 }}
                className="flex justify-center lg:justify-end lg:mr-10"
              >
                <motion.div
                  whileHover={prefersReducedMotion ? undefined : { scale: 1.05, rotate: 5 }}
                  className="w-32 h-32 lg:w-40 lg:h-40 rounded-full bg-gradient-to-br from-blue-500/20 to-purple-500/20 backdrop-blur-md border border-white/20 flex items-center justify-center shadow-2xl"
                >
                  <Cloud className="w-16 h-16 lg:w-20 lg:h-20 text-blue-400" />
                </motion.div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* Cloud Features Section */}
      <section className="relative py-16 px-4 md:px-8 bg-[#0B0E14] overflow-hidden">
        {/* Section-level particle background */}
        {enableParticles && (
          <div className="absolute inset-0 z-0">
            <Particles
              id="section-particles"
              init={particlesInit}
              options={sectionParticlesConfig}
              className="absolute inset-0"
            />
          </div>
        )}

        {/* Dark neon decorative background */}
        <div className="pointer-events-none absolute inset-0 opacity-20 z-0">
          <div className="absolute -top-24 -left-24 w-72 h-72 bg-blue-500/30 blur-3xl rounded-full" />
          <div className="absolute -bottom-24 -right-24 w-72 h-72 bg-purple-500/20 blur-3xl rounded-full" />
        </div>

        <div className="relative z-10">
          <div className="max-w-3xl mx-auto text-center mb-10 md:mb-14">
            <motion.h2
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={prefersReducedMotion ? undefined : { duration: 0.5, ease: "easeInOut" }}
              className="text-3xl sm:text-4xl md:text-5xl font-bold text-[#E0E0E0]"
            >
              Cloud-Native Features
            </motion.h2>
            <motion.span
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={prefersReducedMotion ? undefined : { duration: 0.6, ease: "easeInOut" }}
              className="mt-2 inline-block h-1 w-28 bg-gradient-to-r from-blue-400 to-purple-400 rounded-full shadow-[0_0_12px_rgba(59,130,246,0.6)]"
            />
            <motion.p
              initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={prefersReducedMotion ? undefined : { duration: 0.5, ease: "easeInOut", delay: 0.05 }}
              className="mt-4 text-gray-400"
            >
              Modern cloud architecture delivering secure, scalable access to academic resources.
            </motion.p>
          </div>

          {/* features grid */}
          <motion.div
            initial={prefersReducedMotion ? false : "hidden"}
            whileInView={prefersReducedMotion ? undefined : "show"}
            viewport={{ once: true, amount: 0.1 }}
            variants={{
              hidden: {},
              show: { transition: { staggerChildren: 0.08 } },
            }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 mx-4"
          >
            {features.map((f) => (
              <motion.div
                key={f.title}
                variants={{
                  hidden: { opacity: 0, y: 30 },
                  show: { opacity: 1, y: 0 },
                }}
                transition={{ duration: 0.45, ease: "easeOut" }}
                whileHover={prefersReducedMotion ? undefined : { scale: 1.05 }}
                className="group relative overflow-hidden rounded-2xl p-6 md:p-8 backdrop-blur-md bg-white/5 border border-white/10 hover:border-white/30 shadow-xl hover:shadow-2xl transition-all duration-500 ease-in-out"
              >
                {/* Background gradient */}
                <div className={`absolute inset-0 bg-gradient-to-br ${f.color} opacity-10 group-hover:opacity-20 transition-opacity duration-500`} />

                {/* Content container */}
                <div className="relative z-10 h-full flex flex-col min-h-[240px]">
                  {/* Icon with glow effect */}
                  <div className="mb-4">
                    <div className={`inline-flex items-center justify-center w-14 h-14 rounded-xl bg-gradient-to-br ${f.color} text-white shadow-lg backdrop-blur-sm group-hover:scale-110 transition-all duration-300`}>
                      {f.icon}
                    </div>
                  </div>

                  {/* Text content */}
                  <div className="flex-1 flex flex-col">
                    <h3 className="text-xl md:text-2xl font-bold text-[#F3F4F6] mb-3 group-hover:text-blue-400 transition-colors duration-300">
                      {f.title}
                    </h3>
                    <p className="text-gray-300 text-sm md:text-base leading-relaxed">
                      {f.desc}
                    </p>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>

          {/* small note or caption */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={prefersReducedMotion ? undefined : { duration: 0.6, ease: "easeInOut", delay: 0.1 }}
            className="mt-10 text-center"
          >
            <p className="text-sm text-gray-500">
              Built with modern cloud technologies for academic excellence.
            </p>
          </motion.div>
        </div>
      </section>
    </div>
  );
};

export default Home;
