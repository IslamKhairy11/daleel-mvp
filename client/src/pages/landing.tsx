import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle2, ArrowRight, Shield, BarChart3, Brain, Users, FileText, Zap } from "lucide-react";
import daleelLogo from "@assets/daleel.ai_-_black_logo_1766957726297.png";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      <nav className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <img src={daleelLogo} alt="Daleel.ai" className="h-8" />
          <div className="flex items-center gap-3">
            <Link href="/login">
              <Button variant="ghost" className="text-teal-600">Sign In</Button>
            </Link>
            <Link href="/register">
              <Button className="bg-teal-600 hover:bg-teal-700">Get Started</Button>
            </Link>
          </div>
        </div>
      </nav>

      <section className="relative py-20 md:py-32 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-teal-50 via-white to-teal-50/30" />
        <div className="absolute top-20 left-10 w-72 h-72 bg-teal-100/50 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-teal-50 rounded-full blur-3xl" />
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-teal-50 rounded-full border border-teal-100 mb-8">
            <Shield className="w-4 h-4 text-teal-600" />
            <span className="text-sm font-medium text-teal-700">Verified Talent Justification Engine</span>
          </div>
          <h1 className="text-4xl md:text-6xl font-bold mb-6 text-gray-900 leading-tight">
            Hire with{" "}
            <span className="text-teal-600">Evidence,</span>
            <br />Not Intuition
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto mb-10 leading-relaxed">
            Daleel.ai parses CVs, scores candidates across 4 dimensions, and generates
            AI-powered justification reports so you can make defensible hiring decisions.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/register">
              <Button size="lg" className="bg-teal-600 hover:bg-teal-700 px-8 py-6 text-lg">
                Start Hiring Smarter
                <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </Link>
            <Link href="/apply">
              <Button size="lg" variant="outline" className="border-teal-200 text-teal-700 hover:bg-teal-50 px-8 py-6 text-lg">
                Apply as Candidate
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">How It Works</h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              From CV upload to justified hiring decision in three simple steps.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { icon: FileText, title: "Upload CV", desc: "Upload candidate CVs and our AI automatically parses education, experience, skills, and tools." },
              { icon: Brain, title: "AI Scoring", desc: "Candidates are scored across Technical, Cognitive, Behavioral, and Experience dimensions." },
              { icon: BarChart3, title: "Justification Report", desc: "Get a comprehensive report with evidence, recommendations, risk factors, and growth indicators." },
            ].map((step, i) => (
              <Card key={step.title} className="border-gray-100 hover:border-teal-200 transition-colors">
                <CardContent className="p-8 text-center">
                  <div className="w-14 h-14 bg-teal-50 rounded-xl flex items-center justify-center mx-auto mb-6">
                    <step.icon className="w-7 h-7 text-teal-600" />
                  </div>
                  <div className="text-sm font-medium text-teal-600 mb-2">Step {i + 1}</div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-3">{step.title}</h3>
                  <p className="text-gray-600">{step.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 bg-teal-50/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">Why Daleel.ai?</h2>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: Shield, title: "Evidence-Based", desc: "Every score is backed by parsed data from real CVs" },
              { icon: Zap, title: "Fast Evaluation", desc: "Score candidates in seconds, not days" },
              { icon: Users, title: "Team Alignment", desc: "Share justification reports with stakeholders" },
              { icon: CheckCircle2, title: "Defensible Decisions", desc: "Clear audit trail for every hiring decision" },
            ].map((f) => (
              <Card key={f.title} className="bg-white border-0 shadow-sm">
                <CardContent className="p-6">
                  <f.icon className="w-8 h-8 text-teal-600 mb-4" />
                  <h3 className="font-semibold text-gray-900 mb-2">{f.title}</h3>
                  <p className="text-sm text-gray-600">{f.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 bg-teal-600">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">Ready to transform your hiring?</h2>
          <p className="text-teal-100 text-lg mb-8">Join employers making data-driven talent decisions with AI-powered justification.</p>
          <Link href="/register">
            <Button size="lg" className="bg-white text-teal-700 hover:bg-teal-50 px-8 py-6 text-lg">
              Get Started Free
              <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
          </Link>
        </div>
      </section>

      <footer className="py-8 bg-gray-50 border-t">
        <div className="max-w-7xl mx-auto px-4 text-center text-sm text-gray-500">
          &copy; {new Date().getFullYear()} Daleel.ai. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
