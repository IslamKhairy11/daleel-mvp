import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";
import daleel_logo_white from "@assets/white logo with tagline_1757544749495.png";

interface HeaderProps {
  user: any;
  onSignOut: () => void;
  onShowAuth: () => void;
}

export default function Header({ user, onSignOut, onShowAuth }: HeaderProps) {
  return (
    <header className="border-b border-border bg-card shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-3">
            <img 
              src={daleel_logo_white} 
              alt="daleel.ai" 
              className="h-8 w-auto"
              data-testid="img-logo"
            />
          </div>
          
          <nav className="hidden md:flex space-x-8">
            <a href="#" className="text-foreground hover:text-primary font-medium">Home</a>
            <a href="#" className="text-muted-foreground hover:text-primary">About</a>
            <a href="#" className="text-muted-foreground hover:text-primary">Contact</a>
          </nav>
          
          <div className="flex items-center space-x-4">
            {user ? (
              <div className="flex items-center space-x-4">
                <span className="text-sm text-muted-foreground" data-testid="text-user-email">
                  Welcome, {user.email}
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
