import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Plus, X, Save, CheckCircle2 } from "lucide-react";
import { Separator } from "@/components/ui/separator";

const careerTwinSchema = z.object({
  personal_info: z.object({
    full_name: z.string().min(1, "Full name is required"),
    nationality: z.string().optional(),
    location: z.string().optional(),
    preferred_countries: z.array(z.string()).optional(),
    contact: z.object({
      email: z.string().email().optional(),
      linkedin: z.string().url().optional().or(z.literal("")),
    }).optional(),
  }),
  professional_summary: z.object({
    title: z.string().min(1, "Professional title is required"),
    summary: z.string().optional(),
    years_of_experience: z.number().min(0).optional(),
    career_level: z.string().optional(),
    employment_status: z.string().optional(),
    availability: z.string().optional(),
    discipline: z.enum(["mechanical", "electrical", "architectural", "structural"]).optional(),
  }),
  skills: z.object({
    technical_skills: z.record(z.array(z.string())).optional(),
    soft_skills: z.array(z.string()).optional(),
  }).optional(),
  certifications: z.array(z.object({
    name: z.string(),
    year: z.number(),
  })).optional(),
  projects: z.array(z.object({
    project_name: z.string(),
    role: z.string(),
    scope: z.array(z.string()).optional(),
    tools_used: z.array(z.string()).optional(),
    project_size: z.string().optional(),
    year: z.number(),
    key_achievements: z.array(z.string()).optional(),
  })).optional(),
  career_preferences: z.object({
    desired_roles: z.array(z.string()).optional(),
    industries: z.array(z.string()).optional(),
    salary_expectation_usd: z.tuple([z.number(), z.number()]).optional(),
    work_mode: z.string().optional(),
    preferred_team_culture: z.array(z.string()).optional(),
  }).optional(),
});

type CareerTwinFormData = z.infer<typeof careerTwinSchema>;

interface CareerDigitalTwinEditorProps {
  initialData?: Partial<CareerTwinFormData>;
  onSave: (data: any) => Promise<void>;
  isComplete?: boolean;
}

export function CareerDigitalTwinEditor({ initialData, onSave, isComplete = false }: CareerDigitalTwinEditorProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [technicalSkillsCategories, setTechnicalSkillsCategories] = useState<string[]>(
    initialData?.skills?.technical_skills ? Object.keys(initialData.skills.technical_skills) : []
  );
  const { toast } = useToast();

  const getFormDefaults = (data?: Partial<CareerTwinFormData>) => ({
    personal_info: {
      full_name: data?.personal_info?.full_name || "",
      nationality: data?.personal_info?.nationality || "",
      location: data?.personal_info?.location || "",
      preferred_countries: data?.personal_info?.preferred_countries || [],
      contact: {
        email: data?.personal_info?.contact?.email || "",
        linkedin: data?.personal_info?.contact?.linkedin || "",
      },
    },
    professional_summary: {
      title: data?.professional_summary?.title || "",
      summary: data?.professional_summary?.summary || "",
      years_of_experience: data?.professional_summary?.years_of_experience || 0,
      career_level: data?.professional_summary?.career_level || "",
      employment_status: data?.professional_summary?.employment_status || "",
      availability: data?.professional_summary?.availability || "",
      discipline: data?.professional_summary?.discipline,
    },
    skills: {
      technical_skills: data?.skills?.technical_skills || {},
      soft_skills: data?.skills?.soft_skills || [],
    },
    certifications: data?.certifications || [],
    projects: data?.projects || [],
    career_preferences: {
      desired_roles: data?.career_preferences?.desired_roles || [],
      industries: data?.career_preferences?.industries || [],
      salary_expectation_usd: data?.career_preferences?.salary_expectation_usd,
      work_mode: data?.career_preferences?.work_mode || "",
      preferred_team_culture: data?.career_preferences?.preferred_team_culture || [],
    },
  });

  const form = useForm<CareerTwinFormData>({
    resolver: zodResolver(careerTwinSchema),
    defaultValues: getFormDefaults(initialData),
  });

  useEffect(() => {
    if (initialData?.personal_info?.full_name || initialData?.professional_summary?.title) {
      const newDefaults = getFormDefaults(initialData);
      form.reset(newDefaults);
      if (initialData.skills?.technical_skills) {
        setTechnicalSkillsCategories(Object.keys(initialData.skills.technical_skills));
      }
    }
  }, [
    initialData?.personal_info?.full_name,
    initialData?.personal_info?.contact?.email,
    initialData?.professional_summary?.title,
    initialData?.professional_summary?.discipline,
  ]);

  const onSubmit = async (data: CareerTwinFormData) => {
    setIsSaving(true);
    try {
      await onSave(data);
      toast({
        title: "Success",
        description: "Your career digital twin has been saved!",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to save. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <h2 className="text-3xl font-bold">Build Your Career Digital Twin</h2>
          {isComplete && (
            <CheckCircle2 className="h-6 w-6 text-green-500" data-testid="icon-twin-complete" />
          )}
        </div>
        <p className="text-muted-foreground">
          Review and complete your professional profile. All fields help us match you with the right opportunities.
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          {/* Personal Information */}
          <Card>
            <CardHeader>
              <CardTitle>Personal Information</CardTitle>
              <CardDescription>Basic details about you</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="personal_info.full_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Full Name *</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Islam Khairy" data-testid="input-full-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="personal_info.nationality"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nationality</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Egyptian" data-testid="input-nationality" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="personal_info.location"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Location</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Cairo, Egypt" data-testid="input-location" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="personal_info.contact.email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input {...field} type="email" placeholder="your.email@example.com" data-testid="input-contact-email" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="personal_info.contact.linkedin"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>LinkedIn</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="https://linkedin.com/in/yourprofile" data-testid="input-linkedin" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          {/* Professional Summary */}
          <Card>
            <CardHeader>
              <CardTitle>Professional Summary</CardTitle>
              <CardDescription>Your current role and expertise</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="professional_summary.title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Professional Title *</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Mechanical BIM Engineer" data-testid="input-title" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="professional_summary.discipline"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Discipline</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-discipline">
                          <SelectValue placeholder="Select your discipline" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="mechanical">Mechanical</SelectItem>
                        <SelectItem value="electrical">Electrical</SelectItem>
                        <SelectItem value="architectural">Architectural</SelectItem>
                        <SelectItem value="structural">Structural</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="professional_summary.summary"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Professional Summary</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        placeholder="Brief description of your expertise and specialization..."
                        rows={4}
                        data-testid="textarea-summary"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="professional_summary.years_of_experience"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Years of Experience</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="number"
                          min="0"
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                          data-testid="input-years-experience"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="professional_summary.career_level"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Career Level</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Intermediate" data-testid="input-career-level" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="professional_summary.availability"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Availability</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Immediately" data-testid="input-availability" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          {/* Save Button */}
          <div className="flex justify-end gap-4">
            <Button
              type="submit"
              disabled={isSaving}
              size="lg"
              className="rounded-full px-8"
              data-testid="button-save-career-twin"
            >
              {isSaving ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-5 w-5" />
                  Save Career Digital Twin
                </>
              )}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
