import { useState, useEffect } from "react";
import { useLocation, Link } from "wouter";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { setToken } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, ArrowLeft } from "lucide-react";
import { SiGoogle, SiLinkedin } from "react-icons/si";

const loginSchema = z.object({
  email: z.string().email("Valid email required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

const BLOCKED_EMAIL_DOMAINS = [
  "gmail.com", "googlemail.com", "yahoo.com", "yahoo.co.uk", "yahoo.fr", "yahoo.de",
  "outlook.com", "hotmail.com", "hotmail.co.uk", "live.com", "msn.com",
  "aol.com", "icloud.com", "me.com", "mac.com",
  "protonmail.com", "proton.me", "tutanota.com", "zoho.com",
  "mail.com", "yandex.com", "yandex.ru", "gmx.com", "gmx.de",
  "fastmail.com", "hushmail.com", "inbox.com",
  "qq.com", "163.com", "126.com", "sina.com",
  "rediffmail.com", "web.de", "t-online.de",
];

const registerSchema = z.object({
  name: z.string().min(2, "Name required"),
  email: z.string().email("Valid email required").refine(
    (email) => {
      const domain = email.toLowerCase().split("@")[1];
      return !BLOCKED_EMAIL_DOMAINS.includes(domain);
    },
    { message: "Please use your company email. Personal emails (Gmail, Outlook, Yahoo, etc.) are not allowed." }
  ),
  password: z.string().min(6, "Password must be at least 6 characters"),
  organization_name: z.string().min(2, "Organization name required"),
});

type LoginValues = z.infer<typeof loginSchema>;
type RegisterValues = z.infer<typeof registerSchema>;

export default function AuthPage({ mode = "login" }: { mode?: "login" | "register" }) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState(mode);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const oauthSuccess = params.get("oauth");
    const error = params.get("error");

    if (oauthSuccess === "success") {
      const cookies = document.cookie.split(";").map(c => c.trim());
      const tokenCookie = cookies.find(c => c.startsWith("daleel_oauth_token="));
      if (tokenCookie) {
        const token = tokenCookie.split("=").slice(1).join("=");
        setToken(token);
        document.cookie = "daleel_oauth_token=; max-age=0; path=/";
        window.history.replaceState({}, "", window.location.pathname);
        setLocation("/employer/dashboard");
      }
    }
    if (error) {
      const errorMessages: Record<string, string> = {
        google_auth_failed: "Google sign-in was cancelled or failed.",
        linkedin_auth_failed: "LinkedIn sign-in was cancelled or failed.",
        invalid_state: "Session expired. Please try signing in again.",
        google_token_failed: "Could not complete Google sign-in. Please check that the callback URL is registered.",
        linkedin_token_failed: "Could not complete LinkedIn sign-in. Please check that the callback URL is registered.",
        google_userinfo_failed: "Could not retrieve your Google profile.",
        linkedin_userinfo_failed: "Could not retrieve your LinkedIn profile.",
        no_email: "No email address found in your account.",
        google_exception: "An unexpected error occurred during Google sign-in.",
        linkedin_exception: "An unexpected error occurred during LinkedIn sign-in.",
        personal_email: "Please use your company email to register. Personal email providers (Gmail, Outlook, Yahoo, etc.) are not allowed for employer accounts.",
      };
      const desc = errorMessages[error] || "Could not sign in. Please try again.";
      toast({ title: "Authentication failed", description: desc, variant: "destructive" });
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);

  const loginForm = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const registerForm = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "", organization_name: "" },
  });

  const loginMutation = useMutation({
    mutationFn: async (data: LoginValues) => {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text);
      }
      return res.json();
    },
    onSuccess: (data) => {
      setToken(data.access_token);
      setLocation("/employer/dashboard");
    },
    onError: (e: Error) => {
      toast({ title: "Login failed", description: e.message, variant: "destructive" });
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (data: RegisterValues) => {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, role: "hiring_manager" }),
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text);
      }
      return res.json();
    },
    onSuccess: (data) => {
      setToken(data.access_token);
      setLocation("/employer/dashboard");
    },
    onError: (e: Error) => {
      toast({ title: "Registration failed", description: e.message, variant: "destructive" });
    },
  });

  return (
    <div className="min-h-screen bg-[#f8f9fb] flex items-center justify-center p-4 relative">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-teal-50/40 via-transparent to-transparent" />

      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-[420px] relative z-10"
      >
        <div className="text-center mb-6">
          <Link href="/">
            <div className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-teal-600 transition-colors cursor-pointer mb-5">
              <ArrowLeft className="w-3.5 h-3.5" /> Back to home
            </div>
          </Link>
          <div className="flex items-center justify-center gap-2.5 mb-1">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-teal-400 to-emerald-500 flex items-center justify-center shadow-sm">
              <span className="text-white font-bold text-base">D</span>
            </div>
            <span className="text-xl font-bold text-gray-900 tracking-tight">Daleel.ai</span>
          </div>
          <p className="text-xs text-gray-400 mt-1">AI-Powered Talent Justification Engine</p>
        </div>

        <Card className="border-0 shadow-lg shadow-gray-200/50">
          <CardContent className="p-6">
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "login" | "register")}>
              <TabsList className="w-full bg-gray-100/80 p-1 mb-5 rounded-lg">
                <TabsTrigger value="login" className="w-1/2 data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-md text-sm font-medium">
                  Sign In
                </TabsTrigger>
                <TabsTrigger value="register" className="w-1/2 data-[state=active]:bg-white data-[state=active]:shadow-sm rounded-md text-sm font-medium">
                  Register
                </TabsTrigger>
              </TabsList>

              <TabsContent value="login">
                <Form {...loginForm}>
                  <form onSubmit={loginForm.handleSubmit((d) => loginMutation.mutate(d))} className="space-y-4">
                    <FormField control={loginForm.control} name="email" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-gray-700 text-xs font-medium">Email</FormLabel>
                        <FormControl><Input {...field} type="email" placeholder="you@company.com" className="rounded-lg h-10 text-sm border-gray-200 focus:border-teal-400 focus:ring-teal-400/20" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={loginForm.control} name="password" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-gray-700 text-xs font-medium">Password</FormLabel>
                        <FormControl><Input {...field} type="password" placeholder="Enter password" className="rounded-lg h-10 text-sm border-gray-200 focus:border-teal-400 focus:ring-teal-400/20" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <Button type="submit" className="w-full bg-gray-900 hover:bg-gray-800 h-10 rounded-lg text-sm font-medium shadow-sm" disabled={loginMutation.isPending}>
                      {loginMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Sign In
                    </Button>
                  </form>
                </Form>
              </TabsContent>

              <TabsContent value="register">
                <Form {...registerForm}>
                  <form onSubmit={registerForm.handleSubmit((d) => registerMutation.mutate(d))} className="space-y-3.5">
                    <FormField control={registerForm.control} name="name" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-gray-700 text-xs font-medium">Full Name</FormLabel>
                        <FormControl><Input {...field} placeholder="Your name" className="rounded-lg h-10 text-sm border-gray-200 focus:border-teal-400 focus:ring-teal-400/20" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={registerForm.control} name="email" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-gray-700 text-xs font-medium">Work Email</FormLabel>
                        <FormControl><Input {...field} type="email" placeholder="you@company.com" className="rounded-lg h-10 text-sm border-gray-200 focus:border-teal-400 focus:ring-teal-400/20" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={registerForm.control} name="password" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-gray-700 text-xs font-medium">Password</FormLabel>
                        <FormControl><Input {...field} type="password" placeholder="Create password" className="rounded-lg h-10 text-sm border-gray-200 focus:border-teal-400 focus:ring-teal-400/20" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={registerForm.control} name="organization_name" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-gray-700 text-xs font-medium">Organization</FormLabel>
                        <FormControl><Input {...field} placeholder="Your company name" className="rounded-lg h-10 text-sm border-gray-200 focus:border-teal-400 focus:ring-teal-400/20" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <Button type="submit" className="w-full bg-gray-900 hover:bg-gray-800 h-10 rounded-lg text-sm font-medium shadow-sm" disabled={registerMutation.isPending}>
                      {registerMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Create Account
                    </Button>
                  </form>
                </Form>
              </TabsContent>
            </Tabs>

            <div className="relative my-5">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-gray-200" />
              </div>
              <div className="relative flex justify-center text-[10px] uppercase">
                <span className="bg-white px-3 text-gray-400 font-medium tracking-wider">Or continue with</span>
              </div>
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                className="w-1/2 h-10 rounded-lg border-gray-200 hover:bg-gray-50 hover:border-gray-300 text-sm"
                onClick={() => { window.location.href = "/api/auth/google"; }}
              >
                <SiGoogle className="w-3.5 h-3.5 mr-2 text-[#4285F4]" />
                Google
              </Button>
              <Button
                variant="outline"
                className="w-1/2 h-10 rounded-lg border-gray-200 hover:bg-gray-50 hover:border-gray-300 text-sm"
                onClick={() => { window.location.href = "/api/auth/linkedin"; }}
              >
                <SiLinkedin className="w-3.5 h-3.5 mr-2 text-[#0A66C2]" />
                LinkedIn
              </Button>
            </div>
          </CardContent>
        </Card>

        <p className="text-center text-[10px] text-gray-400 mt-4">
          By continuing, you agree to our <Link href="/terms"><span className="text-teal-600 hover:underline cursor-pointer">Terms</span></Link> and <Link href="/privacy"><span className="text-teal-600 hover:underline cursor-pointer">Privacy Policy</span></Link>
        </p>
      </motion.div>
    </div>
  );
}
