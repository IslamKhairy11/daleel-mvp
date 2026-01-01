import { Link } from "wouter";
import { ArrowLeft } from "lucide-react";

export default function TermsOfService() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 py-12">
        <Link href="/">
          <a className="inline-flex items-center text-teal-600 hover:text-teal-700 mb-8" data-testid="link-back-home">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Home
          </a>
        </Link>

        <div className="bg-white rounded-lg shadow-sm p-8 md:p-12">
          <h1 className="text-3xl font-bold text-gray-900 mb-2" data-testid="text-terms-title">Terms of Service</h1>
          <p className="text-gray-500 mb-8">Last updated: January 1, 2026</p>

          <div className="prose prose-gray max-w-none">
            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">1. Acceptance of Terms</h2>
              <p className="text-gray-600">
                By accessing or using Daleel.ai ("the Platform"), you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use our services. These terms apply to all users, including talent, employers, and visitors.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">2. Description of Service</h2>
              <p className="text-gray-600 mb-4">
                Daleel.ai is a talent matching platform for the Architecture, Engineering, and Construction (AEC) industry. Our services include:
              </p>
              <ul className="list-disc pl-6 text-gray-600">
                <li>Career Digital Twin creation and management</li>
                <li>AI-powered job matching and recommendations</li>
                <li>Skill verification and assessments</li>
                <li>Integration with third-party professional platforms</li>
                <li>Employer recruitment tools and candidate discovery</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">3. User Accounts</h2>
              <h3 className="text-lg font-medium text-gray-800 mb-2">3.1 Registration</h3>
              <p className="text-gray-600 mb-4">
                To use certain features, you must register for an account. You agree to provide accurate, current, and complete information during registration and keep your account information updated.
              </p>
              
              <h3 className="text-lg font-medium text-gray-800 mb-2">3.2 Account Security</h3>
              <p className="text-gray-600 mb-4">
                You are responsible for maintaining the confidentiality of your account credentials and for all activities under your account. Notify us immediately of any unauthorized use.
              </p>
              
              <h3 className="text-lg font-medium text-gray-800 mb-2">3.3 Account Types</h3>
              <ul className="list-disc pl-6 text-gray-600">
                <li><strong>Talent:</strong> Professionals seeking career opportunities</li>
                <li><strong>Employer:</strong> Companies recruiting AEC professionals</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">4. User Conduct</h2>
              <p className="text-gray-600 mb-4">You agree not to:</p>
              <ul className="list-disc pl-6 text-gray-600">
                <li>Provide false or misleading information</li>
                <li>Impersonate another person or entity</li>
                <li>Use the platform for unlawful purposes</li>
                <li>Attempt to gain unauthorized access to our systems</li>
                <li>Interfere with other users' use of the platform</li>
                <li>Scrape, harvest, or collect user data without permission</li>
                <li>Post spam, malware, or harmful content</li>
                <li>Violate intellectual property rights</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">5. Third-Party Integrations</h2>
              <p className="text-gray-600 mb-4">
                Our platform integrates with third-party services (Google, LinkedIn, GitHub, Autodesk, etc.) to enhance your experience. By connecting these services:
              </p>
              <ul className="list-disc pl-6 text-gray-600">
                <li>You authorize us to access data as described in OAuth consent flows</li>
                <li>You agree to comply with third-party terms of service</li>
                <li>You can disconnect integrations at any time</li>
                <li>We are not responsible for third-party service availability</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">6. Intellectual Property</h2>
              <h3 className="text-lg font-medium text-gray-800 mb-2">6.1 Our Content</h3>
              <p className="text-gray-600 mb-4">
                The Platform, including its design, features, and content, is owned by Daleel.ai and protected by intellectual property laws. You may not copy, modify, or distribute our content without permission.
              </p>
              
              <h3 className="text-lg font-medium text-gray-800 mb-2">6.2 Your Content</h3>
              <p className="text-gray-600">
                You retain ownership of content you submit. By posting content, you grant us a license to use, display, and distribute it as part of our services.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">7. AI and Automated Services</h2>
              <p className="text-gray-600 mb-4">
                Our platform uses artificial intelligence to provide services including:
              </p>
              <ul className="list-disc pl-6 text-gray-600 mb-4">
                <li>Job matching and recommendations</li>
                <li>Skill assessments and career insights</li>
                <li>Profile analysis and optimization suggestions</li>
              </ul>
              <p className="text-gray-600">
                AI-generated recommendations are advisory and should not be solely relied upon for career decisions. We continuously improve our algorithms but do not guarantee specific outcomes.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">8. Disclaimers</h2>
              <p className="text-gray-600 mb-4">
                THE PLATFORM IS PROVIDED "AS IS" WITHOUT WARRANTIES OF ANY KIND. WE DO NOT GUARANTEE:
              </p>
              <ul className="list-disc pl-6 text-gray-600">
                <li>Employment or hiring outcomes</li>
                <li>Accuracy of third-party data</li>
                <li>Uninterrupted or error-free service</li>
                <li>That matches or recommendations will meet your expectations</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">9. Limitation of Liability</h2>
              <p className="text-gray-600">
                TO THE MAXIMUM EXTENT PERMITTED BY LAW, DALEEL.AI SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES ARISING FROM YOUR USE OF THE PLATFORM, INCLUDING BUT NOT LIMITED TO LOSS OF PROFITS, DATA, OR BUSINESS OPPORTUNITIES.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">10. Indemnification</h2>
              <p className="text-gray-600">
                You agree to indemnify and hold Daleel.ai harmless from any claims, damages, or expenses arising from your use of the platform, violation of these terms, or infringement of any rights.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">11. Termination</h2>
              <p className="text-gray-600">
                We may suspend or terminate your account at any time for violation of these terms or for any other reason. You may also delete your account at any time. Upon termination, your right to use the platform ceases immediately.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">12. Modifications</h2>
              <p className="text-gray-600">
                We reserve the right to modify these Terms of Service at any time. We will notify users of material changes. Continued use of the platform after changes constitutes acceptance of the new terms.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">13. Governing Law</h2>
              <p className="text-gray-600">
                These terms shall be governed by and construed in accordance with applicable laws. Any disputes shall be resolved through arbitration or in the courts of competent jurisdiction.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-4">14. Contact Information</h2>
              <p className="text-gray-600">
                For questions about these Terms of Service, please contact us at:
              </p>
              <p className="text-gray-600 mt-2">
                <strong>Email:</strong> legal@daleel.ai<br />
                <strong>Website:</strong> https://daleel.ai
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
