import { useState } from "react";
import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Header from "@/components/Header";
import AuthForm from "@/components/AuthForm";
import LandingPage from "@/pages/landing";
import TalentDashboard from "@/pages/talent-dashboard";
import EmployerDashboard from "@/pages/employer-dashboard";
import NotFound from "@/pages/not-found";

function Router() {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [showAuth, setShowAuth] = useState(false);
  const [authRole, setAuthRole] = useState<"talent" | "employer" | undefined>();

  const handleAuthSuccess = (userData: any, profileData: any) => {
    setUser(userData);
    setProfile(profileData);
    setShowAuth(false);
  };

  const handleSignOut = () => {
    setUser(null);
    setProfile(null);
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

  return (
    <div className="min-h-screen bg-background">
      <Header 
        user={user} 
        onSignOut={handleSignOut} 
        onShowAuth={handleShowAuth} 
      />
      
      <main>
        <Switch>
          <Route path="/" component={() => getDashboardComponent()} />
          <Route component={NotFound} />
        </Switch>
      </main>

      <AuthForm
        isOpen={showAuth}
        onClose={() => setShowAuth(false)}
        onSuccess={handleAuthSuccess}
        initialRole={authRole}
      />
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
