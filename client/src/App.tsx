import { useState, useEffect } from "react";
import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { UserCircle, Building2 } from "lucide-react";
import Header from "@/components/Header";
import { initAnalytics } from "@/lib/analytics";
import AuthForm from "@/components/AuthForm";
import { useToast } from "@/hooks/use-toast";
import { TutorialOverlay } from "@/components/TutorialOverlay";
import { useTutorial } from "@/hooks/use-tutorial";
import LandingPage from "@/pages/landing";
import About from "@/pages/about";
import Contact from "@/pages/contact";
import TalentDashboard from "@/pages/talent-dashboard";
import EmployerDashboard from "@/pages/employer-dashboard";
import Courses from "@/pages/courses";
import MatchedPositions from "@/pages/matched-positions";
import Challenges from "@/pages/challenges";
import EmployerHome from "@/pages/employer-home";
import TeamManagement from "@/pages/team-management";
import TalentPool from "@/pages/talent-pool";
import CareerTwinPage from "@/pages/career-twin";
import AIInsightsPage from "@/pages/ai-insights";
import JobMatchesPage from "@/pages/job-matches";
import CareerPlanPage from "@/pages/career-plan";
import SettingsPage from "@/pages/settings";
import NotFound from "@/pages/not-found";

import EmployerDashboardNew from "@/pages/employer/dashboard";
import EmployerJobPosts from "@/pages/employer/job-posts";
import EmployerAIMatches from "@/pages/employer/ai-matches";
import EmployerPipeline from "@/pages/employer/pipeline";
import EmployerInterviewAssistant from "@/pages/employer/interview-assistant";
import EmployerInsights from "@/pages/employer/insights";
import EmployerMessages from "@/pages/employer/messages";
import EmployerCompany from "@/pages/employer/company";
import EmployerTeam from "@/pages/employer/team";
import EmployerSettings from "@/pages/employer/settings";
import EmployerAnalytics from "@/pages/employer/analytics";
import EmployerCandidateComparison from "@/pages/employer/candidate-comparison";
import CulturalAssessment from "@/pages/talent/cultural-assessment";
import SkillVerificationPage from "@/pages/skill-verification";
import RoleVerificationPage from "@/pages/role-verification";
import AdminAnalytics from "@/pages/admin/analytics";
import PrivacyPolicy from "@/pages/privacy";
import TermsOfService from "@/pages/terms";
import PublicProfilePage from "@/pages/public-profile";

