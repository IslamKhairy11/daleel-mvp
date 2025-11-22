import { Mail, MapPin, Linkedin, Phone } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

export default function Contact() {
  const { toast } = useToast();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    toast({
      title: "Message Sent!",
      description: "Thank you for reaching out. We'll get back to you soon.",
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-purple-50">
      <div className="container mx-auto px-4 py-16 max-w-6xl">
        <div className="text-center mb-16">
          <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-purple-600 to-purple-800 bg-clip-text text-transparent">
            Get in Touch
          </h1>
          <p className="text-xl text-gray-600">
            Have questions? We'd love to hear from you.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 mb-16">
          <Card data-testid="card-contact-info">
            <CardHeader>
              <CardTitle className="text-2xl">Contact Information</CardTitle>
              <CardDescription>Reach out to us through any of these channels</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-start gap-4" data-testid="contact-email">
                <Mail className="w-6 h-6 text-purple-600 mt-1" />
                <div>
                  <h3 className="font-semibold mb-1">Email</h3>
                  <a href="mailto:contact@daleel.ai" className="text-gray-600 hover:text-purple-600">
                    contact@daleel.ai
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-4" data-testid="contact-location">
                <MapPin className="w-6 h-6 text-purple-600 mt-1" />
                <div>
                  <h3 className="font-semibold mb-1">Headquarters</h3>
                  <p className="text-gray-600">MENA Region</p>
                  <p className="text-gray-600">Serving UAE, KSA, and Egypt</p>
                </div>
              </div>

              <div className="flex items-start gap-4" data-testid="contact-linkedin">
                <Linkedin className="w-6 h-6 text-purple-600 mt-1" />
                <div>
                  <h3 className="font-semibold mb-1">LinkedIn</h3>
                  <a href="https://linkedin.com/company/daleel-ai" target="_blank" rel="noopener noreferrer" className="text-gray-600 hover:text-purple-600">
                    Connect with us on LinkedIn
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-4" data-testid="contact-founder">
                <Phone className="w-6 h-6 text-purple-600 mt-1" />
                <div>
                  <h3 className="font-semibold mb-1">Founder</h3>
                  <p className="text-gray-600">Islam El Zaghal, CEO</p>
                  <p className="text-sm text-gray-500">Mechanical BIM Engineer, Contech Founder</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card data-testid="card-contact-form">
            <CardHeader>
              <CardTitle className="text-2xl">Send Us a Message</CardTitle>
              <CardDescription>Fill out the form and we'll respond within 24 hours</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="name">Name *</Label>
                  <Input 
                    id="name" 
                    type="text" 
                    placeholder="Your full name" 
                    required 
                    data-testid="input-name"
                  />
                </div>

                <div>
                  <Label htmlFor="email">Email *</Label>
                  <Input 
                    id="email" 
                    type="email" 
                    placeholder="your.email@company.com" 
                    required 
                    data-testid="input-email"
                  />
                </div>

                <div>
                  <Label htmlFor="company">Company</Label>
                  <Input 
                    id="company" 
                    type="text" 
                    placeholder="Your company name" 
                    data-testid="input-company"
                  />
                </div>

                <div>
                  <Label htmlFor="role">I am a...</Label>
                  <select 
                    id="role" 
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-600"
                    data-testid="select-role"
                  >
                    <option value="">Select your role</option>
                    <option value="talent">Talent/Job Seeker</option>
                    <option value="employer">Employer/Hiring Manager</option>
                    <option value="investor">Investor</option>
                    <option value="partner">Potential Partner</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <Label htmlFor="message">Message *</Label>
                  <Textarea 
                    id="message" 
                    placeholder="Tell us how we can help you..." 
                    required 
                    rows={5}
                    data-testid="textarea-message"
                  />
                </div>

                <Button 
                  type="submit" 
                  className="w-full bg-purple-600 hover:bg-purple-700"
                  data-testid="button-submit-contact"
                >
                  Send Message
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        <section className="bg-purple-600 text-white rounded-lg p-8 text-center">
          <h2 className="text-2xl font-bold mb-4">Interested in Partnership or Investment?</h2>
          <p className="mb-6">
            We're always looking for strategic partners and investors who share our vision of transforming AEC hiring in MENA.
          </p>
          <Button 
            variant="secondary" 
            size="lg"
            data-testid="button-partnership"
          >
            Schedule a Meeting
          </Button>
        </section>
      </div>
    </div>
  );
}
