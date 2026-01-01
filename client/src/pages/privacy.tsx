import { Link } from "wouter";
import { ArrowLeft } from "lucide-react";

export default function PrivacyPolicy() {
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
          <h1 className="text-3xl font-bold text-gray-900 mb-2" data-testid="text-privacy-title">Privacy Policy</h1>
          <p className="text-gray-500 mb-8">Last updated: January 1, 2026</p>

          <div className="prose prose-gray max-w-none">
            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">1. Introduction</h2>
              <p className="text-gray-600 mb-4">
                Welcome to Daleel.ai ("we," "our," or "us"). We are committed to protecting your personal information and your right to privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our platform.
              </p>
              <p className="text-gray-600">
                By using Daleel.ai, you agree to the collection and use of information in accordance with this policy.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">2. Information We Collect</h2>
              <h3 className="text-lg font-medium text-gray-800 mb-2">2.1 Personal Information</h3>
              <p className="text-gray-600 mb-4">When you register for an account, we may collect:</p>
              <ul className="list-disc pl-6 text-gray-600 mb-4">
                <li>Name and email address</li>
                <li>Professional information (job title, company, experience)</li>
                <li>Educational background</li>
                <li>Skills and certifications</li>
                <li>Profile photos</li>
              </ul>

              <h3 className="text-lg font-medium text-gray-800 mb-2">2.2 Information from Third-Party Services</h3>
              <p className="text-gray-600 mb-4">When you connect third-party accounts (LinkedIn, GitHub, Google, Autodesk), we may collect:</p>
              <ul className="list-disc pl-6 text-gray-600 mb-4">
                <li>Profile information from connected platforms</li>
                <li>Professional history and experience</li>
                <li>Technical skills and project data</li>
                <li>Calendar availability (if authorized)</li>
              </ul>

              <h3 className="text-lg font-medium text-gray-800 mb-2">2.3 Automatically Collected Information</h3>
              <ul className="list-disc pl-6 text-gray-600">
                <li>Device and browser information</li>
                <li>IP address and location data</li>
                <li>Usage patterns and analytics</li>
                <li>Cookies and similar technologies</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">3. How We Use Your Information</h2>
              <p className="text-gray-600 mb-4">We use the collected information to:</p>
              <ul className="list-disc pl-6 text-gray-600">
                <li>Create and manage your Career Digital Twin profile</li>
                <li>Match talent with relevant job opportunities</li>
                <li>Provide AI-powered career insights and recommendations</li>
                <li>Verify skills and professional credentials</li>
                <li>Communicate with you about opportunities and platform updates</li>
                <li>Improve our services and user experience</li>
                <li>Ensure platform security and prevent fraud</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">4. Information Sharing</h2>
              <p className="text-gray-600 mb-4">We may share your information with:</p>
              <ul className="list-disc pl-6 text-gray-600 mb-4">
                <li><strong>Employers:</strong> When you apply for jobs or match with opportunities</li>
                <li><strong>Service Providers:</strong> Third parties that help us operate our platform</li>
                <li><strong>Legal Requirements:</strong> When required by law or to protect our rights</li>
              </ul>
              <p className="text-gray-600">
                We do not sell your personal information to third parties.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">5. Data Security</h2>
              <p className="text-gray-600">
                We implement appropriate technical and organizational measures to protect your personal information against unauthorized access, alteration, disclosure, or destruction. This includes encryption, secure servers, and regular security assessments.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">6. Your Rights</h2>
              <p className="text-gray-600 mb-4">You have the right to:</p>
              <ul className="list-disc pl-6 text-gray-600">
                <li>Access your personal data</li>
                <li>Correct inaccurate information</li>
                <li>Request deletion of your data</li>
                <li>Withdraw consent for data processing</li>
                <li>Export your data in a portable format</li>
                <li>Disconnect third-party integrations at any time</li>
              </ul>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">7. Third-Party Services</h2>
              <p className="text-gray-600">
                Our platform integrates with third-party services including Google, LinkedIn, GitHub, and Autodesk. These services have their own privacy policies, and we encourage you to review them. We only access information you authorize through OAuth consent flows.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">8. Data Retention</h2>
              <p className="text-gray-600">
                We retain your personal information for as long as your account is active or as needed to provide our services. You can request deletion of your account and associated data at any time by contacting us.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">9. Children's Privacy</h2>
              <p className="text-gray-600">
                Our services are not intended for individuals under the age of 18. We do not knowingly collect personal information from children.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">10. Changes to This Policy</h2>
              <p className="text-gray-600">
                We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page and updating the "Last updated" date.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-4">11. Contact Us</h2>
              <p className="text-gray-600">
                If you have any questions about this Privacy Policy, please contact us at:
              </p>
              <p className="text-gray-600 mt-2">
                <strong>Email:</strong> privacy@daleel.ai<br />
                <strong>Website:</strong> https://daleel.ai
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
