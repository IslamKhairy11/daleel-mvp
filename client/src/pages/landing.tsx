import { Link } from "wouter";
import { motion, useScroll, useTransform } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Shield, ArrowRight, BarChart3, Brain, Users, FileText, Zap, Target, Sparkles, CheckCircle2, ChevronRight, TrendingUp, Award, Lock } from "lucide-react";
import daleelLogo from "@assets/black_logo_with_tagline_1771187586356.png";
import { useRef } from "react";

const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.12, duration: 0.7, ease: [0.16, 1, 0.3, 1] },
  }),
};

const scaleIn = {
  hidden: { opacity: 0, scale: 0.9 },
  visible: (i: number) => ({
    opacity: 1,
    scale: 1,
    transition: { delay: i * 0.1, duration: 0.6, ease: [0.16, 1, 0.3, 1] },
  }),
};

const slideInLeft = {
  hidden: { opacity: 0, x: -60 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] } },
};

const slideInRight = {
  hidden: { opacity: 0, x: 60 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] } },
};

const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.15 } },
};

const floatingAnimation = {
  y: [-8, 8, -8],
  transition: { duration: 6, repeat: Infinity, ease: "easeInOut" },
};

const glowPulse = {
  opacity: [0.4, 0.8, 0.4],
  scale: [1, 1.05, 1],
  transition: { duration: 4, repeat: Infinity, ease: "easeInOut" },
};

