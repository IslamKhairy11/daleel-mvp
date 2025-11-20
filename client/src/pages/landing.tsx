import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
                Beyond static resumes. Verify skills, assess culture fit, and find the perfect match
                in Architecture, Engineering & Construction.
              </p>

              {/* Role Selection Cards */}
              <div className="flex flex-col md:flex-row gap-6 justify-center items-center mt-12">
                <Card className="bg-background border-border max-w-sm w-full hover:border-primary transition-colors">
                  <CardContent className="p-8 text-center">
                    <div className="text-6xl mb-4">👨‍💼</div>
                    <h3 className="text-2xl font-semibold mb-4 text-foreground">I'm a Talent</h3>
                    <p className="text-muted-foreground mb-6">
                      Create your career digital twin, verify your skills, and get discovered by top
                      AEC companies.
                    </p>
                    <Button
                      onClick={() => onRoleSelect("talent")}
                      className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                      data-testid="button-talent-signup"
                    >
                      Get Started as Talent
                    </Button>
                  </CardContent>
                </Card>

                <Card className="bg-background border-border max-w-sm w-full hover:border-primary transition-colors">
                  <CardContent className="p-8 text-center">
                    <div className="text-6xl mb-4">🏢</div>
                    <h3 className="text-2xl font-semibold mb-4 text-foreground">I'm an Employer</h3>
                    <p className="text-muted-foreground mb-6">
                      Find verified talent with proven skills and cultural fit for your AEC projects.
                    </p>
                    <Button
                      onClick={() => onRoleSelect("employer")}
                      className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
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
            <Card className="text-center">
              <CardContent className="p-6">
                <div className="text-4xl mb-4">🎯</div>
                <h3 className="text-xl font-semibold mb-3">Skill Verification</h3>
                <p className="text-muted-foreground">
                  Real assessments like Revit Practical L1 with 90-minute timed evaluations
                </p>
              </CardContent>
            </Card>

            <Card className="text-center">
              <CardContent className="p-6">
                <div className="text-4xl mb-4">🧬</div>
                <h3 className="text-xl font-semibold mb-3">Cultural Fit</h3>
                <p className="text-muted-foreground">
                  Advanced personality assessment mapping to Innovator, Collaborator, or Analyst
                  archetypes
                </p>
              </CardContent>
            </Card>

            <Card className="text-center">
              <CardContent className="p-6">
                <div className="text-4xl mb-4">🤖</div>
                <h3 className="text-xl font-semibold mb-3">AI Matching</h3>
                <p className="text-muted-foreground">
                  Smart algorithms match talent based on verified skills, experience, and culture
                  fit
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}
