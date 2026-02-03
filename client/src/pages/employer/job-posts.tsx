import { useState } from "react";
import EmployerLayout from "@/components/employer/EmployerLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Sparkles, Edit2, Trash2, Eye, Users, MapPin, DollarSign, Clock } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import DaleelyChatbot from "@/components/employer/DaleelyChatbot";

export default function JobPosts() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    requiredSkills: "",
    location: "",
    salaryMin: "",
    salaryMax: "",
    workMode: "hybrid",
    seniority: "mid",
    department: "",
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const { toast } = useToast();

  const { data: jobs = [], isLoading } = useQuery({
    queryKey: ['/api/employer/jobs'],
  });

  const createJob = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest('POST', '/api/employer/jobs', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/employer/jobs'] });
      setIsCreateOpen(false);
      setFormData({
        title: "",
        description: "",
        requiredSkills: "",
        location: "",
        salaryMin: "",
        salaryMax: "",
        workMode: "hybrid",
        seniority: "mid",
        department: "",
      });
      toast({ title: "Job posted successfully!" });
    },
  });

  const generateJD = async () => {
    if (!formData.title) {
      toast({ title: "Please enter a job title first", variant: "destructive" });
      return;
    }
    setIsGenerating(true);
    try {
      const response = await apiRequest('POST', '/api/employer/generate-jd', { 
        title: formData.title,
        seniority: formData.seniority,
        department: formData.department
      });
      const result = await response.json();
      setFormData(prev => ({
        ...prev,
        description: result.description || prev.description,
        requiredSkills: result.skills?.join(", ") || prev.requiredSkills,
      }));
      toast({ title: "Job description generated!" });
    } catch (error) {
      toast({ title: "Failed to generate JD", variant: "destructive" });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createJob.mutate({
      ...formData,
      salaryMin: parseInt(formData.salaryMin) || 0,
      salaryMax: parseInt(formData.salaryMax) || 0,
      requiredSkills: formData.requiredSkills.split(",").map(s => s.trim()).filter(Boolean),
    });
  };

  const mockJobs = [
    {
      id: "1",
      title: "Senior MEP Engineer",
      department: "Engineering",
      location: "Dubai, UAE",
      workMode: "hybrid",
      salaryMin: 80000,
      salaryMax: 100000,
      status: "active",
      applicants: 24,
      matches: 12,
      createdAt: "2024-01-15",
    },
    {
      id: "2", 
      title: "BIM Coordinator",
      department: "Project Management",
      location: "Riyadh, KSA",
      workMode: "onsite",
      salaryMin: 70000,
      salaryMax: 90000,
      status: "active",
      applicants: 18,
      matches: 8,
      createdAt: "2024-01-10",
    },
    {
      id: "3",
      title: "Junior Architect",
      department: "Design",
      location: "Cairo, Egypt",
      workMode: "hybrid",
      salaryMin: 40000,
      salaryMax: 55000,
      status: "active",
      applicants: 45,
      matches: 20,
      createdAt: "2024-01-08",
    },
  ];

  const displayJobs: any[] = Array.isArray(jobs) && jobs.length > 0 ? jobs : mockJobs;

  return (
    <EmployerLayout>
      <div className="p-6 lg:p-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900" data-testid="text-job-posts-title">
              Job Posts
            </h1>
            <p className="text-gray-500 mt-1">Create and manage your job postings</p>
          </div>
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button className="bg-teal-600 hover:bg-teal-700" data-testid="button-create-job">
                <Plus className="h-4 w-4 mr-2" />
                Create Job Post
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Create New Job Post</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="title">Job Title</Label>
                    <Input
                      id="title"
                      value={formData.title}
                      onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                      placeholder="e.g. Senior MEP Engineer"
                      data-testid="input-job-title"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="department">Department</Label>
                    <Input
                      id="department"
                      value={formData.department}
                      onChange={(e) => setFormData(prev => ({ ...prev, department: e.target.value }))}
                      placeholder="e.g. Engineering"
                      data-testid="input-department"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="description">Job Description</Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={generateJD}
                      disabled={isGenerating}
                      data-testid="button-generate-jd"
                    >
                      <Sparkles className="h-4 w-4 mr-2" />
                      {isGenerating ? "Generating..." : "Generate with AI"}
                    </Button>
                  </div>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Describe the role, responsibilities, and requirements..."
                    rows={6}
                    data-testid="textarea-description"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="skills">Required Skills (comma-separated)</Label>
                  <Input
                    id="skills"
                    value={formData.requiredSkills}
                    onChange={(e) => setFormData(prev => ({ ...prev, requiredSkills: e.target.value }))}
                    placeholder="e.g. Revit, AutoCAD, BIM"
                    data-testid="input-skills"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="seniority">Seniority Level</Label>
                    <Select 
                      value={formData.seniority} 
                      onValueChange={(v) => setFormData(prev => ({ ...prev, seniority: v }))}
                    >
                      <SelectTrigger data-testid="select-seniority">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="junior">Junior</SelectItem>
                        <SelectItem value="mid">Mid-Level</SelectItem>
                        <SelectItem value="senior">Senior</SelectItem>
                        <SelectItem value="lead">Lead</SelectItem>
                        <SelectItem value="principal">Principal</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="workMode">Work Mode</Label>
                    <Select 
                      value={formData.workMode} 
                      onValueChange={(v) => setFormData(prev => ({ ...prev, workMode: v }))}
                    >
                      <SelectTrigger data-testid="select-work-mode">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="remote">Remote</SelectItem>
                        <SelectItem value="hybrid">Hybrid</SelectItem>
                        <SelectItem value="onsite">On-site</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="location">Location</Label>
                    <Input
                      id="location"
                      value={formData.location}
                      onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                      placeholder="e.g. Dubai, UAE"
                      data-testid="input-location"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-2">
                      <Label htmlFor="salaryMin">Min Salary ($)</Label>
                      <Input
                        id="salaryMin"
                        type="number"
                        value={formData.salaryMin}
                        onChange={(e) => setFormData(prev => ({ ...prev, salaryMin: e.target.value }))}
                        placeholder="50000"
                        data-testid="input-salary-min"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="salaryMax">Max Salary ($)</Label>
                      <Input
                        id="salaryMax"
                        type="number"
                        value={formData.salaryMax}
                        onChange={(e) => setFormData(prev => ({ ...prev, salaryMax: e.target.value }))}
                        placeholder="80000"
                        data-testid="input-salary-max"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    className="bg-teal-600 hover:bg-teal-700"
                    disabled={createJob.isPending}
                    data-testid="button-submit-job"
                  >
                    {createJob.isPending ? "Creating..." : "Create Job Post"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid gap-4">
          {displayJobs.map((job: any) => (
            <Card key={job.id} className="hover:shadow-lg transition-shadow" data-testid={`card-job-${job.id}`}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900">{job.title}</h3>
                      <Badge className={job.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}>
                        {job.status}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap gap-4 text-sm text-gray-500">
                      <span className="flex items-center gap-1">
                        <MapPin className="h-4 w-4" />
                        {job.location}
                      </span>
                      <span className="flex items-center gap-1">
                        <DollarSign className="h-4 w-4" />
                        ${job.salaryMin?.toLocaleString()} - ${job.salaryMax?.toLocaleString()}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-4 w-4" />
                        {job.workMode}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-gray-900">{job.applicants}</div>
                      <div className="text-xs text-gray-500">Applicants</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-teal-600">{job.matches}</div>
                      <div className="text-xs text-gray-500">AI Matches</div>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="ghost" size="icon" data-testid={`button-view-job-${job.id}`}>
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" data-testid={`button-edit-job-${job.id}`}>
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-600" data-testid={`button-delete-job-${job.id}`}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
      <DaleelyChatbot currentPage="Job Posts" />
    </EmployerLayout>
  );
}
