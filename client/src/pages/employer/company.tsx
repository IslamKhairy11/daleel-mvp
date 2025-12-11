import { useState } from "react";
import EmployerLayout from "@/components/employer/EmployerLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Building2, Globe, MapPin, Users, Upload, Plus, X, Save } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function CompanyProfile() {
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [benefits, setBenefits] = useState([
    "Health Insurance",
    "Annual Bonus",
    "Remote Work Options",
    "Professional Development",
    "Gym Membership",
  ]);
  const [newBenefit, setNewBenefit] = useState("");

  const [formData, setFormData] = useState({
    companyName: "ABC Engineering Consultants",
    industry: "Architecture & Engineering",
    companySize: "201-500",
    location: "Dubai, UAE",
    website: "https://abc-engineering.com",
    description: "ABC Engineering Consultants is a leading AEC firm in the MENA region, specializing in sustainable design and innovative engineering solutions. We've delivered over 200 projects across 15 countries.",
    culture: "We foster a collaborative environment where innovation thrives. Our team values continuous learning, work-life balance, and making a positive impact on communities through our projects.",
  });

  const addBenefit = () => {
    if (newBenefit.trim() && !benefits.includes(newBenefit.trim())) {
      setBenefits([...benefits, newBenefit.trim()]);
      setNewBenefit("");
    }
  };

  const removeBenefit = (benefit: string) => {
    setBenefits(benefits.filter(b => b !== benefit));
  };

  const handleSave = () => {
    toast({ title: "Company profile updated successfully!" });
    setIsEditing(false);
  };

  return (
    <EmployerLayout>
      <div className="p-6 lg:p-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900" data-testid="text-company-title">
              Company Profile
            </h1>
            <p className="text-gray-500 mt-1">Manage your company information and branding</p>
          </div>
          <Button
            onClick={() => isEditing ? handleSave() : setIsEditing(true)}
            className={isEditing ? "bg-teal-600 hover:bg-teal-700" : ""}
            variant={isEditing ? "default" : "outline"}
            data-testid="button-edit-save"
          >
            {isEditing ? (
              <>
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </>
            ) : (
              "Edit Profile"
            )}
          </Button>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card data-testid="card-basic-info">
              <CardHeader>
                <CardTitle>Basic Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-6 mb-6">
                  <Avatar className="h-24 w-24">
                    <AvatarFallback className="bg-teal-100 text-teal-700 text-2xl font-bold">
                      ABC
                    </AvatarFallback>
                  </Avatar>
                  {isEditing && (
                    <Button variant="outline" data-testid="button-upload-logo">
                      <Upload className="h-4 w-4 mr-2" />
                      Upload Logo
                    </Button>
                  )}
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="companyName">Company Name</Label>
                    <Input
                      id="companyName"
                      value={formData.companyName}
                      onChange={(e) => setFormData(prev => ({ ...prev, companyName: e.target.value }))}
                      disabled={!isEditing}
                      data-testid="input-company-name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="industry">Industry</Label>
                    <Select 
                      value={formData.industry} 
                      onValueChange={(v) => setFormData(prev => ({ ...prev, industry: v }))}
                      disabled={!isEditing}
                    >
                      <SelectTrigger data-testid="select-industry">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Architecture & Engineering">Architecture & Engineering</SelectItem>
                        <SelectItem value="Construction">Construction</SelectItem>
                        <SelectItem value="Real Estate">Real Estate</SelectItem>
                        <SelectItem value="Infrastructure">Infrastructure</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="location">Location</Label>
                    <Input
                      id="location"
                      value={formData.location}
                      onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                      disabled={!isEditing}
                      data-testid="input-location"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="companySize">Company Size</Label>
                    <Select 
                      value={formData.companySize} 
                      onValueChange={(v) => setFormData(prev => ({ ...prev, companySize: v }))}
                      disabled={!isEditing}
                    >
                      <SelectTrigger data-testid="select-company-size">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1-50">1-50 employees</SelectItem>
                        <SelectItem value="51-200">51-200 employees</SelectItem>
                        <SelectItem value="201-500">201-500 employees</SelectItem>
                        <SelectItem value="501-1000">501-1000 employees</SelectItem>
                        <SelectItem value="1000+">1000+ employees</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="website">Website</Label>
                  <Input
                    id="website"
                    value={formData.website}
                    onChange={(e) => setFormData(prev => ({ ...prev, website: e.target.value }))}
                    disabled={!isEditing}
                    data-testid="input-website"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Company Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    disabled={!isEditing}
                    rows={4}
                    data-testid="textarea-description"
                  />
                </div>
              </CardContent>
            </Card>

            <Card data-testid="card-culture">
              <CardHeader>
                <CardTitle>Company Culture</CardTitle>
                <CardDescription>Help candidates understand your work environment</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <Label htmlFor="culture">Culture Description</Label>
                  <Textarea
                    id="culture"
                    value={formData.culture}
                    onChange={(e) => setFormData(prev => ({ ...prev, culture: e.target.value }))}
                    disabled={!isEditing}
                    rows={4}
                    data-testid="textarea-culture"
                  />
                </div>
              </CardContent>
            </Card>

            <Card data-testid="card-benefits">
              <CardHeader>
                <CardTitle>Benefits & Perks</CardTitle>
                <CardDescription>Highlight what makes your company great to work for</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2 mb-4">
                  {benefits.map((benefit) => (
                    <Badge 
                      key={benefit} 
                      variant="secondary" 
                      className="bg-teal-50 text-teal-700 px-3 py-1"
                    >
                      {benefit}
                      {isEditing && (
                        <button 
                          onClick={() => removeBenefit(benefit)}
                          className="ml-2 hover:text-red-500"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </Badge>
                  ))}
                </div>
                {isEditing && (
                  <div className="flex gap-2">
                    <Input
                      placeholder="Add a benefit..."
                      value={newBenefit}
                      onChange={(e) => setNewBenefit(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && addBenefit()}
                      data-testid="input-new-benefit"
                    />
                    <Button variant="outline" onClick={addBenefit} data-testid="button-add-benefit">
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card data-testid="card-preview">
              <CardHeader>
                <CardTitle>Profile Preview</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center mb-4">
                  <Avatar className="h-20 w-20 mx-auto mb-3">
                    <AvatarFallback className="bg-teal-100 text-teal-700 text-xl font-bold">
                      ABC
                    </AvatarFallback>
                  </Avatar>
                  <h3 className="font-bold text-lg">{formData.companyName}</h3>
                  <p className="text-sm text-gray-500">{formData.industry}</p>
                </div>
                <div className="space-y-3 text-sm">
                  <div className="flex items-center gap-2 text-gray-600">
                    <MapPin className="h-4 w-4" />
                    <span>{formData.location}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600">
                    <Users className="h-4 w-4" />
                    <span>{formData.companySize} employees</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600">
                    <Globe className="h-4 w-4" />
                    <a href={formData.website} className="text-teal-600 hover:underline">
                      {formData.website.replace('https://', '')}
                    </a>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Profile Completeness</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Overall</span>
                    <span className="text-sm font-medium text-teal-600">85%</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-teal-500 rounded-full" style={{ width: '85%' }} />
                  </div>
                  <div className="text-xs text-gray-500">
                    Add a logo and more benefits to complete your profile
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </EmployerLayout>
  );
}
