import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import LandingPage from "@/pages/landing";
import AuthPage from "@/pages/auth";
import EmployerDashboard from "@/pages/employer-dashboard-new";
import CandidateDetail from "@/pages/candidate-detail";
import PublicApply from "@/pages/public-apply";
import ReferralApply from "@/pages/referral-apply";
import AssessmentPage from "@/pages/assessment";
import ProfileReview from "@/pages/profile-review";
import CandidateResults from "@/pages/candidate-results";
import JoinTeam from "@/pages/join-team";
import CampaignDetailPage from "@/pages/campaign-detail";
import TalentPool from "@/pages/talent-pool";
import AdminAnalyticsPage from "@/pages/admin/analytics";
import VerifyBadge from "@/pages/verify-badge";

function ProtectedRoute({ component: Component }: { component: () => JSX.Element }) {
  const token = localStorage.getItem("daleel_token");
  if (!token) {
    return <Redirect to="/login" />;
  }
  return <Component />;
}

function Router() {
  return (
    <div className="min-h-screen bg-background">
      <Switch>
        <Route path="/" component={LandingPage} />
        <Route path="/login">{() => <AuthPage mode="login" />}</Route>
        <Route path="/register">{() => <AuthPage mode="register" />}</Route>
        <Route path="/apply" component={PublicApply} />
        <Route path="/refer/:token" component={ReferralApply} />
        <Route path="/profile-review/:candidateId" component={ProfileReview} />
        <Route path="/assessment/:candidateId" component={AssessmentPage} />
        <Route path="/results/:candidateId" component={CandidateResults} />
        <Route path="/join/:token" component={JoinTeam} />
        <Route path="/employer/dashboard">{() => <ProtectedRoute component={EmployerDashboard} />}</Route>
        <Route path="/employer/campaigns/:id">{() => <ProtectedRoute component={CampaignDetailPage} />}</Route>
        <Route path="/employer/candidates/:id">{() => <ProtectedRoute component={CandidateDetail} />}</Route>
        <Route path="/employer/pool">{() => <ProtectedRoute component={TalentPool} />}</Route>
        <Route path="/verify/:token" component={VerifyBadge} />
        <Route path="/admin/analytics" component={AdminAnalyticsPage} />
        <Route component={NotFound} />
      </Switch>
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
