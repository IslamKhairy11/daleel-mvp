import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { UserCircle, Building2, Target, Users, Sparkles, CheckCircle2 } from "lucide-react";
import daleel_logo_white from "@assets/white logo with tagline_1757544749495.png";

interface LandingPageProps {
  onRoleSelect: (role: "talent" | "employer") => void;
}

export default function LandingPage({ onRoleSelect }: LandingPageProps) {
  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="py-20 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Rounded rectangular container with light grey background */}
          <div className="bg-muted/50 rounded-3xl px-8 py-16 md:px-16 md:py-20">
            <div className="text-center">
              <h1 className="text-4xl md:text-6xl font-bold mb-6 text-foreground">
                Revolutionize AEC Hiring with{" "}
                <span className="text-primary">Career Digital Twins</span>
              </h1>
              <p className="text-xl md:text-2xl mb-12 text-muted-foreground max-w-3xl mx-auto">
                Beyond static resumes. Verify skills, assess culture fit, and find the perfect match for your team.
              </p>

              {/* Role Selection Cards */}
              <div className="flex flex-col md:flex-row gap-6 justify-center items-stretch mt-12">
                <Card className="bg-background border-border max-w-sm w-full hover:border-primary transition-colors">
                  <CardContent className="p-8 text-center flex flex-col h-full">
                    <div className="mb-4 flex justify-center">
                      <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                        <UserCircle className="w-8 h-8 text-primary" />
                      </div>
                    </div>
                    <h3 className="text-2xl font-semibold mb-4 text-foreground">I'm a Talent</h3>
                    <p className="text-muted-foreground mb-6 flex-grow">
                      Create your career digital twin, verify your skills, and get discovered by top
                      AEC companies.
                    </p>
                    <Button
                      onClick={() => onRoleSelect("talent")}
                      className="w-full bg-primary hover:bg-primary/90 text-primary-foreground rounded-full"
                      data-testid="button-talent-signup"
                    >
                      Get Started as Talent
                    </Button>
                  </CardContent>
                </Card>

                <Card className="bg-background border-border max-w-sm w-full hover:border-primary transition-colors">
                  <CardContent className="p-8 text-center flex flex-col h-full">
                    <div className="mb-4 flex justify-center">
                      <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                        <Building2 className="w-8 h-8 text-primary" />
                      </div>
                    </div>
                    <h3 className="text-2xl font-semibold mb-4 text-foreground">I'm an Employer</h3>
                    <p className="text-muted-foreground mb-6 flex-grow">
                      Find verified talent with proven skills and cultural fit for your AEC projects.
                    </p>
                    <Button
                      onClick={() => onRoleSelect("employer")}
                      className="w-full bg-primary hover:bg-primary/90 text-primary-foreground rounded-full"
                      data-testid="button-employer-signup"
                    >
                      Get Started as Employer
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              Why Choose daleel.ai?
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Advanced AI-powered matching with verified skills and cultural fit assessment
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <Card className="border-border hover:border-primary transition-colors">
              <CardContent className="p-8">
                <div className="mb-6 flex justify-start">
                  <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center">
                    <Target className="w-7 h-7 text-primary" />
                  </div>
                </div>
                <h3 className="text-xl font-semibold mb-4 text-foreground">Skill Verification</h3>
                <ul className="space-y-3 text-left">
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                    <span className="text-muted-foreground">Real practical assessments like Revit L1</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                    <span className="text-muted-foreground">90-minute timed evaluations</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                    <span className="text-muted-foreground">Portfolio file submissions (.rvt, .rfa)</span>
                  </li>
                </ul>
              </CardContent>
            </Card>

            <Card className="border-border hover:border-primary transition-colors">
              <CardContent className="p-8">
                <div className="mb-6 flex justify-start">
                  <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center">
                    <Users className="w-7 h-7 text-primary" />
                  </div>
                </div>
                <h3 className="text-xl font-semibold mb-4 text-foreground">Cultural Fit Analysis</h3>
                <ul className="space-y-3 text-left">
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                    <span className="text-muted-foreground">Advanced personality assessments</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                    <span className="text-muted-foreground">Mapped to work style archetypes</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                    <span className="text-muted-foreground">Innovator, Collaborator, or Analyst profiles</span>
                  </li>
                </ul>
              </CardContent>
            </Card>

            <Card className="border-border hover:border-primary transition-colors">
              <CardContent className="p-8">
                <div className="mb-6 flex justify-start">
                  <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center">
                    <Sparkles className="w-7 h-7 text-primary" />
                  </div>
                </div>
                <h3 className="text-xl font-semibold mb-4 text-foreground">AI-Powered Matching</h3>
                <ul className="space-y-3 text-left">
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                    <span className="text-muted-foreground">Smart algorithms for perfect matches</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                    <span className="text-muted-foreground">Based on verified skills & experience</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                    <span className="text-muted-foreground">Cultural compatibility scoring</span>
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}
