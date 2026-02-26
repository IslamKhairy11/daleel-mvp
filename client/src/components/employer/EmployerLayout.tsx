import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  Briefcase, 
  Kanban, 
  Settings, 
  Brain,
  LogOut,
  ChevronLeft,
  ChevronRight,
  BarChart3,
  Target
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { clearToken } from "@/lib/queryClient";
import { useQuery } from "@tanstack/react-query";

interface EmployerLayoutProps {
  children: React.ReactNode;
}

const mainNavItems = [
  { href: "/employer/campaigns", icon: Target, label: "Campaigns" },
  { href: "/employer/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/employer/job-posts", icon: Briefcase, label: "Job Posts" },
  { href: "/employer/ai-matches", icon: Brain, label: "AI Matches" },
  { href: "/employer/pipeline", icon: Kanban, label: "Pipeline" },
  { href: "/employer/candidate-comparison", icon: BarChart3, label: "Compare" },
];

const bottomNavItems = [
  { href: "/employer/settings", icon: Settings, label: "Settings" },
];

export default function EmployerLayout({ children }: EmployerLayoutProps) {
  const [location] = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  
  const { data: user } = useQuery({
    queryKey: ['/api/auth/me'],
  });

  return (
    <div className="flex h-screen bg-[#f8f9fb]">
      <aside 
        className={cn(
          "flex flex-col bg-[#1a1f2e] transition-all duration-300 relative",
          collapsed ? "w-[72px]" : "w-[260px]"
        )}
      >
        <div className={cn(
          "flex items-center h-16 px-4 border-b border-white/[0.06]",
          collapsed ? "justify-center" : "justify-between"
        )}>
          {!collapsed && (
            <Link href="/">
              <div className="flex items-center gap-2.5 cursor-pointer group">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-teal-400 to-emerald-500 flex items-center justify-center shadow-lg shadow-teal-500/20">
                  <span className="text-white font-bold text-sm">D</span>
                </div>
                <div>
                  <span className="text-[15px] font-semibold text-white tracking-tight" data-testid="logo-employer">
                    Daleel.ai
                  </span>
                  <span className="block text-[10px] text-slate-400 -mt-0.5 font-medium tracking-wide uppercase">Talent Engine</span>
                </div>
              </div>
            </Link>
          )}
          {collapsed && (
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-teal-400 to-emerald-500 flex items-center justify-center shadow-lg shadow-teal-500/20">
              <span className="text-white font-bold text-sm">D</span>
            </div>
          )}
        </div>

        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-3 top-[52px] w-6 h-6 rounded-full bg-[#1a1f2e] border-2 border-[#f8f9fb] shadow-md hover:bg-[#252b3d] text-slate-400 hover:text-white z-10"
          data-testid="button-toggle-sidebar"
        >
          {collapsed ? <ChevronRight className="h-3 w-3" /> : <ChevronLeft className="h-3 w-3" />}
        </Button>

        <nav className="flex-1 px-3 pt-6 overflow-y-auto">
          {!collapsed && (
            <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-[0.12em] px-3 mb-2">
              Workspace
            </p>
          )}
          <div className="space-y-0.5">
            {mainNavItems.map((item) => {
              const isActive = location === item.href || (item.href === "/employer/campaigns" && location.startsWith("/employer/campaigns/"));
              const tutorialId = 
                item.label === "Job Posts" ? "post-job" :
                item.label === "AI Matches" ? "ai-matches" :
                item.label === "Pipeline" ? "pipeline" : undefined;
              return (
                <Link key={item.href} href={item.href}>
                  <div
                    className={cn(
                      "flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer transition-all duration-150 group relative",
                      isActive 
                        ? "bg-gradient-to-r from-teal-500/15 to-teal-500/5 text-white" 
                        : "text-slate-400 hover:text-white hover:bg-white/[0.04]",
                      collapsed && "justify-center px-0"
                    )}
                    data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                    {...(tutorialId && { "data-tutorial": tutorialId })}
                  >
                    {isActive && (
                      <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 bg-teal-400 rounded-r-full" />
                    )}
                    <item.icon className={cn(
                      "h-[18px] w-[18px] flex-shrink-0 transition-colors",
                      isActive ? "text-teal-400" : "text-slate-500 group-hover:text-slate-300"
                    )} />
                    {!collapsed && (
                      <span className={cn(
                        "text-[13px] font-medium",
                        isActive && "text-white"
                      )}>{item.label}</span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>

          <div className="mt-6 pt-4 border-t border-white/[0.06]">
            {!collapsed && (
              <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-[0.12em] px-3 mb-2">
                System
              </p>
            )}
            <div className="space-y-0.5">
              {bottomNavItems.map((item) => {
                const isActive = location === item.href;
                return (
                  <Link key={item.href} href={item.href}>
                    <div
                      className={cn(
                        "flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer transition-all duration-150 group",
                        isActive 
                          ? "bg-white/[0.06] text-white" 
                          : "text-slate-400 hover:text-white hover:bg-white/[0.04]",
                        collapsed && "justify-center px-0"
                      )}
                      data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                    >
                      <item.icon className={cn(
                        "h-[18px] w-[18px] flex-shrink-0",
                        isActive ? "text-teal-400" : "text-slate-500 group-hover:text-slate-300"
                      )} />
                      {!collapsed && <span className="text-[13px] font-medium">{item.label}</span>}
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </nav>

        <div className={cn(
          "p-3 border-t border-white/[0.06]",
          collapsed && "flex justify-center"
        )}>
          <div className={cn(
            "flex items-center gap-3 p-2 rounded-lg",
            !collapsed && "bg-white/[0.04]"
          )}>
            <Avatar className="h-8 w-8 ring-2 ring-teal-500/20">
              <AvatarFallback className="bg-gradient-to-br from-teal-500 to-emerald-600 text-white text-xs font-semibold">
                {(user as any)?.email?.[0]?.toUpperCase() || 'E'}
              </AvatarFallback>
            </Avatar>
            {!collapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-medium text-white truncate">
                  {(user as any)?.email?.split('@')[0] || 'Employer'}
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  {(user as any)?.organization_name || 'Organization'}
                </p>
              </div>
            )}
          </div>
          {!collapsed && (
            <Button 
              variant="ghost" 
              className="w-full mt-2 text-slate-500 hover:text-white hover:bg-white/[0.04] h-8 text-xs"
              data-testid="button-logout"
              onClick={() => { clearToken(); window.location.href = "/login"; }}
            >
              <LogOut className="h-3.5 w-3.5 mr-2" />
              Sign Out
            </Button>
          )}
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
