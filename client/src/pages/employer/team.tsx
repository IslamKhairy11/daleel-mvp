import { useState } from "react";
import EmployerLayout from "@/components/employer/EmployerLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Plus, MoreHorizontal, Mail, Phone, Edit, Trash2, Shield, User, Search } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function TeamManagement() {
  const { toast } = useToast();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [newMember, setNewMember] = useState({
    name: "",
    email: "",
    role: "",
    department: "",
  });

  const teamMembers = [
    {
      id: "1",
      name: "Mohammed Al-Fayed",
      email: "m.alfayed@abc-engineering.com",
      role: "Admin",
      department: "HR",
      avatar: "MA",
      status: "active",
      joinedDate: "Jan 2023",
    },
    {
      id: "2",
      name: "Sarah Johnson",
      email: "s.johnson@abc-engineering.com",
      role: "Recruiter",
      department: "Talent Acquisition",
      avatar: "SJ",
      status: "active",
      joinedDate: "Mar 2023",
    },
    {
      id: "3",
      name: "Ahmad Hassan",
      email: "a.hassan@abc-engineering.com",
      role: "Hiring Manager",
      department: "Engineering",
      avatar: "AH",
      status: "active",
      joinedDate: "Jun 2023",
    },
    {
      id: "4",
      name: "Layla Ibrahim",
      email: "l.ibrahim@abc-engineering.com",
      role: "Interviewer",
      department: "Architecture",
      avatar: "LI",
      status: "pending",
      joinedDate: "Dec 2024",
    },
  ];

  const filteredMembers = teamMembers.filter(
    member => 
      member.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      member.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      member.department.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAddMember = () => {
    if (!newMember.name || !newMember.email) {
      toast({ title: "Please fill in required fields", variant: "destructive" });
      return;
    }
    toast({ title: "Team member invited successfully!" });
    setIsAddOpen(false);
    setNewMember({ name: "", email: "", role: "", department: "" });
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case "Admin": return "bg-purple-100 text-purple-700";
      case "Recruiter": return "bg-teal-100 text-teal-700";
      case "Hiring Manager": return "bg-blue-100 text-blue-700";
      default: return "bg-gray-100 text-gray-700";
    }
  };

  return (
    <EmployerLayout>
      <div className="p-6 lg:p-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900" data-testid="text-team-title">
              Team Management
            </h1>
            <p className="text-gray-500 mt-1">Manage your hiring team and permissions</p>
          </div>
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button className="bg-teal-600 hover:bg-teal-700" data-testid="button-add-member">
                <Plus className="h-4 w-4 mr-2" />
                Add Team Member
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Invite Team Member</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name</Label>
                  <Input
                    id="name"
                    value={newMember.name}
                    onChange={(e) => setNewMember(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="John Doe"
                    data-testid="input-member-name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={newMember.email}
                    onChange={(e) => setNewMember(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="john@company.com"
                    data-testid="input-member-email"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="role">Role</Label>
                    <Select 
                      value={newMember.role} 
                      onValueChange={(v) => setNewMember(prev => ({ ...prev, role: v }))}
                    >
                      <SelectTrigger data-testid="select-member-role">
                        <SelectValue placeholder="Select role" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Admin">Admin</SelectItem>
                        <SelectItem value="Recruiter">Recruiter</SelectItem>
                        <SelectItem value="Hiring Manager">Hiring Manager</SelectItem>
                        <SelectItem value="Interviewer">Interviewer</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="department">Department</Label>
                    <Input
                      id="department"
                      value={newMember.department}
                      onChange={(e) => setNewMember(prev => ({ ...prev, department: e.target.value }))}
                      placeholder="Engineering"
                      data-testid="input-member-department"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-3 pt-4">
                  <Button variant="outline" onClick={() => setIsAddOpen(false)}>
                    Cancel
                  </Button>
                  <Button 
                    className="bg-teal-600 hover:bg-teal-700"
                    onClick={handleAddMember}
                    data-testid="button-send-invite"
                  >
                    Send Invite
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <Card data-testid="card-team-list">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Team Members ({teamMembers.length})</CardTitle>
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search members..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                  data-testid="input-search-team"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="divide-y divide-gray-100">
              {filteredMembers.map((member) => (
                <div key={member.id} className="py-4 flex items-center justify-between" data-testid={`team-member-${member.id}`}>
                  <div className="flex items-center gap-4">
                    <Avatar className="h-12 w-12">
                      <AvatarFallback className="bg-teal-100 text-teal-700">
                        {member.avatar}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-medium text-gray-900">{member.name}</h3>
                        {member.status === 'pending' && (
                          <Badge variant="outline" className="text-yellow-600 border-yellow-300 text-xs">
                            Pending
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-gray-500">{member.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="text-right">
                      <Badge className={getRoleBadgeColor(member.role)}>
                        {member.role === 'Admin' && <Shield className="h-3 w-3 mr-1" />}
                        {member.role}
                      </Badge>
                      <p className="text-sm text-gray-400 mt-1">{member.department}</p>
                    </div>
                    <div className="text-right text-sm text-gray-400">
                      Joined {member.joinedDate}
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" data-testid={`button-member-actions-${member.id}`}>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem>
                          <Mail className="h-4 w-4 mr-2" />
                          Send Message
                        </DropdownMenuItem>
                        <DropdownMenuItem>
                          <Edit className="h-4 w-4 mr-2" />
                          Edit Role
                        </DropdownMenuItem>
                        <DropdownMenuItem className="text-red-600">
                          <Trash2 className="h-4 w-4 mr-2" />
                          Remove
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="grid md:grid-cols-3 gap-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Role Permissions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-purple-500" />
                  Admin
                </span>
                <span className="text-gray-400">Full access</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <User className="h-4 w-4 text-teal-500" />
                  Recruiter
                </span>
                <span className="text-gray-400">Manage candidates</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <User className="h-4 w-4 text-blue-500" />
                  Hiring Manager
                </span>
                <span className="text-gray-400">Review & approve</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <User className="h-4 w-4 text-gray-500" />
                  Interviewer
                </span>
                <span className="text-gray-400">View candidates</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Team Stats</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Active Members</span>
                <span className="font-medium">3</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Pending Invites</span>
                <span className="font-medium">1</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Total Hires (2024)</span>
                <span className="font-medium">12</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button variant="outline" className="w-full justify-start" data-testid="button-bulk-invite">
                <Mail className="h-4 w-4 mr-2" />
                Bulk Invite
              </Button>
              <Button variant="outline" className="w-full justify-start" data-testid="button-export-team">
                <User className="h-4 w-4 mr-2" />
                Export Team List
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </EmployerLayout>
  );
}
