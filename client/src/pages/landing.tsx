import { Link } from "wouter";
import { motion, useScroll, useTransform } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Shield, ArrowRight, BarChart3, Brain, Users, FileText, Zap, Target, Sparkles, CheckCircle2, ChevronRight, TrendingUp, Award, Lock, ArrowUpRight, Star } from "lucide-react";
import daleelLogo from "@assets/black_logo_with_tagline_1771187586356.png";
import { useRef } from "react";

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] },
  }),
};

const scaleIn = {
  hidden: { opacity: 0, scale: 0.95 },
  visible: (i: number) => ({
    opacity: 1,
    scale: 1,
    transition: { delay: i * 0.08, duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] },
  }),
};

const slideInLeft = {
  hidden: { opacity: 0, x: -40 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.7, ease: [0.25, 0.46, 0.45, 0.94] } },
};

const slideInRight = {
  hidden: { opacity: 0, x: 40 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.7, ease: [0.25, 0.46, 0.45, 0.94] } },
};

const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.12 } },
};

export default function LandingPage() {
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const heroY = useTransform(scrollYProgress, [0, 1], [0, 100]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0]);

  return (
    <div className="min-h-screen bg-white overflow-hidden relative">
      <motion.nav
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
        className="border-b border-gray-100 bg-white/90 backdrop-blur-xl sticky top-0 z-50"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-teal-400 to-emerald-500 flex items-center justify-center shadow-sm">
              <span className="text-white font-bold text-sm">D</span>
            </div>
            <span className="text-lg font-bold text-gray-900 tracking-tight">Daleel.ai</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link href="/apply">
              <Button variant="ghost" className="text-gray-500 hover:text-teal-600 text-sm hidden sm:inline-flex h-9">
                For Candidates
              </Button>
            </Link>
            <Link href="/login">
              <Button variant="ghost" className="text-gray-600 hover:text-gray-900 font-medium text-sm h-9">
                Sign In
              </Button>
            </Link>
            <Link href="/register">
              <Button className="bg-gray-900 hover:bg-gray-800 text-white rounded-lg px-5 h-9 text-sm font-medium shadow-sm">
                Get Started
                <ArrowRight className="ml-1.5 w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </motion.nav>

      <section ref={heroRef} className="relative pt-16 pb-24 md:pt-24 md:pb-36 overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(20,184,166,0.06),transparent)]" />
          <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(0,0,0,0.015)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,0,0,0.015)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,black,transparent)]" />
        </div>

        <motion.div
          style={{ y: heroY, opacity: heroOpacity }}
          className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center"
        >
          <motion.div
            initial="hidden"
            animate="visible"
            variants={stagger}
          >
            <motion.div variants={fadeUp} custom={0} className="inline-flex items-center gap-2 px-4 py-1.5 bg-teal-50 rounded-full border border-teal-100 mb-8">
              <div className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-teal-500" />
              </div>
              <span className="text-xs font-semibold text-teal-700 tracking-wide">AI-Powered Talent Justification Engine</span>
            </motion.div>

            <motion.h1 variants={fadeUp} custom={1} className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold mb-6 leading-[1.08] tracking-[-0.035em]">
              <span className="text-gray-900">Hire with </span>
              <span className="relative inline-block">
                <span className="bg-gradient-to-r from-teal-600 to-emerald-500 bg-clip-text text-transparent">Evidence</span>
                <motion.span
                  className="absolute -bottom-1 left-0 right-0 h-[3px] bg-gradient-to-r from-teal-500 to-emerald-500 rounded-full"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ delay: 0.7, duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }}
                />
              </span>
              <br className="hidden sm:block" />
              <span className="text-gray-900"> Not Intuition</span>
            </motion.h1>

            <motion.p variants={fadeUp} custom={2} className="text-base md:text-lg text-gray-500 max-w-xl mx-auto mb-10 leading-relaxed">
              Share referral links, let candidates take adaptive assessments,
              and receive AI-powered justification reports with evidence-based recommendations.
            </motion.p>

            <motion.div variants={fadeUp} custom={3} className="flex flex-col sm:flex-row gap-3 justify-center items-center">
              <Link href="/register">
                <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.98 }}>
                  <Button size="lg" className="bg-gray-900 hover:bg-gray-800 text-white px-8 py-6 text-sm font-medium rounded-xl shadow-lg shadow-gray-900/10 group">
                    Start Hiring Smarter
                    <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </Button>
                </motion.div>
              </Link>
              <Link href="/apply">
                <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.98 }}>
                  <Button size="lg" variant="outline" className="border-gray-200 text-gray-600 hover:bg-gray-50 px-8 py-6 text-sm rounded-xl">
                    I'm a Candidate
                  </Button>
                </motion.div>
              </Link>
            </motion.div>

            <motion.div variants={fadeUp} custom={4} className="mt-12 flex items-center justify-center gap-6 text-xs text-gray-400">
              <div className="flex items-center gap-1.5">
                <Lock className="w-3 h-3" />
                <span>Enterprise-grade security</span>
              </div>
              <div className="hidden sm:block w-1 h-1 rounded-full bg-gray-300" />
              <div className="hidden sm:flex items-center gap-1.5">
                <Zap className="w-3 h-3" />
                <span>Results in minutes</span>
              </div>
              <div className="hidden md:block w-1 h-1 rounded-full bg-gray-300" />
              <div className="hidden md:flex items-center gap-1.5">
                <Award className="w-3 h-3" />
                <span>AI-validated scores</span>
              </div>
            </motion.div>
          </motion.div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.8, ease: [0.25, 0.46, 0.45, 0.94] }}
          className="max-w-5xl mx-auto px-4 mt-16 relative z-10"
        >
          <div className="relative mx-auto max-w-4xl">
            <div className="absolute -inset-1 bg-gradient-to-r from-teal-200/40 via-emerald-200/30 to-teal-200/40 rounded-2xl blur-xl" />
            <div className="relative bg-white rounded-2xl shadow-xl shadow-gray-200/50 border border-gray-200/60 overflow-hidden">
              <div className="bg-gray-50 px-4 py-2.5 border-b border-gray-100 flex items-center gap-2">
                <div className="flex gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-gray-300" />
                  <div className="w-2.5 h-2.5 rounded-full bg-gray-300" />
                  <div className="w-2.5 h-2.5 rounded-full bg-gray-300" />
                </div>
                <div className="flex-1 h-6 bg-white rounded-md flex items-center px-3 border border-gray-100">
                  <span className="text-[10px] text-gray-400 font-mono">daleel.ai/employer/dashboard</span>
                </div>
              </div>
              <div className="p-6 sm:p-8">
                <div className="grid grid-cols-4 gap-3 mb-6">
                  {[
                    { label: "Candidates", value: "248", icon: Users, color: "text-blue-600", bg: "bg-blue-50" },
                    { label: "Assessed", value: "186", icon: CheckCircle2, color: "text-teal-600", bg: "bg-teal-50" },
                    { label: "Avg Score", value: "73.4", icon: TrendingUp, color: "text-violet-600", bg: "bg-violet-50" },
                    { label: "Hired", value: "42", icon: Star, color: "text-amber-600", bg: "bg-amber-50" },
                  ].map((stat, i) => (
                    <motion.div
                      key={stat.label}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 1 + i * 0.1 }}
                      className="bg-white rounded-xl p-3.5 border border-gray-100"
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <div className={`w-6 h-6 rounded-md ${stat.bg} flex items-center justify-center`}>
                          <stat.icon className={`w-3 h-3 ${stat.color}`} />
                        </div>
                        <span className="text-[10px] text-gray-400 font-medium">{stat.label}</span>
                      </div>
                      <div className={`text-xl font-bold text-gray-900`}>{stat.value}</div>
                    </motion.div>
                  ))}
                </div>
                <div className="space-y-1.5">
                  {[
                    { name: "Sarah M.", role: "Senior Engineer", tech: 92, fit: 88, status: "Recommended" },
                    { name: "Ahmed K.", role: "BIM Coordinator", tech: 78, fit: 82, status: "Recommended" },
                    { name: "Lisa C.", role: "Project Manager", tech: 65, fit: 71, status: "Under Review" },
                  ].map((row, i) => (
                    <motion.div
                      key={row.name}
                      initial={{ opacity: 0, x: -15 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 1.4 + i * 0.1 }}
                      className="flex items-center justify-between bg-gray-50/60 rounded-lg p-3 border border-gray-100/60"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-teal-400 to-emerald-500 flex items-center justify-center text-white text-[10px] font-bold">
                          {row.name.charAt(0)}
                        </div>
                        <div>
                          <span className="text-sm font-medium text-gray-800">{row.name}</span>
                          <span className="text-[10px] text-gray-400 ml-2">{row.role}</span>
                        </div>
                      </div>
                      <div className="hidden sm:flex items-center gap-4 text-xs">
                        <div><span className="text-gray-400">Tech</span> <span className="font-semibold text-gray-700 ml-1">{row.tech}</span></div>
                        <div><span className="text-gray-400">Fit</span> <span className="font-semibold text-gray-700 ml-1">{row.fit}</span></div>
                      </div>
                      <span className={`text-[10px] px-2.5 py-1 rounded-full font-semibold ${row.status === "Recommended" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                        {row.status}
                      </span>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      <section className="py-24 bg-white relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
            variants={stagger}
            className="text-center mb-16"
          >
            <motion.div variants={fadeUp} custom={0} className="inline-flex items-center gap-2 px-3 py-1 bg-gray-100 rounded-full mb-5">
              <span className="text-[11px] font-semibold text-gray-600 uppercase tracking-wider">How It Works</span>
            </motion.div>
            <motion.h2 variants={fadeUp} custom={1} className="text-3xl md:text-4xl font-bold text-gray-900 mb-4 tracking-tight">
              From link to justified decision
            </motion.h2>
            <motion.p variants={fadeUp} custom={2} className="text-base text-gray-500 max-w-lg mx-auto">
              Four streamlined steps powered by AI and adaptive assessment technology.
            </motion.p>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
            variants={stagger}
            className="grid md:grid-cols-4 gap-5"
          >
            {[
              { icon: Target, title: "Create Job & Link", desc: "Post a job and generate unique referral links to share with candidates.", num: "01", color: "from-blue-500 to-indigo-600", light: "bg-blue-50", border: "border-blue-100" },
              { icon: FileText, title: "AI Parses CV", desc: "Candidates upload their CV. AI extracts skills, experience, and qualifications.", num: "02", color: "from-teal-500 to-emerald-600", light: "bg-teal-50", border: "border-teal-100" },
              { icon: Brain, title: "Adaptive Assessment", desc: "IRT-based tests adapt in real-time to measure true ability level.", num: "03", color: "from-violet-500 to-purple-600", light: "bg-violet-50", border: "border-violet-100" },
              { icon: BarChart3, title: "AI Justification", desc: "Comprehensive reports with scores, risk analysis, and hiring recommendations.", num: "04", color: "from-amber-500 to-orange-600", light: "bg-amber-50", border: "border-amber-100" },
            ].map((step, i) => (
              <motion.div key={step.title} variants={scaleIn} custom={i}>
                <div className={`${step.light} rounded-2xl p-6 border ${step.border} hover:shadow-lg transition-all duration-300 hover:-translate-y-1 h-full`}>
                  <div className="flex items-center justify-between mb-5">
                    <div className={`w-11 h-11 bg-gradient-to-br ${step.color} rounded-xl flex items-center justify-center shadow-sm`}>
                      <step.icon className="w-5 h-5 text-white" />
                    </div>
                    <span className="text-2xl font-bold text-gray-200">{step.num}</span>
                  </div>
                  <h3 className="text-base font-bold text-gray-900 mb-2">{step.title}</h3>
                  <p className="text-sm text-gray-500 leading-relaxed">{step.desc}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      <section className="py-24 bg-[#f8f9fb] relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
            variants={stagger}
            className="text-center mb-16"
          >
            <motion.div variants={fadeUp} custom={0} className="inline-flex items-center gap-1.5 px-3 py-1 bg-teal-50 rounded-full border border-teal-100 mb-5">
              <Sparkles className="w-3 h-3 text-teal-600" />
              <span className="text-[11px] font-semibold text-teal-700 uppercase tracking-wider">Key Advantages</span>
            </motion.div>
            <motion.h2 variants={fadeUp} custom={1} className="text-3xl md:text-4xl font-bold text-gray-900 mb-4 tracking-tight">
              Why Daleel.ai?
            </motion.h2>
            <motion.p variants={fadeUp} custom={2} className="text-base text-gray-500 max-w-lg mx-auto">
              Built for modern hiring teams who demand evidence over gut feeling.
            </motion.p>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
            variants={stagger}
            className="grid md:grid-cols-2 lg:grid-cols-4 gap-5"
          >
            {[
              { icon: Shield, title: "Evidence-Based", desc: "Every score backed by parsed data, adaptive testing, and AI analysis.", gradient: "from-teal-500 to-teal-600" },
              { icon: Zap, title: "Adaptive Testing", desc: "IRT models adjust question difficulty to pinpoint true candidate ability.", gradient: "from-amber-500 to-orange-500" },
              { icon: Users, title: "Referral Links", desc: "Generate unique shareable links for each job posting. Track and manage.", gradient: "from-blue-500 to-indigo-500" },
              { icon: CheckCircle2, title: "AI Reports", desc: "GPT-powered reports with confidence levels, risk factors, and growth areas.", gradient: "from-violet-500 to-purple-500" },
            ].map((f, i) => (
              <motion.div key={f.title} variants={scaleIn} custom={i}>
                <div className="bg-white rounded-2xl border border-gray-100 p-6 hover:shadow-lg hover:border-gray-200 transition-all duration-300 hover:-translate-y-1 group h-full">
                  <div className={`w-10 h-10 bg-gradient-to-br ${f.gradient} rounded-xl flex items-center justify-center mb-4 shadow-sm`}>
                    <f.icon className="w-5 h-5 text-white" />
                  </div>
                  <h3 className="font-bold text-gray-900 mb-2">{f.title}</h3>
                  <p className="text-sm text-gray-500 leading-relaxed">{f.desc}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={stagger}
            className="grid lg:grid-cols-2 gap-16 items-center"
          >
            <motion.div variants={slideInLeft}>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-violet-50 rounded-full border border-violet-100 mb-5">
                <Brain className="w-3 h-3 text-violet-600" />
                <span className="text-[11px] font-semibold text-violet-700 uppercase tracking-wider">Smart Scoring</span>
              </div>
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-5 tracking-tight leading-tight">
                Four dimensions of
                <span className="bg-gradient-to-r from-violet-600 to-purple-500 bg-clip-text text-transparent"> verified potential</span>
              </h2>
              <p className="text-gray-500 mb-8 leading-relaxed">
                Multi-layered evaluation combining technical skills, cognitive ability, behavioral alignment, and experience depth.
              </p>
              <div className="space-y-4">
                {[
                  { label: "Technical Skills", value: 85, color: "bg-teal-500", weight: "30%" },
                  { label: "Cognitive Ability", value: 78, color: "bg-blue-500", weight: "20%" },
                  { label: "Behavioral Fit", value: 92, color: "bg-violet-500", weight: "20%" },
                  { label: "Experience Depth", value: 70, color: "bg-amber-500", weight: "30%" },
                ].map((dim) => (
                  <div key={dim.label}>
                    <div className="flex justify-between text-sm mb-1.5">
                      <span className="font-medium text-gray-700">{dim.label}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-gray-400">{dim.weight}</span>
                        <span className="text-gray-500 font-mono text-xs">{dim.value}%</span>
                      </div>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <motion.div
                        className={`h-full ${dim.color} rounded-full`}
                        initial={{ width: 0 }}
                        whileInView={{ width: `${dim.value}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 1, ease: [0.25, 0.46, 0.45, 0.94], delay: 0.2 }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div variants={slideInRight} className="relative">
              <div className="absolute -inset-4 bg-gradient-to-r from-violet-100/30 to-purple-100/30 rounded-2xl blur-xl" />
              <div className="relative bg-white rounded-2xl shadow-xl shadow-gray-200/40 border border-gray-200/60 p-7">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="font-bold text-gray-900">AI Justification Report</h3>
                    <p className="text-xs text-gray-400 mt-0.5">Generated for Sarah M.</p>
                  </div>
                  <div className="px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-full text-[11px] font-semibold border border-emerald-100">
                    Strongly Recommended
                  </div>
                </div>
                <div className="space-y-4">
                  {[
                    { icon: CheckCircle2, color: "text-emerald-600", bg: "bg-emerald-50", title: "Strong Technical Foundation", desc: "92% skill match with 8+ years in relevant technologies" },
                    { icon: TrendingUp, color: "text-blue-600", bg: "bg-blue-50", title: "High Growth Potential", desc: "Cognitive assessment indicates rapid learning capability" },
                    { icon: Users, color: "text-violet-600", bg: "bg-violet-50", title: "Excellent Cultural Alignment", desc: "Big Five profile shows high conscientiousness" },
                  ].map((item) => (
                    <div key={item.title} className="flex items-start gap-3">
                      <div className={`w-7 h-7 rounded-lg ${item.bg} flex items-center justify-center flex-shrink-0 mt-0.5`}>
                        <item.icon className={`w-3.5 h-3.5 ${item.color}`} />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-700">{item.title}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-6 pt-5 border-t border-gray-100">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-400">Confidence Level</span>
                    <div className="flex items-center gap-2">
                      <div className="flex gap-0.5">
                        {[1,2,3,4,5].map(s => (
                          <div key={s} className={`w-5 h-1.5 rounded-full ${s <= 4 ? 'bg-teal-500' : 'bg-gray-200'}`} />
                        ))}
                      </div>
                      <span className="text-xs font-semibold text-teal-600">High</span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      <section className="py-20 bg-gray-900 relative overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-teal-500/10 rounded-full blur-[100px]" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-emerald-500/8 rounded-full blur-[100px]" />
        </div>
        <div className="max-w-3xl mx-auto px-4 text-center relative z-10">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={stagger}
          >
            <motion.h2 variants={fadeUp} custom={0} className="text-3xl md:text-4xl font-bold text-white mb-4 tracking-tight">
              Ready to transform your hiring?
            </motion.h2>
            <motion.p variants={fadeUp} custom={1} className="text-gray-400 mb-8 text-base max-w-md mx-auto">
              Join companies making evidence-based hiring decisions with AI-powered justification reports.
            </motion.p>
            <motion.div variants={fadeUp} custom={2} className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link href="/register">
                <Button size="lg" className="bg-teal-500 hover:bg-teal-600 text-white px-8 py-6 text-sm font-medium rounded-xl shadow-lg shadow-teal-500/20 group">
                  Get Started Free
                  <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </Button>
              </Link>
              <Link href="/apply">
                <Button size="lg" variant="outline" className="border-gray-700 text-gray-300 hover:bg-gray-800 hover:text-white px-8 py-6 text-sm rounded-xl">
                  Apply as Candidate
                </Button>
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </section>

      <footer className="bg-gray-900 border-t border-gray-800 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="w-6 h-6 rounded-md bg-gradient-to-br from-teal-400 to-emerald-500 flex items-center justify-center">
                <span className="text-white font-bold text-[10px]">D</span>
              </div>
              <span className="text-sm font-semibold text-gray-400">Daleel.ai</span>
            </div>
            <div className="flex items-center gap-6 text-xs text-gray-500">
              <Link href="/privacy"><span className="hover:text-gray-300 transition-colors cursor-pointer">Privacy</span></Link>
              <Link href="/terms"><span className="hover:text-gray-300 transition-colors cursor-pointer">Terms</span></Link>
              <span>&copy; {new Date().getFullYear()} Daleel.ai</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
