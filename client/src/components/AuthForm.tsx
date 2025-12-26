import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { SiGoogle } from "react-icons/si";

interface AuthFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: any, profile: any) => void;
  initialRole?: "talent" | "employer";
}

export default function AuthForm({ isOpen, onClose, onSuccess, initialRole }: AuthFormProps) {
  const [isSignup, setIsSignup] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState<"talent" | "employer">(initialRole || "talent");
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const { toast } = useToast();

  const handleGoogleSignIn = async () => {
    setIsGoogleLoading(true);
    try {
      const response = await fetch("/api/oauth/google_auth/connect-public", {
        credentials: 'include',
      });
      const data = await response.json();
      
      if (data.authUrl) {
        window.location.href = data.authUrl;
      } else {
        throw new Error(data.message || "Failed to initiate Google sign-in");
      }
    } catch (error: any) {
      toast({
        title: "Google Sign-In Error",
        description: error.message || "Failed to connect with Google. Please try again.",
        variant: "destructive",
      });
      setIsGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (isSignup && password !== confirmPassword) {
      toast({
        title: "Error",
        description: "Passwords do not match",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    
    try {
      const endpoint = isSignup ? "/api/auth/signup" : "/api/auth/signin";
      const payload = isSignup ? { email, password, role } : { email, password };
      
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        credentials: 'include', // CRITICAL: Required for session cookies
      });
      
      // Handle duplicate email error on signup
      if (response.status === 409 && isSignup) {
        const errorData = await response.json();
        toast({
          title: "Email already registered",
          description: errorData.message || "This email is already in use. Please sign in instead.",
          variant: "destructive",
        });
        // Auto-switch to signin mode and keep email
        setIsSignup(false);
        setPassword(""); // Clear password for security
        setConfirmPassword(""); // Clear confirm password
        setIsLoading(false);
        return;
      }
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || errorData.error || "Authentication failed");
      }
      
      const data = await response.json();
      
      onSuccess(data.user, data.profile);
      onClose();
      
      // Reset form
      setEmail("");
      setPassword("");
      setConfirmPassword("");
      
      toast({
        title: "Success",
        description: isSignup ? "Account created successfully!" : "Welcome back!",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Authentication failed. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{isSignup ? "Create Account" : "Sign In"}</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          {isSignup && (
            <div className="space-y-2">
              <Label htmlFor="role">I am a:</Label>
              <div className="flex gap-4">
                <Button
                  type="button"
                  variant={role === "talent" ? "default" : "outline"}
                  onClick={() => setRole("talent")}
                  data-testid="button-select-talent"
                >
                  Talent
                </Button>
                <Button
                  type="button"
                  variant={role === "employer" ? "default" : "outline"}
                  onClick={() => setRole("employer")}
                  data-testid="button-select-employer"
                >
                  Employer
                </Button>
              </div>
            </div>
          )}
          
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              data-testid="input-email"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              data-testid="input-password"
            />
          </div>
          
          {isSignup && (
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm Password</Label>
              <Input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                data-testid="input-confirm-password"
              />
            </div>
          )}
          
          <Button type="submit" className="w-full" disabled={isLoading} data-testid="button-submit-auth">
            {isLoading ? "Loading..." : (isSignup ? "Create Account" : "Sign In")}
          </Button>
          
          <div className="relative my-4">
            <Separator />
            <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-background px-2 text-xs text-muted-foreground">
              or continue with
            </span>
          </div>
          
          <Button
            type="button"
            variant="outline"
            className="w-full flex items-center gap-2"
            onClick={handleGoogleSignIn}
            disabled={isGoogleLoading}
            data-testid="button-google-signin"
          >
            <SiGoogle className="h-4 w-4" />
            {isGoogleLoading ? "Connecting..." : "Continue with Google"}
          </Button>
          
          <Button
            type="button"
            variant="ghost"
            className="w-full"
            onClick={() => setIsSignup(!isSignup)}
            data-testid="button-toggle-auth"
          >
            {isSignup ? "Already have an account? Sign In" : "Don't have an account? Sign Up"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
