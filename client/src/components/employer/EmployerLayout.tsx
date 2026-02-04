import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  Briefcase, 
  Users, 
  Kanban, 
  Settings, 
  Brain,
  LogOut,
  ChevronLeft,
  ChevronRight,
  BarChart3,
  Sparkles,
  Building2,
  Target
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { useQuery } from "@tanstack/react-query";

interface EmployerLayoutProps {
  children: React.ReactNode;
}

const navItems = [
  { href: "/employer/daleely", icon: Sparkles, label: "Daleely AI", isSpecial: true },
  { href: "/employer/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/employer/edt-builder", icon: Building2, label: "Company Twin" },
  { href: "/employer/job-posts", icon: Briefcase, label: "Job Posts" },
  { href: "/employer/match-results", icon: Target, label: "Match Results" },
  { href: "/employer/ai-matches", icon: Brain, label: "AI Matches" },
  { href: "/employer/pipeline", icon: Kanban, label: "Pipeline" },
  { href: "/employer/candidate-comparison", icon: BarChart3, label: "Compare" },
];

const settingsItems = [
  { href: "/employer/settings", icon: Settings, label: "Settings" },
];

export default function EmployerLayout({ children }: EmployerLayoutProps) {
  const [location] = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  
  const { data: user } = useQuery({
    queryKey: ['/api/auth/me'],
  });

  return (
    <div className="flex h-screen bg-gray-50">
      <aside 
        className={cn(
          "flex flex-col bg-white border-r border-gray-200 transition-all duration-300",
          collapsed ? "w-16" : "w-64"
        )}
      >
        <div className="flex items-center justify-between p-4 border-b border-gray-100">
          {!collapsed && (
            <Link href="/">
              <span className="text-xl font-bold text-teal-600 cursor-pointer" data-testid="logo-employer">
                Daleel.ai
              </span>
            </Link>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setCollapsed(!collapsed)}
            className="ml-auto"
            data-testid="button-toggle-sidebar"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </Button>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          <div className="space-y-1">
            {navItems.map((item) => {
              const isActive = location === item.href;
              const tutorialId = 
                item.label === "Job Posts" ? "post-job" :
                item.label === "AI Matches" ? "ai-matches" :
                item.label === "Pipeline" ? "pipeline" : undefined;
              const isSpecial = (item as any).isSpecial;
              return (
                <Link key={item.href} href={item.href}>
                  <div
                    className={cn(
                      "flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-colors",
                      isSpecial && !isActive && "bg-gradient-to-r from-teal-50 to-emerald-50 text-teal-700 border border-teal-200",
                      isActive 
                        ? "bg-teal-600 text-white font-medium shadow-sm" 
                        : !isSpecial && "text-gray-600 hover:bg-gray-100 hover:text-gray-900",
                      isSpecial && !isActive && "hover:from-teal-100 hover:to-emerald-100"
                    )}
                    data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                    {...(tutorialId && { "data-tutorial": tutorialId })}
                  >
                    <item.icon className={cn("h-5 w-5 flex-shrink-0", isActive ? "text-white" : isSpecial ? "text-teal-600" : "")} />
                    {!collapsed && <span>{item.label}</span>}
                  </div>
                </Link>
              );
            })}
          </div>

          <Separator className="my-4" />

          <div className="space-y-1">
            {!collapsed && (
              <p className="text-xs font-medium text-gray-400 uppercase tracking-wider px-3 mb-2">
                Settings
              </p>
            )}
            {settingsItems.map((item) => {
              const isActive = location === item.href;
              return (
                <Link key={item.href} href={item.href}>
                  <div
                    className={cn(
                      "flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-colors",
                      isActive 
                        ? "bg-teal-50 text-teal-700 font-medium" 
                        : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                    )}
                    data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    <item.icon className={cn("h-5 w-5 flex-shrink-0", isActive && "text-teal-600")} />
                    {!collapsed && <span>{item.label}</span>}
                  </div>
                </Link>
              );
            })}
          </div>
        </nav>

        <div className="p-4 border-t border-gray-100">
          <div className={cn(
            "flex items-center gap-3",
            collapsed && "justify-center"
          )}>
            <Avatar className="h-9 w-9">
              <AvatarFallback className="bg-teal-100 text-teal-700">
                {(user as any)?.email?.[0]?.toUpperCase() || 'E'}
              </AvatarFallback>
            </Avatar>
            {!collapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {(user as any)?.email || 'Employer'}
                </p>
                <p className="text-xs text-gray-500">Employer Account</p>
              </div>
            )}
          </div>
          {!collapsed && (
            <Link href="/auth">
              <Button 
                variant="ghost" 
                className="w-full mt-3 text-gray-600 hover:text-gray-900"
                data-testid="button-logout"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Sign Out
              </Button>
            </Link>
          )}
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
