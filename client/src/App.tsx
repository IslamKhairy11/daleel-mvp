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
import EmployerSettings from "@/pages/employer/settings";
import EmployerCandidateComparison from "@/pages/employer/candidate-comparison";
import EmployerDaleely from "@/pages/employer/daleely";
import EDTBuilder from "@/pages/employer/edt-builder";
import MatchResults from "@/pages/employer/match-results";
import CampaignsPage from "@/pages/employer/campaigns";
import CampaignDetailPage from "@/pages/employer/campaign-detail";
import CulturalAssessment from "@/pages/talent/cultural-assessment";
import RoleVerificationPage from "@/pages/role-verification";
import AISkillAssessment from "./pages/talent/ai-skill-assessment";
import CDTBuilder from "@/pages/talent/cdt-builder";
import SkillVerification from "@/pages/talent/skill-verification";
import IntakePage from "@/pages/intake";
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

  const isAdminRoute = location.startsWith('/admin');

  useEffect(() => {
    initAnalytics();
  }, []);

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
      window.history.replaceState({}, "", "/");
    } else if (mode === "google-signup") {
      setShowGoogleRoleSelection(true);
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

  const publicRoutes = ['/', '/about', '/contact', '/privacy', '/terms'];
  const isIntakeRoute = location.startsWith('/apply/');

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
          if (!isAdminRoute && !isIntakeRoute && !publicRoutes.includes(location)) {
            setLocation('/');
          }
        }
      } catch (error) {
        console.error('Failed to check authentication:', error);
        if (!isAdminRoute && !isIntakeRoute && !publicRoutes.includes(location)) {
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
      {!isAdminRoute && !isIntakeRoute && (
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
          <Route path="/apply/:slug" component={IntakePage} />
          
          {/* Talent Routes - Streamlined */}
          <Route path="/talent/cultural-assessment" component={CulturalAssessment} />
          <Route path="/talent/role-verification" component={RoleVerificationPage} />
          <Route path="/talent/skill-assessment" component={AISkillAssessment} />
          <Route path="/talent/cdt-builder" component={CDTBuilder} />
          <Route path="/talent/skill-verification" component={SkillVerification} />
          <Route path="/career-twin" component={() => <CareerTwinPage user={user} profile={profile} />} />
          <Route path="/ai-insights" component={() => <AIInsightsPage user={user} profile={profile} />} />
          <Route path="/job-matches" component={() => <JobMatchesPage user={user} profile={profile} />} />
          <Route path="/career-plan" component={() => <CareerPlanPage user={user} profile={profile} />} />
          <Route path="/settings" component={() => <SettingsPage user={user} profile={profile} />} />
          
          {/* Employer Routes */}
          <Route path="/employer/campaigns" component={CampaignsPage} />
          <Route path="/employer/campaigns/:id" component={CampaignDetailPage} />
          <Route path="/employer/daleely" component={EmployerDaleely} />
          <Route path="/employer/dashboard" component={EmployerDashboardNew} />
          <Route path="/employer/job-posts" component={EmployerJobPosts} />
          <Route path="/employer/ai-matches" component={EmployerAIMatches} />
          <Route path="/employer/pipeline" component={EmployerPipeline} />
          <Route path="/employer/settings" component={EmployerSettings} />
          <Route path="/employer/candidate-comparison" component={EmployerCandidateComparison} />
          <Route path="/employer/edt-builder" component={EDTBuilder} />
          <Route path="/employer/match-results" component={MatchResults} />
          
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
