import { useState } from "react";
import EmployerLayout from "@/components/employer/EmployerLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Bell, Mail, Shield, CreditCard, Globe, Palette, Link2, Save } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function EmployerSettings() {
  const { toast } = useToast();

  const [notifications, setNotifications] = useState({
    newApplications: true,
    aiMatches: true,
    interviewReminders: true,
    weeklyDigest: false,
    teamActivity: true,
  });

  const [integrations, setIntegrations] = useState({
    slack: false,
    microsoftTeams: true,
    googleCalendar: true,
    linkedin: false,
  });

  const handleSave = () => {
    toast({ title: "Settings saved successfully!" });
  };

  return (
    <EmployerLayout>
      <div className="p-6 lg:p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900" data-testid="text-settings-title">
            Settings
          </h1>
          <p className="text-gray-500 mt-1">Manage your account preferences and integrations</p>
        </div>

        <Tabs defaultValue="notifications" className="space-y-6">
          <TabsList>
            <TabsTrigger value="notifications">
              <Bell className="h-4 w-4 mr-2" />
              Notifications
            </TabsTrigger>
            <TabsTrigger value="integrations">
              <Link2 className="h-4 w-4 mr-2" />
              Integrations
            </TabsTrigger>
            <TabsTrigger value="security">
              <Shield className="h-4 w-4 mr-2" />
              Security
            </TabsTrigger>
            <TabsTrigger value="billing">
              <CreditCard className="h-4 w-4 mr-2" />
              Billing
            </TabsTrigger>
          </TabsList>

          <TabsContent value="notifications">
            <Card data-testid="card-notifications">
              <CardHeader>
                <CardTitle>Notification Preferences</CardTitle>
                <CardDescription>Choose how you want to be notified about hiring activities</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base">New Applications</Label>
                    <p className="text-sm text-gray-500">Get notified when candidates apply to your jobs</p>
                  </div>
                  <Switch
                    checked={notifications.newApplications}
                    onCheckedChange={(v) => setNotifications(prev => ({ ...prev, newApplications: v }))}
                    data-testid="switch-new-applications"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base">AI Match Alerts</Label>
                    <p className="text-sm text-gray-500">Receive alerts when AI finds high-quality matches</p>
                  </div>
                  <Switch
                    checked={notifications.aiMatches}
                    onCheckedChange={(v) => setNotifications(prev => ({ ...prev, aiMatches: v }))}
                    data-testid="switch-ai-matches"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base">Interview Reminders</Label>
                    <p className="text-sm text-gray-500">Get reminders before scheduled interviews</p>
                  </div>
                  <Switch
                    checked={notifications.interviewReminders}
                    onCheckedChange={(v) => setNotifications(prev => ({ ...prev, interviewReminders: v }))}
                    data-testid="switch-interview-reminders"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base">Weekly Digest</Label>
                    <p className="text-sm text-gray-500">Receive a weekly summary of hiring activity</p>
                  </div>
                  <Switch
                    checked={notifications.weeklyDigest}
                    onCheckedChange={(v) => setNotifications(prev => ({ ...prev, weeklyDigest: v }))}
                    data-testid="switch-weekly-digest"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base">Team Activity</Label>
                    <p className="text-sm text-gray-500">Get notified about team member actions</p>
                  </div>
                  <Switch
                    checked={notifications.teamActivity}
                    onCheckedChange={(v) => setNotifications(prev => ({ ...prev, teamActivity: v }))}
                    data-testid="switch-team-activity"
                  />
                </div>
                <Button onClick={handleSave} className="bg-teal-600 hover:bg-teal-700" data-testid="button-save-notifications">
                  <Save className="h-4 w-4 mr-2" />
                  Save Changes
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="integrations">
            <Card data-testid="card-integrations">
              <CardHeader>
                <CardTitle>Connected Integrations</CardTitle>
                <CardDescription>Connect your favorite tools to streamline your workflow</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                      <span className="text-purple-600 font-bold">S</span>
                    </div>
                    <div>
                      <Label className="text-base">Slack</Label>
                      <p className="text-sm text-gray-500">Get notifications in Slack channels</p>
                    </div>
                  </div>
                  <Switch
                    checked={integrations.slack}
                    onCheckedChange={(v) => setIntegrations(prev => ({ ...prev, slack: v }))}
                    data-testid="switch-slack"
                  />
                </div>
                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                      <span className="text-blue-600 font-bold">T</span>
                    </div>
                    <div>
                      <Label className="text-base">Microsoft Teams</Label>
                      <p className="text-sm text-gray-500">Sync with Microsoft Teams</p>
                    </div>
                  </div>
                  <Switch
                    checked={integrations.microsoftTeams}
                    onCheckedChange={(v) => setIntegrations(prev => ({ ...prev, microsoftTeams: v }))}
                    data-testid="switch-teams"
                  />
                </div>
                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                      <span className="text-red-600 font-bold">G</span>
                    </div>
                    <div>
                      <Label className="text-base">Google Calendar</Label>
                      <p className="text-sm text-gray-500">Sync interviews with your calendar</p>
                    </div>
                  </div>
                  <Switch
                    checked={integrations.googleCalendar}
                    onCheckedChange={(v) => setIntegrations(prev => ({ ...prev, googleCalendar: v }))}
                    data-testid="switch-google-calendar"
                  />
                </div>
                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                      <span className="text-blue-600 font-bold">in</span>
                    </div>
                    <div>
                      <Label className="text-base">LinkedIn Recruiter</Label>
                      <p className="text-sm text-gray-500">Import candidates from LinkedIn</p>
                    </div>
                  </div>
                  <Switch
                    checked={integrations.linkedin}
                    onCheckedChange={(v) => setIntegrations(prev => ({ ...prev, linkedin: v }))}
                    data-testid="switch-linkedin"
                  />
                </div>
                <Button onClick={handleSave} className="bg-teal-600 hover:bg-teal-700" data-testid="button-save-integrations">
                  <Save className="h-4 w-4 mr-2" />
                  Save Changes
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="security">
            <Card data-testid="card-security">
              <CardHeader>
                <CardTitle>Security Settings</CardTitle>
                <CardDescription>Manage your account security and access</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="current-password">Current Password</Label>
                  <Input id="current-password" type="password" data-testid="input-current-password" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="new-password">New Password</Label>
                  <Input id="new-password" type="password" data-testid="input-new-password" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirm-password">Confirm New Password</Label>
                  <Input id="confirm-password" type="password" data-testid="input-confirm-password" />
                </div>
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <Label className="text-base">Two-Factor Authentication</Label>
                    <p className="text-sm text-gray-500">Add an extra layer of security</p>
                  </div>
                  <Button variant="outline" data-testid="button-enable-2fa">Enable 2FA</Button>
                </div>
                <Button onClick={handleSave} className="bg-teal-600 hover:bg-teal-700" data-testid="button-save-security">
                  <Save className="h-4 w-4 mr-2" />
                  Update Password
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="billing">
            <Card data-testid="card-billing">
              <CardHeader>
                <CardTitle>Billing & Subscription</CardTitle>
                <CardDescription>Manage your subscription and payment methods</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="p-4 bg-gradient-to-r from-teal-500 to-teal-600 rounded-xl text-white">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-sm opacity-80">Current Plan</span>
                    <span className="px-3 py-1 bg-white/20 rounded-full text-sm">Pro</span>
                  </div>
                  <div className="text-3xl font-bold mb-1">$299/month</div>
                  <p className="text-sm opacity-80">Unlimited job posts, AI matching, team seats</p>
                </div>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-4">
                      <CreditCard className="h-8 w-8 text-gray-400" />
                      <div>
                        <p className="font-medium">Visa ending in 4242</p>
                        <p className="text-sm text-gray-500">Expires 12/2025</p>
                      </div>
                    </div>
                    <Button variant="ghost" size="sm" data-testid="button-update-card">Update</Button>
                  </div>
                </div>
                <div className="flex gap-4">
                  <Button variant="outline" className="flex-1" data-testid="button-view-invoices">
                    View Invoices
                  </Button>
                  <Button variant="outline" className="flex-1" data-testid="button-change-plan">
                    Change Plan
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </EmployerLayout>
  );
}
