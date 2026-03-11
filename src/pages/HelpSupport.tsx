import { Link } from 'react-router-dom';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  HelpCircle,
  Mail,
  MessageSquare,
  FileText,
  Users,
  Briefcase,
  Shield,
  Clock,
  Phone,
  ArrowRight,
  AlertCircle,
  Send
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { apiUrl } from '@/lib/config';

export default function HelpSupport() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await fetch(apiUrl('/api/queries'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          subject: formData.subject,
          message: formData.message,
        }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success('Message sent successfully! We\'ll get back to you soon.');
        setFormData({ name: '', email: '', subject: '', message: '' });
      } else {
        throw new Error(data.message || 'Failed to send message');
      }
    } catch (error) {
      console.error('Error submitting contact form:', error);
      toast.error('Failed to send message. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const faqs = [
    {
      question: "How do I create a candidate account?",
      answer: "Click on 'Sign Up' in the navigation or footer, select 'Candidate', and fill out the registration form with your details."
    },
    {
      question: "How do I apply for jobs?",
      answer: "Browse available jobs, click on a job you're interested in, and use the 'Apply Now' button to submit your application."
    },
    {
      question: "How do I post a job as a recruiter?",
      answer: "🎉 It's completely FREE and requires NO verification! Anyone can register as a recruiter instantly and start posting unlimited jobs with zero cost. Simply register, login to your dashboard, and click 'Post a Job' to create and publish job listings."
    },
    {
      question: "Is job posting really free forever?",
      answer: "✅ YES! We offer 100% FREE job posting with no hidden fees, no monthly subscriptions, and no payment required ever. Post as many jobs as you want - it's completely free for all recruiters!"
    },
    {
      question: "How do I update my profile?",
      answer: "Login to your account, go to your dashboard, and navigate to the profile section to update your information."
    },
    {
      question: "What should I do if I forget my password?",
      answer: "Contact our admin team using the contact form below. Provide your registered email address and they'll help you reset your password."
    }
  ];

  const contactMethods = [
    {
      icon: Mail,
      title: "Email Support",
      description: "Send us an email and we'll respond within 24 hours",
      contact: "support@jobsetal.com",
      available: "Mon-Fri, 9AM-6PM"
    },
    {
      icon: MessageSquare,
      title: "Live Chat",
      description: "Get instant help from our support team",
      contact: "Available 24/7",
      available: "Always online"
    },
    {
      icon: Phone,
      title: "Phone Support",
      description: "Speak directly with our support specialists",
      contact: "+1 (555) 123-4567",
      available: "Mon-Fri, 9AM-6PM"
    }
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-gradient-to-br from-blue-50 to-indigo-100 py-8 md:py-16">
          <div className="container mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto">
              <div className="flex justify-center mb-4 md:mb-6">
                <div className="bg-blue-600 text-white p-3 md:p-4 rounded-full">
                  <HelpCircle className="h-6 w-6 md:h-8 md:w-8" />
                </div>
              </div>
              <h1 className="text-2xl md:text-4xl font-bold text-gray-900 mb-3 md:mb-4">
                Help & Support Center
              </h1>
              <p className="text-lg md:text-xl text-gray-600 mb-6 md:mb-8">
                Find answers to your questions and get the help you need
              </p>
              <div className="flex flex-col sm:flex-row gap-3 md:gap-4 justify-center">
                <Button size="default" className="bg-blue-600 hover:bg-blue-700 md:size-lg" onClick={() => scrollToSection('contact')}>
                  <Mail className="mr-2 h-4 w-4" />
                  Contact Support
                </Button>
                <Button variant="outline" size="default" className="md:size-lg" onClick={() => scrollToSection('faq')}>
                  <FileText className="mr-2 h-4 w-4" />
                  Browse FAQs
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Quick Help Section */}
        <section className="py-8 md:py-16 bg-white">
          <div className="container mx-auto px-4">
            <div className="text-center mb-6 md:mb-12">
              <h2 className="text-xl md:text-3xl font-bold text-gray-900 mb-2 md:mb-4">Quick Help</h2>
              <p className="text-gray-600">Get started with these common tasks</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
              <Card className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="bg-green-100 p-2 rounded-lg">
                      <Users className="h-5 w-5 text-green-600" />
                    </div>
                    <CardTitle className="text-lg">For Candidates</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm text-gray-600">
                    <li>• Create your profile</li>
                    <li>• Search and apply for jobs</li>
                    <li>• Track application status</li>
                    <li>• Update your resume</li>
                  </ul>
                  <Button variant="outline" className="w-full mt-4" asChild>
                    <Link to="/register/candidate">
                      Get Started
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>

              <Card className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="bg-blue-100 p-2 rounded-lg">
                      <Briefcase className="h-5 w-5 text-blue-600" />
                    </div>
                    <CardTitle className="text-lg">For Recruiters</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm text-gray-600">
                    <li>• Post job openings</li>
                    <li>• Review applications</li>
                    <li>• Manage candidates</li>
                    <li>• Track hiring progress</li>
                  </ul>
                  <Button variant="outline" className="w-full mt-4" asChild>
                    <Link to="/register/recruiter">
                      Get Started
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>

              <Card className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="bg-purple-100 p-2 rounded-lg">
                      <Shield className="h-5 w-5 text-purple-600" />
                    </div>
                    <CardTitle className="text-lg">Account Help</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm text-gray-600">
                    <li>• Password recovery (contact admin)</li>
                    <li>• Update account info</li>
                    <li>• Privacy settings</li>
                    <li>• Account security</li>
                  </ul>
                  <Button variant="outline" className="w-full mt-4" asChild>
                    <Link to="/login">
                      Login to Account
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section id="faq" className="py-8 md:py-16 bg-gray-50">
          <div className="container mx-auto px-4">
            <div className="text-center mb-6 md:mb-12">
              <h2 className="text-xl md:text-3xl font-bold text-gray-900 mb-2 md:mb-4">Frequently Asked Questions</h2>
              <p className="text-gray-600">Find quick answers to common questions</p>
            </div>

            <div className="max-w-3xl mx-auto space-y-3 md:space-y-4">
              {faqs.map((faq, index) => (
                <Card key={index} className="hover:shadow-md transition-shadow">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-start gap-3">
                      <HelpCircle className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                      {faq.question}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-600">{faq.answer}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Contact Section */}
        <section id="contact" className="py-8 md:py-16 bg-white">
          <div className="container mx-auto px-4">
            <div className="text-center mb-6 md:mb-12">
              <h2 className="text-xl md:text-3xl font-bold text-gray-900 mb-2 md:mb-4">Contact Us</h2>
              <p className="text-gray-600">Still need help? Get in touch with our support team</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 max-w-4xl mx-auto">
              {contactMethods.map((method, index) => {
                const Icon = method.icon;
                return (
                  <Card key={index} className="text-center hover:shadow-lg transition-shadow">
                    <CardHeader>
                      <div className="flex justify-center mb-3 md:mb-4">
                        <div className="bg-blue-100 p-2 md:p-3 rounded-full">
                          <Icon className="h-5 w-5 md:h-6 md:w-6 text-blue-600" />
                        </div>
                      </div>
                      <CardTitle className="text-lg md:text-xl">{method.title}</CardTitle>
                      <CardDescription>{method.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <p className="font-medium text-gray-900">{method.contact}</p>
                        <div className="flex items-center justify-center gap-2 text-sm text-gray-600">
                          <Clock className="h-4 w-4" />
                          <span>{method.available}</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* Contact Form Section */}
        <div className="mt-8 md:mt-16 px-4">
          <Card className="max-w-2xl mx-auto">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg md:text-xl">
                <Send className="h-4 w-4 md:h-5 md:w-5" />
                Contact Us
              </CardTitle>
              <CardDescription>
                Send us a message and we'll get back to you as soon as possible.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4 md:space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name *</Label>
                    <Input
                      id="name"
                      type="text"
                      placeholder="Enter your full name"
                      value={formData.name}
                      onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address *</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="Enter your email address"
                      value={formData.email}
                      onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="subject">Subject *</Label>
                  <Input
                    id="subject"
                    type="text"
                    placeholder="What is this regarding?"
                    value={formData.subject}
                    onChange={(e) => setFormData(prev => ({ ...prev, subject: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="message">Message *</Label>
                  <Textarea
                    id="message"
                    placeholder="Please describe your question or issue in detail..."
                    rows={5}
                    value={formData.message}
                    onChange={(e) => setFormData(prev => ({ ...prev, message: e.target.value }))}
                    required
                  />
                </div>
                <Button type="submit" className="w-full" disabled={isSubmitting}>
                  {isSubmitting ? 'Sending...' : 'Send Message'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

      </main>

      <Footer />
    </div>
  );
}