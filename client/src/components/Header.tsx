import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";
import { Link, useLocation } from "wouter";
import daleel_logo_white from "@assets/white logo with tagline_1757544749495.png";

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
    { path: "/talent/courses", label: "Courses" },
    { path: "/talent/matched-positions", label: "Matched Positions" },
    { path: "/talent/challenges", label: "Challenges" },
  ];

  const employerNavItems = [
    { path: "/employer/home", label: "Open Positions" },
    { path: "/employer/team", label: "Team" },
    { path: "/employer/talent-pool", label: "Talent Pool" },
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
                      ? "text-purple-600" 
                      : "text-muted-foreground hover:text-purple-600"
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
                  className="bg-purple-600 hover:bg-purple-700"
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
