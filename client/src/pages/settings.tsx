import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { 
  ArrowLeft, Loader2, Settings as SettingsIcon, User, Bell, Shield, 
  Link as LinkIcon, Github, Linkedin, Building, Calendar, BookOpen,
  CheckCircle2, Circle, AlertTriangle, RefreshCw, ExternalLink,
  Mail, Globe, Eye, EyeOff, Trash2, HelpCircle, Sparkles
} from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface SettingsPageProps {
  user: any;
  profile: any;
}

export default function SettingsPage({ user, profile }: SettingsPageProps) {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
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

  const [linkedInCodeDialogOpen, setLinkedInCodeDialogOpen] = useState(false);
  const [linkedInCode, setLinkedInCode] = useState("");

  const { data: statusData, isLoading } = useQuery<any>({
    queryKey: [`/api/digital-twin/${profile?.id}/status`],
    enabled: !!profile?.id,
  });

  const { data: savedSettings } = useQuery<any>({
    queryKey: [`/api/profile/${profile?.id}/settings`],
    enabled: !!profile?.id,
  });

  const [settingsLoaded, setSettingsLoaded] = useState(false);

  useEffect(() => {
    if (savedSettings && !savedSettings.error && !settingsLoaded) {
      if (savedSettings.notificationSettings) {
        setNotificationSettings(savedSettings.notificationSettings);
      }
      if (savedSettings.privacySettings) {
        setPrivacySettings(savedSettings.privacySettings);
      }
      setSettingsLoaded(true);
    }
  }, [savedSettings, settingsLoaded]);

  const connectMutation = useMutation({
    mutationFn: async (provider: string) => {
      // For LinkedIn, use the dev redirect tool for manual code entry
      const url = provider === "linkedin" 
        ? `/api/oauth/${provider}/connect?useDevRedirect=true`
        : `/api/oauth/${provider}/connect`;
      const response = await apiRequest("GET", url, undefined);
      return response.json();
    },
    onSuccess: (data, provider) => {
      if (data.authUrl) {
        // For LinkedIn with dev redirect, open in new window and show code dialog
        if (provider === "linkedin" && data.useDevRedirect) {
          window.open(data.authUrl, "_blank", "width=600,height=700");
          setLinkedInCodeDialogOpen(true);
        } else {
          window.location.href = data.authUrl;
        }
      } else if (data.error) {
        toast({
          title: "Configuration Required",
          description: data.message || `${data.provider} integration requires API credentials to be configured.`,
          variant: "destructive",
        });
      }
    },
    onError: (error: any) => {
      toast({
        title: "Connection Failed",
        description: error.message || "Failed to start connection. Please try again.",
        variant: "destructive",
      });
    },
  });

  const linkedInCodeMutation = useMutation({
    mutationFn: async (code: string) => {
      const response = await apiRequest("POST", `/api/oauth/linkedin/submit-code`, { code });
      return response.json();
    },
    onSuccess: (data) => {
      if (data.success) {
        toast({
          title: "LinkedIn Connected",
          description: data.providerEmail ? `Connected as ${data.providerEmail}` : "LinkedIn connected successfully!",
        });
        setLinkedInCodeDialogOpen(false);
        setLinkedInCode("");
        queryClient.invalidateQueries({ queryKey: [`/api/digital-twin/${profile?.id}/status`] });
      } else {
        throw new Error(data.error || "Connection failed");
      }
    },
    onError: (error: any) => {
      toast({
        title: "Connection Failed",
        description: error.message || "Failed to connect LinkedIn. The code may have expired.",
        variant: "destructive",
      });
    },
  });

  const disconnectMutation = useMutation({
    mutationFn: async (provider: string) => {
      const response = await apiRequest("POST", `/api/oauth/${provider}/disconnect`, {});
      return response.json();
    },
    onSuccess: (data, provider) => {
      toast({
        title: "Disconnected",
        description: `${provider} has been disconnected successfully.`,
      });
      queryClient.invalidateQueries({ queryKey: [`/api/digital-twin/${profile?.id}/status`] });
    },
    onError: (error) => {
      toast({
        title: "Disconnect Failed",
        description: "Failed to disconnect. Please try again.",
        variant: "destructive",
      });
    },
  });

  const syncMutation = useMutation({
    mutationFn: async (provider: string) => {
      const endpoint = provider === "autodesk" 
        ? `/api/autodesk/sync`
        : `/api/oauth/${provider}/sync`;
      const response = await apiRequest("POST", endpoint, {});
      return response.json();
    },
    onSuccess: (data, provider) => {
      if (provider === "autodesk" && data.bimMaturityLevel) {
        toast({
          title: "Autodesk Sync Complete",
          description: `BIM Maturity Level: ${data.bimMaturityLevel.replace('level_', 'Level ')}`,
        });
        queryClient.invalidateQueries({ queryKey: ['/api/autodesk/signals'] });
      } else {
        toast({
          title: "Sync Complete",
          description: `Data from ${provider} has been synced to your Career Digital Twin.`,
        });
      }
      queryClient.invalidateQueries({ queryKey: [`/api/digital-twin/${profile?.id}/status`] });
      queryClient.invalidateQueries({ predicate: (query) => {
        const key = query.queryKey[0]?.toString() || '';
        return key.includes('/api/talent/profile');
      }});
    },
    onError: (error: any) => {
      toast({
        title: "Sync Failed",
        description: error.message || "Failed to sync data. Please try again.",
        variant: "destructive",
      });
    },
  });

  const { data: autodeskSignals } = useQuery<any>({
    queryKey: ['/api/autodesk/signals'],
    enabled: !!user,
    retry: false,
  });

  const saveSettingsMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("PUT", `/api/profile/${profile?.id}/settings`, {
        notificationSettings,
        privacySettings,
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Settings Saved",
        description: "Your preferences have been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Save Failed",
        description: "Failed to save settings. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteAccountMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("DELETE", `/api/auth/account`, {});
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Account Deleted",
        description: "Your account has been permanently deleted.",
      });
      setLocation("/");
    },
    onError: () => {
      toast({
        title: "Deletion Failed",
        description: "Failed to delete account. Please try again.",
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
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => disconnectMutation.mutate(integration.id)}
                            disabled={disconnectMutation.isPending}
                            data-testid={`button-disconnect-${integration.id}`}
                          >
                            {disconnectMutation.isPending ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              "Disconnect"
                            )}
                          </Button>
                        </>
                      ) : (
                        <Button 
                          size="sm" 
                          onClick={() => connectMutation.mutate(integration.id)}
                          disabled={connectMutation.isPending}
                          className="bg-teal-600 hover:bg-teal-700"
                          data-testid={`button-connect-${integration.id}`}
                        >
                          {connectMutation.isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin mr-2" />
                          ) : null}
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

        {autodeskSignals?.success && (
          <Card data-testid="card-autodesk-bim-maturity">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building className="h-5 w-5 text-orange-600" />
                Autodesk BIM Maturity Analysis
              </CardTitle>
              <CardDescription>
                Based on verified Autodesk activity data
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-4 bg-orange-50 rounded-lg text-center">
                  <div className="text-2xl font-bold text-orange-600">
                    {autodeskSignals.bimMaturityLevel?.replace('level_', 'Level ')}
                  </div>
                  <div className="text-sm text-muted-foreground">BIM Maturity</div>
                </div>
                <div className="p-4 bg-blue-50 rounded-lg text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {autodeskSignals.hubsCount || 0}
                  </div>
                  <div className="text-sm text-muted-foreground">Hubs</div>
                </div>
                <div className="p-4 bg-teal-50 rounded-lg text-center">
                  <div className="text-2xl font-bold text-teal-600">
                    {autodeskSignals.projectsCount || 0}
                  </div>
                  <div className="text-sm text-muted-foreground">Projects</div>
                </div>
                <div className="p-4 bg-purple-50 rounded-lg text-center">
                  <div className="text-2xl font-bold text-purple-600 capitalize">
                    {autodeskSignals.signals?.revit_experience || 'N/A'}
                  </div>
                  <div className="text-sm text-muted-foreground">Experience</div>
                </div>
              </div>

              {autodeskSignals.llmAnalysis && (
                <div className="space-y-3 pt-4 border-t">
                  <div>
                    <h4 className="font-medium mb-2">BIM Assessment</h4>
                    <p className="text-sm text-muted-foreground">
                      {autodeskSignals.llmAnalysis.bimMaturityAssessment}
                    </p>
                  </div>
                  
                  {autodeskSignals.llmAnalysis.strengths?.length > 0 && (
                    <div>
                      <h4 className="font-medium mb-2">Strengths</h4>
                      <div className="flex flex-wrap gap-2">
                        {autodeskSignals.llmAnalysis.strengths.map((s: string, i: number) => (
                          <Badge key={i} variant="secondary" className="bg-green-100 text-green-700">
                            {s}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {autodeskSignals.llmAnalysis.recommendedRoles?.length > 0 && (
                    <div>
                      <h4 className="font-medium mb-2">Recommended Roles</h4>
                      <div className="flex flex-wrap gap-2">
                        {autodeskSignals.llmAnalysis.recommendedRoles.map((role: string, i: number) => (
                          <Badge key={i} variant="outline" className="border-teal-500 text-teal-700">
                            {role}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="text-xs text-muted-foreground pt-2">
                    Last synced: {autodeskSignals.syncedAt ? new Date(autodeskSignals.syncedAt).toLocaleString() : 'Never'}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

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

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <HelpCircle className="h-5 w-5" />
              Help & Tutorial
            </CardTitle>
            <CardDescription>
              Learn how to use the platform
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Interactive Tutorial</Label>
                <p className="text-sm text-muted-foreground">Restart the guided tour of the platform</p>
              </div>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => {
                  const tutorialKey = user?.role === "employer" 
                    ? "daleel_tutorial_employer-onboarding_completed"
                    : "daleel_tutorial_talent-onboarding_completed";
                  localStorage.removeItem(tutorialKey);
                  window.location.reload();
                }}
                data-testid="button-restart-tutorial"
              >
                <Sparkles className="h-4 w-4 mr-2" />
                Restart Tutorial
              </Button>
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
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" size="sm" data-testid="button-delete-account">
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete Account
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This action cannot be undone. This will permanently delete your account
                      and remove all your data including your Career Digital Twin, assessments,
                      and job applications.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction 
                      onClick={() => deleteAccountMutation.mutate()}
                      className="bg-red-600 hover:bg-red-700"
                    >
                      {deleteAccountMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      ) : null}
                      Delete Account
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3">
          <Button 
            variant="outline" 
            onClick={() => setLocation("/")}
            data-testid="button-cancel"
          >
            Cancel
          </Button>
          <Button 
            onClick={() => saveSettingsMutation.mutate()}
            disabled={saveSettingsMutation.isPending}
            className="bg-teal-600 hover:bg-teal-700"
            data-testid="button-save-settings"
          >
            {saveSettingsMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : null}
            Save Changes
          </Button>
        </div>
      </div>

      <Dialog open={linkedInCodeDialogOpen} onOpenChange={setLinkedInCodeDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Linkedin className="h-5 w-5 text-blue-600" />
              Complete LinkedIn Connection
            </DialogTitle>
            <DialogDescription>
              After authorizing on LinkedIn, copy the authorization code from the LinkedIn page and paste it below.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="linkedin-code">Authorization Code</Label>
              <Input
                id="linkedin-code"
                placeholder="Paste the code from LinkedIn here"
                value={linkedInCode}
                onChange={(e) => setLinkedInCode(e.target.value)}
                data-testid="input-linkedin-code"
              />
              <p className="text-xs text-muted-foreground">
                The code will be displayed on the LinkedIn developer page after you authorize.
              </p>
            </div>
          </div>
          
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => {
                setLinkedInCodeDialogOpen(false);
                setLinkedInCode("");
              }}
              data-testid="button-cancel-linkedin"
            >
              Cancel
            </Button>
            <Button
              onClick={() => linkedInCodeMutation.mutate(linkedInCode)}
              disabled={!linkedInCode.trim() || linkedInCodeMutation.isPending}
              className="bg-teal-600 hover:bg-teal-700"
              data-testid="button-submit-linkedin-code"
            >
              {linkedInCodeMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : null}
              Connect
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