function Router() {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [showAuth, setShowAuth] = useState(false);
  const [authRole, setAuthRole] = useState<"talent" | "employer" | undefined>();
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [showGoogleRoleSelection, setShowGoogleRoleSelection] = useState(false);
  const [isCompletingGoogleSignup, setIsCompletingGoogleSignup] = useState(false);
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  
  const tutorial = useTutorial(user?.role || null);

  // Check if current route is admin
  const isAdminRoute = location.startsWith('/admin');

  // Initialize analytics on mount
  useEffect(() => {
    initAnalytics();
  }, []);

  // Handle Google signup flow - detect ?mode=google-signup
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const mode = urlParams.get("mode");
    const error = urlParams.get("error");
    
    if (error) {
      toast({
        title: "Authentication Error",
        description: error === "google_no_email" 
          ? "Could not get email from Google. Please try again."
          : "Authentication failed. Please try again.",
        variant: "destructive",
      });
      // Clear the URL params
      window.history.replaceState({}, "", "/");
    } else if (mode === "google-signup") {
      setShowGoogleRoleSelection(true);
      // Clear the URL params
      window.history.replaceState({}, "", "/");
    }
  }, []);

  const handleGoogleRoleSelect = async (role: "talent" | "employer") => {
    setIsCompletingGoogleSignup(true);
    try {
      const response = await fetch("/api/oauth/google_auth/complete-signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
        credentials: "include",
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to complete signup");
      }
      
      const data = await response.json();
      
      // Fetch full user and profile data
      const authResponse = await fetch("/api/auth/me", { credentials: "include" });
      if (authResponse.ok) {
        const authData = await authResponse.json();
        setUser(authData.user);
        setProfile(authData.profile);
      }
      
      setShowGoogleRoleSelection(false);
      toast({
        title: "Welcome to daleel.ai!",
        description: "Your account has been created successfully.",
      });
      
      // Redirect to appropriate page
      setLocation(data.redirectTo || (role === "employer" ? "/employer/dashboard" : "/career-twin"));
    } catch (error: any) {
      toast({
        title: "Signup Error",
        description: error.message || "Failed to complete signup. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsCompletingGoogleSignup(false);
    }
  };

  // Public routes that don't require authentication
  const publicRoutes = ['/', '/about', '/contact', '/privacy', '/terms'];

  // Check for existing session on mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch('/api/auth/me', {
          credentials: 'include'
        });
        
        if (response.ok) {
          const data = await response.json();
          setUser(data.user);
          setProfile(data.profile);
        } else {
          // No authenticated session - redirect to home if on a protected route
          if (!isAdminRoute && !publicRoutes.includes(location)) {
            setLocation('/');
          }
        }
      } catch (error) {
        console.error('Failed to check authentication:', error);
        // On error, redirect to home if on a protected route
        if (!isAdminRoute && !publicRoutes.includes(location)) {
          setLocation('/');
        }
      } finally {
        setIsCheckingAuth(false);
      }
    };

    checkAuth();
  }, []);

  const handleAuthSuccess = (userData: any, profileData: any) => {
    setUser(userData);
    setProfile(profileData);
    setShowAuth(false);
  };

  const handleSignOut = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include'
      });
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setUser(null);
      setProfile(null);
      setLocation('/');
    }
  };

  const handleRoleSelect = (role: "talent" | "employer") => {
    setAuthRole(role);
    setShowAuth(true);
  };

  const handleShowAuth = () => {
    setAuthRole(undefined);
    setShowAuth(true);
  };

  const handleProfileUpdate = (updatedProfile: any) => {
    setProfile(updatedProfile);
  };

  const getDashboardComponent = () => {
    if (!user || !profile) return <LandingPage onRoleSelect={handleRoleSelect} />;
    
    if (user.role === "talent") {
      return (
        <TalentDashboard 
          user={user} 
          profile={profile} 
          onProfileUpdate={handleProfileUpdate} 
        />
      );
    } else if (user.role === "employer") {
      return (
        <EmployerDashboard 
          user={user} 
          profile={profile} 
          onProfileUpdate={handleProfileUpdate} 
        />
      );
    }

    return <LandingPage onRoleSelect={handleRoleSelect} />;
  };

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {!isAdminRoute && (
        <Header 
          user={user} 
          profile={profile}
          onSignOut={handleSignOut} 
          onShowAuth={handleShowAuth} 
        />
      )}
      
      <main>
        <Switch>
          <Route path="/" component={() => getDashboardComponent()} />
          <Route path="/about" component={About} />
          <Route path="/contact" component={Contact} />
          <Route path="/privacy" component={PrivacyPolicy} />
          <Route path="/terms" component={TermsOfService} />
          <Route path="/p/:username" component={PublicProfilePage} />
          
          {/* Talent Routes */}
          <Route path="/talent/courses" component={Courses} />
          <Route path="/talent/matched-positions" component={MatchedPositions} />
          <Route path="/talent/challenges" component={Challenges} />
          <Route path="/talent/cultural-assessment" component={CulturalAssessment} />
          <Route path="/talent/skill-verification" component={() => <SkillVerificationPage user={user} profile={profile} />} />
          <Route path="/talent/role-verification" component={RoleVerificationPage} />
          <Route path="/career-twin" component={() => <CareerTwinPage user={user} profile={profile} />} />
          <Route path="/ai-insights" component={() => <AIInsightsPage user={user} profile={profile} />} />
          <Route path="/job-matches" component={() => <JobMatchesPage user={user} profile={profile} />} />
          <Route path="/career-plan" component={() => <CareerPlanPage user={user} profile={profile} />} />
          <Route path="/settings" component={() => <SettingsPage user={user} profile={profile} />} />
          
          {/* Employer Routes - New Dashboard */}
          <Route path="/employer/dashboard" component={EmployerDashboardNew} />
          <Route path="/employer/job-posts" component={EmployerJobPosts} />
          <Route path="/employer/ai-matches" component={EmployerAIMatches} />
          <Route path="/employer/pipeline" component={EmployerPipeline} />
          <Route path="/employer/interview-assistant" component={EmployerInterviewAssistant} />
          <Route path="/employer/insights" component={EmployerInsights} />
          <Route path="/employer/analytics" component={EmployerAnalytics} />
          <Route path="/employer/messages" component={EmployerMessages} />
          <Route path="/employer/company" component={EmployerCompany} />
          <Route path="/employer/team" component={EmployerTeam} />
          <Route path="/employer/settings" component={EmployerSettings} />
          <Route path="/employer/candidate-comparison" component={EmployerCandidateComparison} />
          
          {/* Legacy Employer Routes */}
          <Route path="/employer/home" component={EmployerHome} />
          <Route path="/employer/talent-pool" component={TalentPool} />
          
          {/* Admin Routes */}
          <Route path="/admin/analytics" component={AdminAnalytics} />
          
          <Route component={NotFound} />
        </Switch>
      </main>

      {!isAdminRoute && (
        <AuthForm
          isOpen={showAuth}
          onClose={() => setShowAuth(false)}
          onSuccess={handleAuthSuccess}
          initialRole={authRole}
        />
      )}

      {/* Google Role Selection Dialog */}
      <Dialog open={showGoogleRoleSelection} onOpenChange={setShowGoogleRoleSelection}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Complete Your Sign Up</DialogTitle>
            <DialogDescription>
              Choose how you want to use daleel.ai
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-4">
            <Button
              variant="outline"
              className="flex flex-col items-center gap-3 h-auto py-6 hover:border-primary hover:bg-primary/5"
              onClick={() => handleGoogleRoleSelect("talent")}
              disabled={isCompletingGoogleSignup}
              data-testid="button-google-select-talent"
            >
              <UserCircle className="h-10 w-10 text-primary" />
              <div className="text-center">
                <div className="font-semibold">I'm a Talent</div>
                <div className="text-xs text-muted-foreground">Find opportunities</div>
              </div>
            </Button>
            <Button
              variant="outline"
              className="flex flex-col items-center gap-3 h-auto py-6 hover:border-primary hover:bg-primary/5"
              onClick={() => handleGoogleRoleSelect("employer")}
              disabled={isCompletingGoogleSignup}
              data-testid="button-google-select-employer"
            >
              <Building2 className="h-10 w-10 text-primary" />
              <div className="text-center">
                <div className="font-semibold">I'm an Employer</div>
                <div className="text-xs text-muted-foreground">Hire talent</div>
              </div>
            </Button>
          </div>
          {isCompletingGoogleSignup && (
            <div className="text-center text-sm text-muted-foreground">
              Creating your account...
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Interactive Tutorial */}
      {user && tutorial.currentStep && (
        <TutorialOverlay
          isActive={tutorial.isActive}
          currentStep={tutorial.currentStep}
          currentStepIndex={tutorial.currentStepIndex}
          totalSteps={tutorial.totalSteps}
          progress={tutorial.progress}
          isFirstStep={tutorial.isFirstStep}
          isLastStep={tutorial.isLastStep}
          onNext={tutorial.nextStep}
          onPrev={tutorial.prevStep}
          onSkip={tutorial.skipTutorial}
          onComplete={tutorial.completeTutorial}
        />
      )}
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
