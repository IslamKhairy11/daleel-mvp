import { Building2, Target, Award, Users } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function About() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-purple-50">
      <div className="container mx-auto px-4 py-16 max-w-6xl">
        <div className="text-center mb-16">
          <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-purple-600 to-purple-800 bg-clip-text text-transparent">
            Beyond Resumes... into the Future
          </h1>
          <p className="text-xl text-gray-600">
            The Future of AEC Hiring in MENA
          </p>
        </div>

        <section className="mb-16">
          <h2 className="text-3xl font-bold mb-8 text-center">The Problem</h2>
          <div className="grid md:grid-cols-3 gap-6">
            <Card data-testid="card-problem-matching">
              <CardHeader>
                <Target className="w-12 h-12 text-purple-600 mb-2" />
                <CardTitle>Matching Efficiency</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-gray-600">
                  <li>• Decisions based on unreliable, unverified CVs</li>
                  <li>• Limited candidate pool visibility</li>
                  <li>• Inefficient screening processes</li>
                </ul>
              </CardContent>
            </Card>

            <Card data-testid="card-problem-verification">
              <CardHeader>
                <Award className="w-12 h-12 text-purple-600 mb-2" />
                <CardTitle>Skill Verification</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-gray-600">
                  <li>• Lack of standardized assessment</li>
                  <li>• Limited practical skill validation</li>
                  <li>• Poor understanding of technical requirements</li>
                </ul>
              </CardContent>
            </Card>

            <Card data-testid="card-problem-specificity">
              <CardHeader>
                <Building2 className="w-12 h-12 text-purple-600 mb-2" />
                <CardTitle>Industry Specificity</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-gray-600">
                  <li>• Generic platforms lack AEC focus</li>
                  <li>• Poor mapping of industry workflows and tech</li>
                  <li>• Deep misunderstanding of real-world technical roles</li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </section>

        <section className="mb-16">
          <h2 className="text-3xl font-bold mb-8 text-center">Our Solution</h2>
          <div className="grid md:grid-cols-3 gap-6">
            <Card className="bg-purple-50 border-purple-200" data-testid="card-solution-digital-twin">
              <CardHeader>
                <CardTitle className="text-purple-700">Validated "Digital Twin Career Profile"</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700">
                  Dynamic candidate profiles that evolve with their career, providing a comprehensive view beyond resumes.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-purple-50 border-purple-200" data-testid="card-solution-ai-matching">
              <CardHeader>
                <CardTitle className="text-purple-700">AI-Driven Matching</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700">
                  Talent matching algorithms for roles based on nuanced skills, experience, and cultural fit, that predict long-term success.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-purple-50 border-purple-200" data-testid="card-solution-verification">
              <CardHeader>
                <CardTitle className="text-purple-700">Skill Verification</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700">
                  Technical and personal assessments that validate the quality of candidates for specific roles.
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        <section className="mb-16 bg-white rounded-lg shadow-lg p-8">
          <h2 className="text-3xl font-bold mb-8 text-center">Target Market</h2>
          <div className="grid md:grid-cols-2 gap-8">
            <div>
              <h3 className="text-xl font-semibold mb-4 text-purple-700">Focus Areas</h3>
              <ul className="space-y-2 text-gray-700">
                <li>• AEC firms in UAE, KSA, and Egypt</li>
                <li>• Mid-sized companies seeking digital transformation</li>
                <li>• Early adopters: digitally forward, talent-hungry firms</li>
              </ul>
            </div>
            <div>
              <h3 className="text-xl font-semibold mb-4 text-purple-700">Market Size</h3>
              <ul className="space-y-2 text-gray-700">
                <li>• TAM: $8.2 - $12.5 Billion</li>
                <li>• SAM: $420 - $630 Million</li>
                <li>• SOM (3-5 years): $2.1 - $6.3 Million</li>
              </ul>
            </div>
          </div>
        </section>

        <section className="mb-16">
          <h2 className="text-3xl font-bold mb-8 text-center">Meet the Founder</h2>
          <Card className="max-w-2xl mx-auto" data-testid="card-founder">
            <CardHeader className="text-center">
              <Users className="w-16 h-16 text-purple-600 mx-auto mb-4" />
              <CardTitle className="text-2xl">Islam El Zaghal</CardTitle>
              <CardDescription className="text-lg">CEO & Founder</CardDescription>
            </CardHeader>
            <CardContent className="text-center">
              <p className="text-gray-700 mb-4">Mechanical BIM Engineer, Contech Founder</p>
              <div className="grid md:grid-cols-2 gap-4 mt-6">
                <div className="bg-purple-50 rounded-lg p-4">
                  <p className="text-3xl font-bold text-purple-700">+1000</p>
                  <p className="text-sm text-gray-600">Professionals Mentored</p>
                </div>
                <div className="bg-purple-50 rounded-lg p-4">
                  <p className="text-lg font-semibold text-purple-700">Startup Mentor</p>
                  <p className="text-sm text-gray-600">Ecosystem Contributor</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        <section className="text-center bg-gradient-to-r from-purple-600 to-purple-800 text-white rounded-lg p-12">
          <h2 className="text-3xl font-bold mb-4">Ready to Transform AEC Hiring?</h2>
          <p className="text-xl mb-8">Together, we can transform industries, empower businesses, and create a lasting impact.</p>
          <a 
            href="/"
            className="inline-block bg-white text-purple-700 px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition"
            data-testid="button-get-started"
          >
            Get Started Today
          </a>
        </section>
      </div>
    </div>
  );
}
