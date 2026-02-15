import { Link } from "wouter";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Shield, ArrowRight, BarChart3, Brain, Users, FileText, Zap, Target, Sparkles, CheckCircle2 } from "lucide-react";
import daleelLogo from "@assets/black_logo_with_tagline_1771187586356.png";

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.6, ease: [0.22, 1, 0.36, 1] },
  }),
};

const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.12 } },
};

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white overflow-hidden">
      <nav className="border-b border-slate-100 bg-white/70 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <motion.img
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            src={daleelLogo}
            alt="Daleel.ai"
            className="h-8"
          />
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            className="flex items-center gap-3"
          >
            <Link href="/login">
              <Button variant="ghost" className="text-slate-600 hover:text-teal-600 transition-colors">Sign In</Button>
            </Link>
            <Link href="/register">
              <Button className="bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 shadow-lg shadow-teal-500/20 transition-all hover:shadow-xl hover:shadow-teal-500/30">
                Get Started
              </Button>
            </Link>
          </motion.div>
        </div>
      </nav>

      <section className="relative py-24 md:py-40 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-teal-50 via-white to-white" />
        <div className="absolute top-10 left-1/4 w-[500px] h-[500px] bg-teal-100/40 rounded-full blur-[100px] animate-pulse" />
        <div className="absolute bottom-10 right-1/4 w-[400px] h-[400px] bg-emerald-100/30 rounded-full blur-[80px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-gradient-to-r from-teal-50/20 to-emerald-50/20 rounded-full blur-[120px]" />

        <motion.div
          initial="hidden"
          animate="visible"
          variants={stagger}
          className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center"
        >
          <motion.div variants={fadeUp} custom={0} className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-teal-50 to-emerald-50 rounded-full border border-teal-100/50 mb-8 shadow-sm">
            <Sparkles className="w-4 h-4 text-teal-600" />
            <span className="text-sm font-semibold bg-gradient-to-r from-teal-700 to-emerald-700 bg-clip-text text-transparent">AI-Powered Talent Justification</span>
          </motion.div>

          <motion.h1 variants={fadeUp} custom={1} className="text-5xl md:text-7xl font-bold mb-6 leading-[1.1] tracking-tight">
            <span className="text-slate-900">Hire with </span>
            <span className="bg-gradient-to-r from-teal-600 to-emerald-500 bg-clip-text text-transparent">Evidence,</span>
            <br />
            <span className="text-slate-900">Not Intuition</span>
          </motion.h1>

          <motion.p variants={fadeUp} custom={2} className="text-lg md:text-xl text-slate-500 max-w-2xl mx-auto mb-12 leading-relaxed">
            Generate referral links, let candidates take adaptive IRT assessments,
            and get AI-powered justification reports with evidence-based hiring recommendations.
          </motion.p>

          <motion.div variants={fadeUp} custom={3} className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/register">
              <Button size="lg" className="bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 px-8 py-6 text-lg rounded-xl shadow-lg shadow-teal-500/25 hover:shadow-xl hover:shadow-teal-500/30 transition-all hover:-translate-y-0.5">
                Start Hiring Smarter
                <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </Link>
            <Link href="/apply">
              <Button size="lg" variant="outline" className="border-slate-200 text-slate-700 hover:bg-slate-50 px-8 py-6 text-lg rounded-xl hover:border-teal-200 transition-all hover:-translate-y-0.5">
                Apply as Candidate
              </Button>
            </Link>
          </motion.div>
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
            <motion.h2 variants={fadeUp} custom={0} className="text-3xl md:text-5xl font-bold text-slate-900 mb-4 tracking-tight">
              How It Works
            </motion.h2>
            <motion.p variants={fadeUp} custom={1} className="text-lg text-slate-500 max-w-2xl mx-auto">
              From referral link to justified hiring decision in four steps.
            </motion.p>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={stagger}
            className="grid md:grid-cols-4 gap-6"
          >
            {[
              { icon: Target, title: "Create Job & Link", desc: "Post a job and generate a unique referral link to share with candidates or job boards.", color: "from-blue-500 to-indigo-500" },
              { icon: FileText, title: "Upload CV", desc: "Candidates click the link, register, and upload their CV. AI instantly parses and analyzes it.", color: "from-teal-500 to-emerald-500" },
              { icon: Brain, title: "Adaptive Assessment", desc: "Candidates take an IRT-based adaptive test that adjusts difficulty to measure true ability.", color: "from-purple-500 to-violet-500" },
              { icon: BarChart3, title: "AI Justification", desc: "Get a comprehensive evidence-based report with scores, recommendations, and risk analysis.", color: "from-orange-500 to-rose-500" },
            ].map((step, i) => (
              <motion.div key={step.title} variants={fadeUp} custom={i}>
                <Card className="border-0 shadow-lg shadow-slate-100 hover:shadow-xl hover:shadow-slate-200/80 transition-all duration-500 hover:-translate-y-1 group h-full">
                  <CardContent className="p-8 text-center">
                    <div className={`w-14 h-14 bg-gradient-to-br ${step.color} rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                      <step.icon className="w-7 h-7 text-white" />
                    </div>
                    <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Step {i + 1}</div>
                    <h3 className="text-lg font-bold text-slate-900 mb-3">{step.title}</h3>
                    <p className="text-sm text-slate-500 leading-relaxed">{step.desc}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      <section className="py-24 bg-gradient-to-b from-slate-50 to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
            variants={stagger}
            className="text-center mb-16"
          >
            <motion.h2 variants={fadeUp} custom={0} className="text-3xl md:text-5xl font-bold text-slate-900 mb-4 tracking-tight">
              Why Daleel.ai?
            </motion.h2>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={stagger}
            className="grid md:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            {[
              { icon: Shield, title: "Evidence-Based", desc: "Every score backed by parsed data and AI analysis" },
              { icon: Zap, title: "Adaptive Testing", desc: "IRT models that adjust to candidate ability in real-time" },
              { icon: Users, title: "Referral Links", desc: "Share unique links with candidates or job boards" },
              { icon: CheckCircle2, title: "AI Reports", desc: "GPT-powered justification with risk analysis" },
            ].map((f, i) => (
              <motion.div key={f.title} variants={fadeUp} custom={i}>
                <Card className="bg-white border-slate-100 hover:border-teal-200 transition-all duration-300 hover:shadow-md group">
                  <CardContent className="p-6">
                    <div className="w-10 h-10 bg-teal-50 rounded-xl flex items-center justify-center mb-4 group-hover:bg-teal-100 transition-colors">
                      <f.icon className="w-5 h-5 text-teal-600" />
                    </div>
                    <h3 className="font-bold text-slate-900 mb-2">{f.title}</h3>
                    <p className="text-sm text-slate-500">{f.desc}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      <section className="py-24 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-teal-600 to-emerald-600" />
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImEiIHBhdHRlcm5Vbml0cz0idXNlclNwYWNlT25Vc2UiIHdpZHRoPSIyMCIgaGVpZ2h0PSIyMCI+PHBhdGggZD0iTTAgMGgyMHYyMEgweiIgZmlsbD0ibm9uZSIvPjxjaXJjbGUgY3g9IjEiIGN5PSIxIiByPSIxIiBmaWxsPSJyZ2JhKDI1NSwyNTUsMjU1LDAuMSkiLz48L3BhdHRlcm4+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjYSkiLz48L3N2Zz4=')] opacity-50" />
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={stagger}
          className="max-w-3xl mx-auto px-4 text-center relative z-10"
        >
          <motion.h2 variants={fadeUp} custom={0} className="text-3xl md:text-5xl font-bold text-white mb-6 tracking-tight">
            Ready to transform your hiring?
          </motion.h2>
          <motion.p variants={fadeUp} custom={1} className="text-teal-100 text-lg mb-10">
            Join employers making data-driven talent decisions with AI-powered justification and adaptive assessments.
          </motion.p>
          <motion.div variants={fadeUp} custom={2}>
            <Link href="/register">
              <Button size="lg" className="bg-white text-teal-700 hover:bg-teal-50 px-10 py-6 text-lg rounded-xl shadow-2xl hover:-translate-y-0.5 transition-all">
                Get Started Free
                <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </Link>
          </motion.div>
        </motion.div>
      </section>

      <footer className="py-8 bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 text-center text-sm text-slate-400">
          &copy; {new Date().getFullYear()} Daleel.ai. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
