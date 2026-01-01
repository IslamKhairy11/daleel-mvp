import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { 
  UserCircle, Building2, Target, Users, Sparkles, CheckCircle2, 
  ArrowRight, Zap, Shield, BarChart3, Brain, Link2, Clock,
  ChevronRight, Star, TrendingUp
} from "lucide-react";
import { motion } from "framer-motion";
import { SiLinkedin, SiGithub, SiAutodesk, SiGooglecalendar } from "react-icons/si";

interface LandingPageProps {
  onRoleSelect: (role: "talent" | "employer") => void;
}

const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5 }
};

const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.1
    }
  }
};

export default function LandingPage({ onRoleSelect }: LandingPageProps) {
  return (
    <div className="min-h-screen bg-background overflow-hidden">
      {/* Hero Section with Animated Background */}
      <section className="relative py-16 md:py-24 overflow-hidden">
        {/* Animated gradient background */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-background to-primary/10" />
        <div className="absolute top-20 left-10 w-72 h-72 bg-primary/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-primary/5 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
        
        {/* Floating animated icons */}
        <motion.div 
          className="absolute top-32 left-[15%] hidden lg:block"
          animate={{ y: [0, -15, 0], rotate: [0, 5, 0] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        >
          <div className="p-4 bg-white/80 rounded-2xl shadow-lg border border-primary/20">
            <Brain className="w-8 h-8 text-primary" />
          </div>
        </motion.div>
        
        <motion.div 
          className="absolute top-48 right-[12%] hidden lg:block"
          animate={{ y: [0, -20, 0], rotate: [0, -5, 0] }}
          transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
        >
          <div className="p-4 bg-white/80 rounded-2xl shadow-lg border border-primary/20 animate-glow-pulse">
            <Shield className="w-8 h-8 text-primary" />
          </div>
        </motion.div>
        
        <motion.div 
          className="absolute bottom-40 left-[10%] hidden lg:block"
          animate={{ y: [0, -12, 0], x: [0, 5, 0] }}
          transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut", delay: 1 }}
        >
          <div className="p-3 bg-white/80 rounded-xl shadow-lg border border-primary/20">
            <BarChart3 className="w-6 h-6 text-primary" />
          </div>
        </motion.div>
        
        <motion.div 
          className="absolute bottom-32 right-[18%] hidden lg:block"
          animate={{ y: [0, -18, 0], rotate: [0, 10, 0] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut", delay: 0.3 }}
        >
          <div className="p-3 bg-white/80 rounded-xl shadow-lg border border-primary/20">
            <Target className="w-6 h-6 text-primary" />
          </div>
        </motion.div>
        
        {/* Decorative rings */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] border border-primary/5 rounded-full animate-rotate-slow hidden lg:block" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] border border-primary/5 rounded-full animate-rotate-slow hidden lg:block" style={{ animationDirection: 'reverse', animationDuration: '30s' }} />
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          {/* Credibility Badge */}
          <motion.div 
            className="flex justify-center mb-8"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-full border border-primary/20">
              <Star className="w-4 h-4 text-primary fill-primary" />
              <span className="text-sm font-medium text-primary">Specialized for MENA's AEC Industry</span>
            </div>
          </motion.div>

          <motion.div 
            className="text-center max-w-4xl mx-auto"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
          >
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold mb-6 text-foreground leading-tight">
              Build Your{" "}
              <span className="relative inline-block">
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-teal-400 to-primary animate-gradient-x">
                  Career Digital Twin
                </span>
                <motion.span 
                  className="absolute -bottom-2 left-0 w-full h-1 bg-gradient-to-r from-primary to-teal-400 rounded-full"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.8, delay: 0.5 }}
                />
                <motion.div
                  className="absolute -top-2 -right-2"
                  initial={{ scale: 0, rotate: -20 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ duration: 0.5, delay: 1 }}
                >
                  <Sparkles className="w-6 h-6 text-yellow-500 animate-pulse" />
                </motion.div>
              </span>
            </h1>
            <p className="text-lg md:text-xl text-primary font-medium mb-4">
              The Future of AEC Talent Intelligence
            </p>
            <p className="text-xl md:text-2xl mb-8 text-muted-foreground max-w-3xl mx-auto leading-relaxed">
              From CV parsing to skill verification, daleel.ai creates Career Digital Twins 
              that transform how AEC companies discover, evaluate, and hire talent.
            </p>

            {/* Dual CTA Buttons */}
            <motion.div 
              className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-12"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.4 }}
            >
              <Button
                onClick={() => onRoleSelect("talent")}
                size="lg"
                className="bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-6 text-lg rounded-full shadow-lg hover:shadow-xl transition-all group"
                data-testid="button-hero-talent"
              >
                Join as Talent
                <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Button>
              <Button
                onClick={() => onRoleSelect("employer")}
                size="lg"
                variant="outline"
                className="border-2 border-primary text-primary hover:bg-primary/10 px-8 py-6 text-lg rounded-full"
                data-testid="button-hero-employer"
              >
                Hire Talent
                <Building2 className="ml-2 w-5 h-5" />
              </Button>
            </motion.div>
          </motion.div>

          {/* Animated Integration Icons */}
          <motion.div 
            className="flex justify-center items-center gap-6 md:gap-10 mt-8 flex-wrap"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.6 }}
          >
            <div className="flex items-center gap-2 text-muted-foreground">
              <span className="text-sm">Connects with:</span>
            </div>
            <div className="flex items-center gap-4 md:gap-6">
              {[
                { icon: SiLinkedin, name: "LinkedIn", color: "text-[#0077B5]" },
                { icon: SiGithub, name: "GitHub", color: "text-foreground" },
                { icon: SiAutodesk, name: "Autodesk", color: "text-[#0696D7]" },
                { icon: SiGooglecalendar, name: "Calendar", color: "text-[#4285F4]" },
              ].map((integration, index) => (
                <motion.div
                  key={integration.name}
                  className={`p-3 bg-background rounded-xl shadow-sm border border-border hover:border-primary/50 transition-colors ${integration.color}`}
                  whileHover={{ scale: 1.1, y: -5 }}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.7 + index * 0.1 }}
                >
                  <integration.icon className="w-6 h-6" />
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-12 bg-primary/5 border-y border-primary/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div 
            className="grid grid-cols-2 md:grid-cols-4 gap-8"
            variants={staggerContainer}
            initial="initial"
            whileInView="animate"
            viewport={{ once: true }}
          >
            {[
              { value: "95%", label: "Matching Accuracy", icon: Target },
              { value: "48H", label: "Time to Shortlist", icon: Clock },
              { value: "500+", label: "AEC Professionals", icon: Users },
              { value: "50+", label: "Partner Companies", icon: Building2 },
            ].map((stat, index) => (
              <motion.div 
                key={stat.label}
                className="text-center"
                variants={fadeInUp}
              >
                <div className="flex justify-center mb-2">
                  <stat.icon className="w-6 h-6 text-primary" />
                </div>
                <div className="text-3xl md:text-4xl font-bold text-foreground mb-1">{stat.value}</div>
                <div className="text-sm text-muted-foreground">{stat.label}</div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Product Features Snapshots */}
      <section className="py-20 md:py-28 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div 
            className="text-center mb-16"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-full mb-4">
              <Zap className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium text-primary">Platform Features</span>
            </div>
            <h2 className="text-3xl md:text-5xl font-bold text-foreground mb-4">
              Your Complete Talent Ecosystem
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Everything you need to build, verify, and match AEC talent under one intelligent platform.
            </p>
          </motion.div>

          {/* Feature Cards Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {/* Career Digital Twin Card */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
            >
              <Card className="group h-full border-border hover:border-primary/50 transition-all duration-300 hover:shadow-xl hover:shadow-primary/5 overflow-hidden">
                <div className="h-48 bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center relative overflow-hidden">
                  <div className="absolute inset-0 bg-[linear-gradient(45deg,transparent_25%,rgba(20,184,166,0.1)_50%,transparent_75%)] bg-[length:250%_250%] group-hover:animate-shimmer" />
                  <div className="relative">
                    <div className="w-20 h-24 bg-white rounded-lg shadow-lg p-3 transform -rotate-6 group-hover:rotate-0 transition-transform">
                      <div className="w-full h-2 bg-primary/30 rounded mb-2" />
                      <div className="w-3/4 h-2 bg-primary/20 rounded mb-2" />
                      <div className="w-1/2 h-2 bg-primary/10 rounded mb-3" />
                      <div className="w-8 h-8 bg-primary/20 rounded-full mx-auto" />
                    </div>
                    <div className="absolute -right-4 -bottom-2 w-16 h-20 bg-white/80 rounded-lg shadow p-2 transform rotate-12 group-hover:rotate-6 transition-transform">
                      <Brain className="w-full h-full text-primary/50" />
                    </div>
                  </div>
                </div>
                <CardContent className="p-6">
                  <h3 className="text-xl font-semibold mb-3 text-foreground flex items-center gap-2">
                    <UserCircle className="w-5 h-5 text-primary" />
                    Career Digital Twin
                  </h3>
                  <p className="text-muted-foreground mb-4">
                    AI-powered profile creation from CV parsing. Extracts skills, experience, and creates your comprehensive digital identity.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <span className="px-2 py-1 bg-primary/10 text-primary text-xs rounded-full">AI Parsing</span>
                    <span className="px-2 py-1 bg-primary/10 text-primary text-xs rounded-full">15+ Data Points</span>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Skill Verification Card */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
            >
              <Card className="group h-full border-border hover:border-primary/50 transition-all duration-300 hover:shadow-xl hover:shadow-primary/5 overflow-hidden">
                <div className="h-48 bg-gradient-to-br from-teal-600/20 to-teal-400/5 flex items-center justify-center relative overflow-hidden">
                  <div className="absolute inset-0 bg-[linear-gradient(45deg,transparent_25%,rgba(20,184,166,0.1)_50%,transparent_75%)] bg-[length:250%_250%] group-hover:animate-shimmer" />
                  <div className="relative flex gap-3">
                    {[
                      { label: "Revit L1", score: 85, verified: true },
                      { label: "AutoCAD", score: 92, verified: true },
                    ].map((skill, i) => (
                      <div key={skill.label} className={`bg-white rounded-lg shadow-lg p-3 transform ${i === 0 ? '-translate-y-2' : 'translate-y-2'} group-hover:translate-y-0 transition-transform`}>
                        <div className="text-xs font-medium text-foreground mb-1">{skill.label}</div>
                        <div className="flex items-center gap-1">
                          <div className="w-16 h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div className="h-full bg-primary rounded-full" style={{ width: `${skill.score}%` }} />
                          </div>
                          <CheckCircle2 className="w-3 h-3 text-green-500" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <CardContent className="p-6">
                  <h3 className="text-xl font-semibold mb-3 text-foreground flex items-center gap-2">
                    <Shield className="w-5 h-5 text-primary" />
                    Skill Verification
                  </h3>
                  <p className="text-muted-foreground mb-4">
                    Practical assessments for AEC tools like Revit. 90-minute timed evaluations with real project files.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <span className="px-2 py-1 bg-primary/10 text-primary text-xs rounded-full">Timed Tests</span>
                    <span className="px-2 py-1 bg-primary/10 text-primary text-xs rounded-full">Verified Badge</span>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Cultural Fit Card */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.3 }}
            >
              <Card className="group h-full border-border hover:border-primary/50 transition-all duration-300 hover:shadow-xl hover:shadow-primary/5 overflow-hidden">
                <div className="h-48 bg-gradient-to-br from-purple-500/20 to-primary/5 flex items-center justify-center relative overflow-hidden">
                  <div className="absolute inset-0 bg-[linear-gradient(45deg,transparent_25%,rgba(20,184,166,0.1)_50%,transparent_75%)] bg-[length:250%_250%] group-hover:animate-shimmer" />
                  <div className="relative">
                    <div className="flex items-center gap-2">
                      {["Innovator", "Collaborator", "Analyst"].map((type, i) => (
                        <div 
                          key={type}
                          className={`px-3 py-2 bg-white rounded-full shadow-lg text-xs font-medium transform ${
                            i === 1 ? 'scale-110 bg-primary text-white' : 'text-foreground'
                          } group-hover:scale-100 transition-transform`}
                        >
                          {type}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <CardContent className="p-6">
                  <h3 className="text-xl font-semibold mb-3 text-foreground flex items-center gap-2">
                    <Users className="w-5 h-5 text-primary" />
                    Cultural Fit Analysis
                  </h3>
                  <p className="text-muted-foreground mb-4">
                    Advanced personality assessments mapped to work style archetypes for team compatibility.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <span className="px-2 py-1 bg-primary/10 text-primary text-xs rounded-full">6 Archetypes</span>
                    <span className="px-2 py-1 bg-primary/10 text-primary text-xs rounded-full">Team Match</span>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* AI Matching Card */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.4 }}
            >
              <Card className="group h-full border-border hover:border-primary/50 transition-all duration-300 hover:shadow-xl hover:shadow-primary/5 overflow-hidden">
                <div className="h-48 bg-gradient-to-br from-blue-500/20 to-primary/5 flex items-center justify-center relative overflow-hidden">
                  <div className="absolute inset-0 bg-[linear-gradient(45deg,transparent_25%,rgba(20,184,166,0.1)_50%,transparent_75%)] bg-[length:250%_250%] group-hover:animate-shimmer" />
                  <div className="relative flex items-center gap-4">
                    <div className="w-14 h-14 bg-white rounded-full shadow-lg flex items-center justify-center">
                      <UserCircle className="w-8 h-8 text-primary" />
                    </div>
                    <div className="flex flex-col gap-1">
                      <div className="w-8 h-0.5 bg-primary/50 rounded animate-pulse" />
                      <div className="w-12 h-0.5 bg-primary/30 rounded animate-pulse" style={{ animationDelay: '0.2s' }} />
                      <div className="w-8 h-0.5 bg-primary/50 rounded animate-pulse" style={{ animationDelay: '0.4s' }} />
                    </div>
                    <div className="w-14 h-14 bg-white rounded-lg shadow-lg flex items-center justify-center">
                      <Building2 className="w-8 h-8 text-primary" />
                    </div>
                  </div>
                </div>
                <CardContent className="p-6">
                  <h3 className="text-xl font-semibold mb-3 text-foreground flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-primary" />
                    AI-Powered Matching
                  </h3>
                  <p className="text-muted-foreground mb-4">
                    Weighted scoring algorithm considering skills (35%), experience (30%), culture (25%), and goals (10%).
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <span className="px-2 py-1 bg-primary/10 text-primary text-xs rounded-full">Smart Algorithm</span>
                    <span className="px-2 py-1 bg-primary/10 text-primary text-xs rounded-full">95% Accuracy</span>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Activity Monitoring Card */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.5 }}
            >
              <Card className="group h-full border-border hover:border-primary/50 transition-all duration-300 hover:shadow-xl hover:shadow-primary/5 overflow-hidden">
                <div className="h-48 bg-gradient-to-br from-green-500/20 to-primary/5 flex items-center justify-center relative overflow-hidden">
                  <div className="absolute inset-0 bg-[linear-gradient(45deg,transparent_25%,rgba(20,184,166,0.1)_50%,transparent_75%)] bg-[length:250%_250%] group-hover:animate-shimmer" />
                  <div className="relative">
                    <div className="bg-white rounded-lg shadow-lg p-4 w-48">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-medium text-foreground">Activity Score</span>
                        <span className="text-lg font-bold text-primary">87</span>
                      </div>
                      <div className="flex gap-1 h-8 items-end">
                        {[40, 60, 45, 80, 65, 90, 75].map((h, i) => (
                          <div 
                            key={i} 
                            className="flex-1 bg-primary/20 rounded-t group-hover:bg-primary/40 transition-colors"
                            style={{ height: `${h}%` }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
                <CardContent className="p-6">
                  <h3 className="text-xl font-semibold mb-3 text-foreground flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-primary" />
                    Activity Insights
                  </h3>
                  <p className="text-muted-foreground mb-4">
                    Daily AI analysis of talent activity across connected platforms. Track engagement and growth.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <span className="px-2 py-1 bg-primary/10 text-primary text-xs rounded-full">Daily Analysis</span>
                    <span className="px-2 py-1 bg-primary/10 text-primary text-xs rounded-full">IoT Sensors</span>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Integration Hub Card */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.6 }}
            >
              <Card className="group h-full border-border hover:border-primary/50 transition-all duration-300 hover:shadow-xl hover:shadow-primary/5 overflow-hidden">
                <div className="h-48 bg-gradient-to-br from-orange-500/20 to-primary/5 flex items-center justify-center relative overflow-hidden">
                  <div className="absolute inset-0 bg-[linear-gradient(45deg,transparent_25%,rgba(20,184,166,0.1)_50%,transparent_75%)] bg-[length:250%_250%] group-hover:animate-shimmer" />
                  <div className="relative grid grid-cols-2 gap-3">
                    {[SiLinkedin, SiGithub, SiAutodesk, SiGooglecalendar].map((Icon, i) => (
                      <div 
                        key={i}
                        className="w-12 h-12 bg-white rounded-lg shadow-lg flex items-center justify-center group-hover:scale-110 transition-transform"
                        style={{ transitionDelay: `${i * 50}ms` }}
                      >
                        <Icon className="w-6 h-6 text-muted-foreground" />
                      </div>
                    ))}
                  </div>
                </div>
                <CardContent className="p-6">
                  <h3 className="text-xl font-semibold mb-3 text-foreground flex items-center gap-2">
                    <Link2 className="w-5 h-5 text-primary" />
                    Integration Hub
                  </h3>
                  <p className="text-muted-foreground mb-4">
                    Connect LinkedIn, GitHub, Autodesk, and more. Aggregate data for comprehensive profiles.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <span className="px-2 py-1 bg-primary/10 text-primary text-xs rounded-full">OAuth 2.0</span>
                    <span className="px-2 py-1 bg-primary/10 text-primary text-xs rounded-full">Auto Sync</span>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-20 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div 
            className="text-center mb-16"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              How It Works
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Get started in minutes, not days
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                step: "01",
                title: "Create Your Profile",
                description: "Upload your CV and let AI extract your skills, experience, and create your Career Digital Twin automatically.",
                icon: UserCircle
              },
              {
                step: "02", 
                title: "Verify Your Skills",
                description: "Complete practical assessments in your discipline. Earn verified badges that employers trust.",
                icon: Shield
              },
              {
                step: "03",
                title: "Get Matched",
                description: "Our AI matches you with opportunities based on skills, experience, and cultural fit.",
                icon: TrendingUp
              }
            ].map((item, index) => (
              <motion.div
                key={item.step}
                className="relative"
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.15 }}
              >
                <div className="text-center">
                  <div className="relative inline-flex items-center justify-center mb-6">
                    <div className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center">
                      <item.icon className="w-10 h-10 text-primary" />
                    </div>
                    <span className="absolute -top-2 -right-2 w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm font-bold">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="text-xl font-semibold mb-3 text-foreground">{item.title}</h3>
                  <p className="text-muted-foreground">{item.description}</p>
                </div>
                {index < 2 && (
                  <div className="hidden md:block absolute top-10 left-full w-full">
                    <ChevronRight className="w-8 h-8 text-primary/30 -ml-4" />
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Role Selection CTA Section */}
      <section className="py-20 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div 
            className="text-center mb-12"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              Ready to Transform Your Hiring?
            </h2>
            <p className="text-xl text-muted-foreground">
              Choose your path and get started today
            </p>
          </motion.div>

          <div className="flex flex-col md:flex-row gap-6 justify-center items-stretch max-w-4xl mx-auto">
            <motion.div
              className="flex-1"
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <Card className="h-full bg-gradient-to-br from-primary/5 to-background border-primary/20 hover:border-primary/50 transition-all hover:shadow-xl hover:shadow-primary/10">
                <CardContent className="p-8 text-center flex flex-col h-full">
                  <div className="mb-6 flex justify-center">
                    <div className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center">
                      <UserCircle className="w-10 h-10 text-primary" />
                    </div>
                  </div>
                  <h3 className="text-2xl font-semibold mb-4 text-foreground">I'm a Talent</h3>
                  <p className="text-muted-foreground mb-6 flex-grow">
                    Create your career digital twin, verify your skills, and get discovered by top AEC companies in the MENA region.
                  </p>
                  <ul className="text-left space-y-2 mb-6">
                    <li className="flex items-center gap-2 text-sm text-muted-foreground">
                      <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0" />
                      Free profile creation
                    </li>
                    <li className="flex items-center gap-2 text-sm text-muted-foreground">
                      <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0" />
                      AI-powered CV parsing
                    </li>
                    <li className="flex items-center gap-2 text-sm text-muted-foreground">
                      <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0" />
                      Skill verification badges
                    </li>
                  </ul>
                  <Button
                    onClick={() => onRoleSelect("talent")}
                    className="w-full bg-primary hover:bg-primary/90 text-primary-foreground rounded-full py-6 text-lg"
                    data-testid="button-talent-signup"
                  >
                    Get Started as Talent
                    <ArrowRight className="ml-2 w-5 h-5" />
                  </Button>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div
              className="flex-1"
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <Card className="h-full bg-gradient-to-br from-primary/5 to-background border-primary/20 hover:border-primary/50 transition-all hover:shadow-xl hover:shadow-primary/10">
                <CardContent className="p-8 text-center flex flex-col h-full">
                  <div className="mb-6 flex justify-center">
                    <div className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center">
                      <Building2 className="w-10 h-10 text-primary" />
                    </div>
                  </div>
                  <h3 className="text-2xl font-semibold mb-4 text-foreground">I'm an Employer</h3>
                  <p className="text-muted-foreground mb-6 flex-grow">
                    Find verified talent with proven skills and cultural fit for your AEC projects across the MENA region.
                  </p>
                  <ul className="text-left space-y-2 mb-6">
                    <li className="flex items-center gap-2 text-sm text-muted-foreground">
                      <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0" />
                      Pre-vetted candidates
                    </li>
                    <li className="flex items-center gap-2 text-sm text-muted-foreground">
                      <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0" />
                      AI-powered matching
                    </li>
                    <li className="flex items-center gap-2 text-sm text-muted-foreground">
                      <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0" />
                      Activity insights dashboard
                    </li>
                  </ul>
                  <Button
                    onClick={() => onRoleSelect("employer")}
                    className="w-full bg-primary hover:bg-primary/90 text-primary-foreground rounded-full py-6 text-lg"
                    data-testid="button-employer-signup"
                  >
                    Get Started as Employer
                    <ArrowRight className="ml-2 w-5 h-5" />
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Footer CTA */}
      <section className="py-16 bg-primary">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl md:text-4xl font-bold text-primary-foreground mb-4">
              Join the Future of AEC Hiring
            </h2>
            <p className="text-xl text-primary-foreground/80 mb-8">
              Start building your Career Digital Twin today
            </p>
            <Button
              onClick={() => onRoleSelect("talent")}
              size="lg"
              variant="secondary"
              className="bg-white text-primary hover:bg-white/90 px-10 py-6 text-lg rounded-full"
              data-testid="button-footer-cta"
            >
              Get Started Free
              <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
          </motion.div>
        </div>
      </section>

      {/* Footer with Legal Links */}
      <footer className="py-8 bg-muted/50 border-t border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="text-sm text-muted-foreground">
              © {new Date().getFullYear()} daleel.ai - All rights reserved
            </div>
            <nav className="flex items-center gap-4">
              <a 
                href="/privacy" 
                className="text-sm text-muted-foreground hover:text-primary transition-colors"
                data-testid="link-privacy-policy"
              >
                Privacy Policy
              </a>
              <span className="text-muted-foreground">|</span>
              <a 
                href="/terms" 
                className="text-sm text-muted-foreground hover:text-primary transition-colors"
                data-testid="link-terms-of-service"
              >
                Terms of Service
              </a>
            </nav>
          </div>
        </div>
      </footer>
    </div>
  );
}
