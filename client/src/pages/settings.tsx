import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { 
  ArrowLeft, Loader2, Settings as SettingsIcon, User, Bell, Shield, 
  Link as LinkIcon, Github, Linkedin, Building, Calendar, BookOpen,
  CheckCircle2, Circle, AlertTriangle, RefreshCw, ExternalLink,
  Mail, Globe, Eye, EyeOff, Trash2
} from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface SettingsPageProps {
  user: any;
  profile: any;
}

export default function SettingsPage({ user, profile }: SettingsPageProps) {
  const { toast } = useToast();
  const [notificationSettings, setNotificationSettings] = useState({
    emailAlerts: true,
    jobMatches: true,
    profileViews: false,
    weeklyDigest: true,
  });

  const [privacySettings, setPrivacySettings] = useState({
    profileVisible: true,
    showEmail: false,
    showPhone: false,
    allowMessages: true,
  });

  const { data: statusData, isLoading } = useQuery<any>({
    queryKey: [`/api/digital-twin/${profile?.id}/status`],
    enabled: !!profile?.id,
  });

  const syncMutation = useMutation({
    mutationFn: async (source: string) => {
      const endpoints: Record<string, string> = {
        linkedin: '/api/sync/linkedin',
        github: '/api/sync/github',
        autodesk: '/api/sync/autodesk',
        google_calendar: '/api/sync/google-calendar',
        coursera: '/api/sync/learning',
      };
      const response = await apiRequest("POST", endpoints[source], {
        userId: user?.id,
        accessToken: "mock_token",
      });
      return response.json();
    },
    onSuccess: (data, source) => {
      toast({
        title: "Sync started",
        description: `Started syncing data from ${source}`,
      });
      queryClient.invalidateQueries({ queryKey: [`/api/digital-twin/${profile?.id}/status`] });
    },
    onError: (error) => {
      toast({
        title: "Sync failed",
        description: "Failed to start data sync. Please try again.",
        variant: "destructive",
      });
    },
  });

  const integrations = [
    {
      id: "linkedin",
      name: "LinkedIn",
      description: "Import experience, education, and endorsements",
      icon: Linkedin,
      color: "text-blue-600",
    },
    {
      id: "github",
      name: "GitHub",
      description: "Track repositories, commits, and contributions",
      icon: Github,
      color: "text-gray-800",
    },
    {
      id: "autodesk",
      name: "Autodesk",
      description: "Verify Revit usage and BIM collaboration",
      icon: Building,
      color: "text-orange-600",
    },
    {
      id: "google_calendar",
      name: "Google Calendar",
      description: "Analyze work patterns and availability",
      icon: Calendar,
      color: "text-blue-500",
    },
    {
      id: "coursera",
      name: "Coursera",
      description: "Import completed courses and certifications",
      icon: BookOpen,
      color: "text-blue-700",
    },
  ];

  const getIntegrationStatus = (id: string) => {
    return statusData?.integrations?.[id] || { connected: false, status: "disconnected" };
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8 flex items-center gap-4">
        <Link href="/">
          <Button variant="ghost" size="icon" data-testid="button-back">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-foreground flex items-center gap-3">
            <SettingsIcon className="h-8 w-8 text-teal-600" />
            Settings
          </h1>
          <p className="text-muted-foreground mt-1">
            Manage your account and integrations
          </p>
        </div>
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Account Information
            </CardTitle>
            <CardDescription>
              Your account details and preferences
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Email</Label>
                <Input value={user?.email || ""} disabled className="mt-1.5" data-testid="input-email" />
              </div>
              <div>
                <Label>Role</Label>
                <Input value={user?.role || "talent"} disabled className="mt-1.5 capitalize" data-testid="input-role" />
              </div>
            </div>
            <div>
              <Label>Account Created</Label>
              <Input 
                value={user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : "N/A"} 
                disabled 
                className="mt-1.5" 
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <LinkIcon className="h-5 w-5" />
              Connected Integrations
            </CardTitle>
            <CardDescription>
              Connect external services to enhance your digital twin
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {integrations.map((integration) => {
                const status = getIntegrationStatus(integration.id);
                const Icon = integration.icon;
                
                return (
                  <div 
                    key={integration.id}
                    className="flex items-center justify-between p-4 border rounded-lg"
                    data-testid={`integration-${integration.id}`}
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-full bg-muted flex items-center justify-center`}>
                        <Icon className={`h-5 w-5 ${integration.color}`} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-medium">{integration.name}</h4>
                          {status.connected ? (
                            <div className="flex items-center gap-1">
                              <div className="w-2 h-2 rounded-full bg-green-500" />
                              <span className="text-xs text-green-600">Connected</span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1">
                              <div className="w-2 h-2 rounded-full bg-gray-300" />
                              <span className="text-xs text-muted-foreground">Not connected</span>
                            </div>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">{integration.description}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {status.connected ? (
                        <>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => syncMutation.mutate(integration.id)}
                            disabled={syncMutation.isPending}
                            data-testid={`button-sync-${integration.id}`}
                          >
                            {syncMutation.isPending ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <RefreshCw className="h-4 w-4" />
                            )}
                            <span className="ml-2">Sync</span>
                          </Button>
                          <Button variant="ghost" size="sm" data-testid={`button-disconnect-${integration.id}`}>
                            Disconnect
                          </Button>
                        </>
                      ) : (
                        <Button size="sm" data-testid={`button-connect-${integration.id}`}>
                          Connect
                          <ExternalLink className="h-4 w-4 ml-2" />
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Notification Preferences
            </CardTitle>
            <CardDescription>
              Choose how you want to be notified
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Email Alerts</Label>
                <p className="text-sm text-muted-foreground">Receive important updates via email</p>
              </div>
              <Switch 
                checked={notificationSettings.emailAlerts}
                onCheckedChange={(checked) => setNotificationSettings(prev => ({ ...prev, emailAlerts: checked }))}
                data-testid="switch-email-alerts"
              />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div>
                <Label>Job Match Notifications</Label>
                <p className="text-sm text-muted-foreground">Get notified when new jobs match your profile</p>
              </div>
              <Switch 
                checked={notificationSettings.jobMatches}
                onCheckedChange={(checked) => setNotificationSettings(prev => ({ ...prev, jobMatches: checked }))}
                data-testid="switch-job-matches"
              />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div>
                <Label>Profile View Alerts</Label>
                <p className="text-sm text-muted-foreground">Know when employers view your profile</p>
              </div>
              <Switch 
                checked={notificationSettings.profileViews}
                onCheckedChange={(checked) => setNotificationSettings(prev => ({ ...prev, profileViews: checked }))}
                data-testid="switch-profile-views"
              />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div>
                <Label>Weekly Digest</Label>
                <p className="text-sm text-muted-foreground">Summary of matches and opportunities</p>
              </div>
              <Switch 
                checked={notificationSettings.weeklyDigest}
                onCheckedChange={(checked) => setNotificationSettings(prev => ({ ...prev, weeklyDigest: checked }))}
                data-testid="switch-weekly-digest"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Privacy Settings
            </CardTitle>
            <CardDescription>
              Control your profile visibility and data sharing
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Profile Visible to Employers</Label>
                <p className="text-sm text-muted-foreground">Allow employers to discover your profile</p>
              </div>
              <Switch 
                checked={privacySettings.profileVisible}
                onCheckedChange={(checked) => setPrivacySettings(prev => ({ ...prev, profileVisible: checked }))}
                data-testid="switch-profile-visible"
              />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div>
                <Label>Show Email Address</Label>
                <p className="text-sm text-muted-foreground">Display email on your public profile</p>
              </div>
              <Switch 
                checked={privacySettings.showEmail}
                onCheckedChange={(checked) => setPrivacySettings(prev => ({ ...prev, showEmail: checked }))}
                data-testid="switch-show-email"
              />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div>
                <Label>Show Phone Number</Label>
                <p className="text-sm text-muted-foreground">Display phone on your public profile</p>
              </div>
              <Switch 
                checked={privacySettings.showPhone}
                onCheckedChange={(checked) => setPrivacySettings(prev => ({ ...prev, showPhone: checked }))}
                data-testid="switch-show-phone"
              />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div>
                <Label>Allow Direct Messages</Label>
                <p className="text-sm text-muted-foreground">Let employers send you messages</p>
              </div>
              <Switch 
                checked={privacySettings.allowMessages}
                onCheckedChange={(checked) => setPrivacySettings(prev => ({ ...prev, allowMessages: checked }))}
                data-testid="switch-allow-messages"
              />
            </div>
          </CardContent>
        </Card>

        <Card className="border-red-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="h-5 w-5" />
              Danger Zone
            </CardTitle>
            <CardDescription>
              Irreversible actions that affect your account
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Delete Account</Label>
                <p className="text-sm text-muted-foreground">Permanently delete your account and all data</p>
              </div>
              <Button variant="destructive" size="sm" data-testid="button-delete-account">
                <Trash2 className="h-4 w-4 mr-2" />
                Delete Account
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3">
          <Button variant="outline" data-testid="button-cancel">Cancel</Button>
          <Button data-testid="button-save-settings">Save Changes</Button>
        </div>
      </div>
    </div>
  );
}
