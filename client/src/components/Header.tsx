import { Button } from "@/components/ui/button";
import { LogOut, Settings, User, Brain, Target, Briefcase, ChevronDown, Shield, Sparkles, UserCircle, CheckCircle, Building2, Users } from "lucide-react";
import { Link, useLocation } from "wouter";
import daleel_logo_white from "@assets/white logo with tagline_1757544749495.png";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

interface HeaderProps {
  user: any;
  profile: any;
  onSignOut: () => void;
  onShowAuth: () => void;
}

export default function Header({ user, profile, onSignOut, onShowAuth }: HeaderProps) {
  const [location] = useLocation();

  const talentNavItems = [
    { path: "/", label: "Dashboard" },
    { path: "/talent/cdt-builder", label: "Digital Twin" },
    { path: "/talent/skill-verification", label: "Verify Skills" },
    { path: "/job-matches", label: "Job Matches" },
  ];

  const employerNavItems = [
    { path: "/employer/dashboard", label: "Dashboard" },
    { path: "/employer/job-posts", label: "Jobs" },
    { path: "/employer/ai-matches", label: "AI Matches" },
    { path: "/employer/pipeline", label: "Pipeline" },
  ];

  const publicNavItems = [
    { path: "/", label: "Home" },
    { path: "/about", label: "About" },
    { path: "/contact", label: "Contact" },
  ];

  const getNavItems = () => {
    if (!user) return publicNavItems;
    if (user.role === "talent") return talentNavItems;
    if (user.role === "employer") return employerNavItems;
    return publicNavItems;
  };

  const navItems = getNavItems();

  return (
    <header className="border-b border-border bg-card shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link href="/">
            <div className="flex items-center space-x-3 cursor-pointer">
              <img 
                src={daleel_logo_white} 
                alt="daleel.ai" 
                className="h-8 w-auto"
                data-testid="img-logo"
              />
            </div>
          </Link>
          
          <nav className="hidden md:flex space-x-8">
            {navItems.map((item) => (
              <Link key={item.path} href={item.path}>
                <span 
                  className={`font-medium transition cursor-pointer ${
                    location === item.path 
                      ? "text-teal-600" 
                      : "text-muted-foreground hover:text-teal-600"
                  }`}
                  data-testid={`nav-link-${item.label.toLowerCase().replace(/\s+/g, "-")}`}
                >
                  {item.label}
                </span>
              </Link>
            ))}
          </nav>
          
          <div className="flex items-center space-x-4">
            {user ? (
              <div className="flex items-center space-x-4">
                {user.role === "talent" && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm" className="gap-1" data-testid="button-more-menu">
                        More
                        <ChevronDown className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      <Link href="/career-twin">
                        <DropdownMenuItem className="cursor-pointer" data-testid="menu-career-twin">
                          <UserCircle className="h-4 w-4 mr-2" />
                          Legacy Career Twin
                        </DropdownMenuItem>
                      </Link>
                      <Link href="/talent/skill-assessment">
                        <DropdownMenuItem className="cursor-pointer" data-testid="menu-skill-assessment">
                          <CheckCircle className="h-4 w-4 mr-2" />
                          Legacy Skill Assessment
                        </DropdownMenuItem>
                      </Link>
                      <DropdownMenuSeparator />
                      <Link href="/talent/cultural-assessment">
                        <DropdownMenuItem className="cursor-pointer" data-testid="menu-cultural-assessment">
                          <Target className="h-4 w-4 mr-2" />
                          Cultural Assessment
                        </DropdownMenuItem>
                      </Link>
                      <Link href="/ai-insights">
                        <DropdownMenuItem className="cursor-pointer" data-testid="menu-ai-insights">
                          <Brain className="h-4 w-4 mr-2" />
                          AI Insights
                        </DropdownMenuItem>
                      </Link>
                      <DropdownMenuSeparator />
                      <Link href="/settings">
                        <DropdownMenuItem className="cursor-pointer" data-testid="menu-settings">
                          <Settings className="h-4 w-4 mr-2" />
                          Settings
                        </DropdownMenuItem>
                      </Link>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
                {user.role === "employer" && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm" className="gap-1" data-testid="button-more-menu">
                        More
                        <ChevronDown className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      <Link href="/employer/candidate-comparison">
                        <DropdownMenuItem className="cursor-pointer" data-testid="menu-candidate-comparison">
                          <User className="h-4 w-4 mr-2" />
                          Compare Candidates
                        </DropdownMenuItem>
                      </Link>
                      <DropdownMenuSeparator />
                      <Link href="/employer/settings">
                        <DropdownMenuItem className="cursor-pointer" data-testid="menu-settings">
                          <Settings className="h-4 w-4 mr-2" />
                          Settings
                        </DropdownMenuItem>
                      </Link>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
                <span className="text-sm text-muted-foreground" data-testid="text-user-email">
                  Welcome, {profile?.fullName?.split(' ')[0] || user.email.split('@')[0]}
                </span>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={onSignOut}
                  data-testid="button-logout"
                >
                  <LogOut className="h-4 w-4 mr-2" />
                  Logout
                </Button>
              </div>
            ) : (
              <div className="flex items-center space-x-4">
                <Button 
                  variant="ghost" 
                  onClick={onShowAuth}
                  data-testid="button-login"
                >
                  Login
                </Button>
                <Button 
                  onClick={onShowAuth}
                  data-testid="button-signup"
                  className="bg-teal-600 hover:bg-teal-700"
                >
                  Sign Up
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