export default function LandingPage() {
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const heroY = useTransform(scrollYProgress, [0, 1], [0, 150]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0]);

  return (
    <div className="min-h-screen bg-white overflow-hidden relative">
      <motion.nav
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="border-b border-slate-100/80 bg-white/80 backdrop-blur-2xl sticky top-0 z-50"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between py-3">
          <motion.img
            whileHover={{ scale: 1.02 }}
            src={daleelLogo}
            alt="Daleel.ai"
            className="h-10"
          />
          <div className="flex items-center gap-2 sm:gap-4">
            <Link href="/apply">
              <Button variant="ghost" className="text-slate-500 hover:text-teal-600 transition-colors text-sm hidden sm:inline-flex">
                For Candidates
              </Button>
            </Link>
            <Link href="/login">
              <Button variant="ghost" className="text-slate-600 hover:text-teal-600 transition-colors font-medium">
                Sign In
              </Button>
            </Link>
            <Link href="/register">
              <Button className="bg-slate-900 hover:bg-slate-800 text-white rounded-full px-6 shadow-lg shadow-slate-900/10 hover:shadow-xl hover:shadow-slate-900/20 transition-all">
                Get Started
                <ChevronRight className="ml-1 w-4 h-4" />
              </Button>
            </Link>
          </div>
        </div>
      </motion.nav>

      <section ref={heroRef} className="relative pt-20 pb-32 md:pt-32 md:pb-44 overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(13,148,136,0.08),transparent)]" />
          <motion.div animate={glowPulse} className="absolute top-20 left-[10%] w-[600px] h-[600px] bg-teal-100/30 rounded-full blur-[120px]" />
          <motion.div animate={{ ...glowPulse, transition: { ...glowPulse.transition, delay: 2 } }} className="absolute bottom-0 right-[10%] w-[500px] h-[500px] bg-emerald-100/20 rounded-full blur-[100px]" />
          <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(0,0,0,0.02)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,0,0,0.02)_1px,transparent_1px)] bg-[size:60px_60px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,black,transparent)]" />
        </div>

        <motion.div
          style={{ y: heroY, opacity: heroOpacity }}
          className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center"
        >
          <motion.div
            initial="hidden"
            animate="visible"
            variants={stagger}
          >
            <motion.div variants={fadeUp} custom={0} className="inline-flex items-center gap-2.5 px-5 py-2 bg-white rounded-full border border-slate-200/80 mb-10 shadow-sm hover:shadow-md transition-shadow cursor-default">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-teal-500" />
              </span>
              <span className="text-sm font-medium text-slate-600">AI-Powered Talent Justification Engine</span>
            </motion.div>

            <motion.h1 variants={fadeUp} custom={1} className="text-5xl sm:text-6xl md:text-[5rem] lg:text-[5.5rem] font-bold mb-8 leading-[1.05] tracking-[-0.03em]">
              <span className="text-slate-900">Hire with </span>
              <span className="relative inline-block">
                <span className="bg-gradient-to-r from-teal-600 via-teal-500 to-emerald-500 bg-clip-text text-transparent">Evidence</span>
                <motion.span
                  className="absolute -bottom-1 left-0 right-0 h-[3px] bg-gradient-to-r from-teal-500 to-emerald-500 rounded-full"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ delay: 0.8, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                />
              </span>
              <br className="hidden sm:block" />
              <span className="text-slate-900"> Not Intuition</span>
            </motion.h1>

            <motion.p variants={fadeUp} custom={2} className="text-lg md:text-xl text-slate-500 max-w-2xl mx-auto mb-14 leading-relaxed font-light">
              Share referral links, let candidates take adaptive assessments,
              and receive AI-powered justification reports with evidence-based hiring recommendations.
            </motion.p>

            <motion.div variants={fadeUp} custom={3} className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Link href="/register">
                <motion.div whileHover={{ scale: 1.03, y: -2 }} whileTap={{ scale: 0.98 }}>
                  <Button size="lg" className="bg-slate-900 hover:bg-slate-800 text-white px-10 py-7 text-base rounded-2xl shadow-xl shadow-slate-900/15 transition-all group">
                    Start Hiring Smarter
                    <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </motion.div>
              </Link>
              <Link href="/apply">
                <motion.div whileHover={{ scale: 1.03, y: -2 }} whileTap={{ scale: 0.98 }}>
                  <Button size="lg" variant="outline" className="border-slate-200 text-slate-600 hover:bg-slate-50 px-10 py-7 text-base rounded-2xl transition-all hover:border-slate-300">
                    I'm a Candidate
                  </Button>
                </motion.div>
              </Link>
            </motion.div>

            <motion.div variants={fadeUp} custom={4} className="mt-16 flex items-center justify-center gap-8 text-sm text-slate-400">
              <div className="flex items-center gap-2">
                <Lock className="w-3.5 h-3.5" />
                <span>Enterprise-grade security</span>
              </div>
              <div className="hidden sm:block w-1 h-1 rounded-full bg-slate-300" />
              <div className="hidden sm:flex items-center gap-2">
                <Zap className="w-3.5 h-3.5" />
                <span>Results in minutes</span>
              </div>
              <div className="hidden md:block w-1 h-1 rounded-full bg-slate-300" />
              <div className="hidden md:flex items-center gap-2">
                <Award className="w-3.5 h-3.5" />
                <span>AI-validated scores</span>
              </div>
            </motion.div>
          </motion.div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 60 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8, duration: 1, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-5xl mx-auto px-4 mt-20 relative z-10"
        >
          <motion.div
            animate={floatingAnimation}
            className="relative mx-auto max-w-4xl"
          >
            <div className="absolute -inset-4 bg-gradient-to-r from-teal-500/10 via-emerald-500/10 to-teal-500/10 rounded-3xl blur-2xl" />
            <div className="relative bg-white rounded-2xl shadow-2xl shadow-slate-200/60 border border-slate-200/60 overflow-hidden p-1">
              <div className="bg-gradient-to-br from-slate-50 to-white rounded-xl p-6 sm:p-8">
                <div className="flex items-center gap-3 mb-6">
                  <div className="flex gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-red-400" />
                    <div className="w-3 h-3 rounded-full bg-yellow-400" />
                    <div className="w-3 h-3 rounded-full bg-green-400" />
                  </div>
                  <div className="flex-1 h-7 bg-slate-100 rounded-lg flex items-center px-3">
                    <span className="text-xs text-slate-400 font-mono">daleel.ai/employer/dashboard</span>
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-4 mb-6">
                  {[
                    { label: "Candidates", value: "248", change: "+12%", color: "text-teal-600" },
                    { label: "Assessed", value: "186", change: "+8%", color: "text-emerald-600" },
                    { label: "Avg Score", value: "73.4", change: "+3.2", color: "text-blue-600" },
                    { label: "Hired", value: "42", change: "+18%", color: "text-violet-600" },
                  ].map((stat, i) => (
                    <motion.div
                      key={stat.label}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 1.2 + i * 0.15 }}
                      className="bg-white rounded-xl p-4 border border-slate-100 shadow-sm"
                    >
                      <div className="text-xs text-slate-400 mb-1">{stat.label}</div>
                      <div className={`text-xl sm:text-2xl font-bold ${stat.color}`}>{stat.value}</div>
                      <div className="text-xs text-emerald-500 flex items-center gap-0.5 mt-1">
                        <TrendingUp className="w-3 h-3" />
                        {stat.change}
                      </div>
                    </motion.div>
                  ))}
                </div>
                <div className="space-y-2">
                  {[
                    { name: "Sarah M.", tech: 92, pot: 88, beh: 85, status: "Recommended" },
                    { name: "Ahmed K.", tech: 78, pot: 82, beh: 90, status: "Recommended" },
                    { name: "Lisa C.", tech: 65, pot: 71, beh: 78, status: "Under Review" },
                  ].map((row, i) => (
                    <motion.div
                      key={row.name}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 1.6 + i * 0.15 }}
                      className="flex items-center justify-between bg-white rounded-lg p-3 border border-slate-100"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-teal-400 to-emerald-400 flex items-center justify-center text-white text-xs font-bold">
                          {row.name.charAt(0)}
                        </div>
                        <span className="text-sm font-medium text-slate-700">{row.name}</span>
                      </div>
                      <div className="hidden sm:flex items-center gap-4 text-xs">
                        <div><span className="text-slate-400">Tech</span> <span className="font-semibold text-slate-700 ml-1">{row.tech}</span></div>
                        <div><span className="text-slate-400">Potential</span> <span className="font-semibold text-slate-700 ml-1">{row.pot}</span></div>
                        <div><span className="text-slate-400">Behavioral</span> <span className="font-semibold text-slate-700 ml-1">{row.beh}</span></div>
                      </div>
                      <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${row.status === "Recommended" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                        {row.status}
                      </span>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </section>

      <section className="py-28 bg-white relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
            variants={stagger}
            className="text-center mb-20"
          >
            <motion.div variants={fadeUp} custom={0} className="inline-flex items-center gap-2 px-4 py-1.5 bg-teal-50 rounded-full border border-teal-100 mb-6">
              <span className="text-xs font-semibold text-teal-700 uppercase tracking-wider">Simple Process</span>
            </motion.div>
            <motion.h2 variants={fadeUp} custom={1} className="text-3xl md:text-5xl font-bold text-slate-900 mb-5 tracking-tight">
              How It Works
            </motion.h2>
            <motion.p variants={fadeUp} custom={2} className="text-lg text-slate-500 max-w-xl mx-auto font-light">
              From referral link to justified hiring decision in four streamlined steps.
            </motion.p>
          </motion.div>

          <div className="relative">
            <div className="hidden md:block absolute top-1/2 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-slate-200 to-transparent -translate-y-1/2" />

            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.15 }}
              variants={stagger}
              className="grid md:grid-cols-4 gap-8"
            >
              {[
                { icon: Target, title: "Create Job & Link", desc: "Post a job and generate a unique referral link to share with candidates or job boards.", gradient: "from-blue-500 to-indigo-600", bg: "bg-blue-50", ring: "ring-blue-100" },
                { icon: FileText, title: "AI Parses CV", desc: "Candidates upload their CV. AI instantly extracts skills, experience, and qualifications.", gradient: "from-teal-500 to-emerald-600", bg: "bg-teal-50", ring: "ring-teal-100" },
                { icon: Brain, title: "Adaptive Assessment", desc: "IRT-based tests adapt difficulty in real-time to precisely measure true ability.", gradient: "from-violet-500 to-purple-600", bg: "bg-violet-50", ring: "ring-violet-100" },
                { icon: BarChart3, title: "AI Justification", desc: "Receive comprehensive evidence-based reports with scores, risk analysis, and recommendations.", gradient: "from-orange-500 to-rose-600", bg: "bg-orange-50", ring: "ring-orange-100" },
              ].map((step, i) => (
                <motion.div key={step.title} variants={scaleIn} custom={i} className="relative group">
                  <div className={`${step.bg} rounded-2xl p-8 border border-slate-100 hover:shadow-xl hover:shadow-slate-100 transition-all duration-500 hover:-translate-y-2 h-full`}>
                    <div className="relative mb-6">
                      <div className={`w-14 h-14 bg-gradient-to-br ${step.gradient} rounded-2xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-500 group-hover:rotate-3`}>
                        <step.icon className="w-7 h-7 text-white" />
                      </div>
                      <div className={`absolute -top-2 -right-2 w-8 h-8 rounded-full bg-white shadow-md flex items-center justify-center ring-2 ${step.ring}`}>
                        <span className="text-xs font-bold text-slate-600">{i + 1}</span>
                      </div>
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 mb-3">{step.title}</h3>
                    <p className="text-sm text-slate-500 leading-relaxed">{step.desc}</p>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </div>
      </section>

      <section className="py-28 bg-gradient-to-b from-slate-50/80 to-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(0,0,0,0.015)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,0,0,0.015)_1px,transparent_1px)] bg-[size:80px_80px]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
            variants={stagger}
            className="text-center mb-20"
          >
            <motion.div variants={fadeUp} custom={0} className="inline-flex items-center gap-2 px-4 py-1.5 bg-emerald-50 rounded-full border border-emerald-100 mb-6">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              <span className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">Key Advantages</span>
            </motion.div>
            <motion.h2 variants={fadeUp} custom={1} className="text-3xl md:text-5xl font-bold text-slate-900 mb-5 tracking-tight">
              Why Daleel.ai?
            </motion.h2>
            <motion.p variants={fadeUp} custom={2} className="text-lg text-slate-500 max-w-xl mx-auto font-light">
              Built for modern hiring teams who demand evidence over gut feeling.
            </motion.p>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
            variants={stagger}
            className="grid md:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            {[
              { icon: Shield, title: "Evidence-Based", desc: "Every score backed by parsed data, adaptive testing, and AI analysis. No black boxes.", gradient: "from-teal-500 to-teal-600" },
              { icon: Zap, title: "Adaptive Testing", desc: "IRT models dynamically adjust question difficulty to pinpoint true candidate ability.", gradient: "from-amber-500 to-orange-500" },
              { icon: Users, title: "Referral Links", desc: "Generate unique shareable links for each job posting. Track usage and manage access.", gradient: "from-blue-500 to-indigo-500" },
              { icon: CheckCircle2, title: "AI Reports", desc: "GPT-powered justification reports with confidence levels, risk factors, and growth indicators.", gradient: "from-violet-500 to-purple-500" },
            ].map((f, i) => (
              <motion.div key={f.title} variants={scaleIn} custom={i}>
                <div className="bg-white rounded-2xl border border-slate-100 p-7 hover:shadow-xl hover:shadow-slate-100/80 transition-all duration-500 hover:-translate-y-2 group h-full">
                  <div className={`w-12 h-12 bg-gradient-to-br ${f.gradient} rounded-xl flex items-center justify-center mb-5 shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-all duration-500`}>
                    <f.icon className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="font-bold text-slate-900 mb-2.5 text-lg">{f.title}</h3>
                  <p className="text-sm text-slate-500 leading-relaxed">{f.desc}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      <section className="py-28 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={stagger}
            className="grid lg:grid-cols-2 gap-16 items-center"
          >
            <motion.div variants={slideInLeft}>
              <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-violet-50 rounded-full border border-violet-100 mb-6">
                <Brain className="w-3.5 h-3.5 text-violet-600" />
                <span className="text-xs font-semibold text-violet-700 uppercase tracking-wider">Smart Scoring</span>
              </div>
              <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-6 tracking-tight leading-tight">
                Four dimensions of<br />
                <span className="bg-gradient-to-r from-violet-600 to-purple-500 bg-clip-text text-transparent">verified potential</span>
              </h2>
              <p className="text-slate-500 mb-8 leading-relaxed text-lg font-light">
                Our multi-layered evaluation combines technical skills, cognitive ability, behavioral alignment, and experience depth for a complete picture.
              </p>
              <div className="space-y-4">
                {[
                  { label: "Technical Skills", value: 85, color: "bg-teal-500" },
                  { label: "Cognitive Ability", value: 78, color: "bg-blue-500" },
                  { label: "Behavioral Fit", value: 92, color: "bg-violet-500" },
                  { label: "Experience Depth", value: 70, color: "bg-amber-500" },
                ].map((dim) => (
                  <div key={dim.label} className="group">
                    <div className="flex justify-between text-sm mb-2">
                      <span className="font-medium text-slate-700">{dim.label}</span>
                      <span className="text-slate-400 font-mono">{dim.value}%</span>
                    </div>
                    <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <motion.div
                        className={`h-full ${dim.color} rounded-full`}
                        initial={{ width: 0 }}
                        whileInView={{ width: `${dim.value}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div variants={slideInRight} className="relative">
              <div className="absolute -inset-4 bg-gradient-to-r from-violet-100/40 to-purple-100/40 rounded-3xl blur-2xl" />
              <div className="relative bg-white rounded-2xl shadow-2xl shadow-slate-200/40 border border-slate-200/60 p-8">
                <div className="flex items-center justify-between mb-8">
                  <div>
                    <h3 className="font-bold text-slate-900 text-lg">AI Justification Report</h3>
                    <p className="text-sm text-slate-400 mt-0.5">Generated for Sarah M.</p>
                  </div>
                  <div className="px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-full text-xs font-semibold">
                    Strongly Recommended
                  </div>
                </div>
                <div className="space-y-5">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-700">Strong Technical Foundation</p>
                      <p className="text-xs text-slate-400 mt-0.5">92% skill match with 8+ years in relevant technologies</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <TrendingUp className="w-4 h-4 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-700">High Growth Potential</p>
                      <p className="text-xs text-slate-400 mt-0.5">Cognitive assessment indicates rapid learning capability</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-violet-50 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Users className="w-4 h-4 text-violet-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-700">Excellent Cultural Alignment</p>
                      <p className="text-xs text-slate-400 mt-0.5">Big Five profile shows high conscientiousness and agreeableness</p>
                    </div>
                  </div>
                </div>
                <div className="mt-8 pt-6 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-slate-400">Confidence Level</div>
                    <div className="flex items-center gap-2">
                      <div className="flex gap-0.5">
                        {[1,2,3,4,5].map(s => (
                          <div key={s} className={`w-5 h-1.5 rounded-full ${s <= 4 ? 'bg-teal-500' : 'bg-slate-200'}`} />
                        ))}
                      </div>
                      <span className="text-sm font-semibold text-teal-600">High</span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      <section className="py-28 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(13,148,136,0.15),transparent_50%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,rgba(16,185,129,0.1),transparent_50%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:60px_60px]" />

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={stagger}
          className="max-w-3xl mx-auto px-4 text-center relative z-10"
        >
          <motion.div variants={fadeUp} custom={0} className="inline-flex items-center gap-2 px-4 py-1.5 bg-white/10 rounded-full border border-white/10 mb-8 backdrop-blur-sm">
            <Sparkles className="w-3.5 h-3.5 text-teal-400" />
            <span className="text-xs font-semibold text-teal-300 uppercase tracking-wider">Get Started Today</span>
          </motion.div>
          <motion.h2 variants={fadeUp} custom={1} className="text-3xl md:text-5xl font-bold text-white mb-6 tracking-tight">
            Ready to transform<br />your hiring process?
          </motion.h2>
          <motion.p variants={fadeUp} custom={2} className="text-slate-400 text-lg mb-12 font-light max-w-lg mx-auto">
            Join forward-thinking employers making data-driven talent decisions with AI-powered justification.
          </motion.p>
          <motion.div variants={fadeUp} custom={3} className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/register">
              <motion.div whileHover={{ scale: 1.03, y: -2 }} whileTap={{ scale: 0.98 }}>
                <Button size="lg" className="bg-white text-slate-900 hover:bg-slate-100 px-10 py-7 text-base rounded-2xl shadow-2xl transition-all group font-semibold">
                  Get Started Free
                  <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </Button>
              </motion.div>
            </Link>
            <Link href="/apply">
              <motion.div whileHover={{ scale: 1.03, y: -2 }} whileTap={{ scale: 0.98 }}>
                <Button size="lg" variant="outline" className="border-white/20 text-white hover:bg-white/10 px-10 py-7 text-base rounded-2xl transition-all">
                  Apply as Candidate
                </Button>
              </motion.div>
            </Link>
          </motion.div>
        </motion.div>
      </section>

      <footer className="py-12 bg-slate-950 border-t border-slate-800/50">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <img src={daleelLogo} alt="Daleel.ai" className="h-7 opacity-40 invert" />
            <p className="text-sm text-slate-500">
              &copy; {new Date().getFullYear()} Daleel.ai. All rights reserved.
            </p>
            <div className="flex items-center gap-6 text-sm text-slate-500">
              <span className="hover:text-slate-300 transition-colors cursor-pointer">Privacy</span>
              <span className="hover:text-slate-300 transition-colors cursor-pointer">Terms</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
