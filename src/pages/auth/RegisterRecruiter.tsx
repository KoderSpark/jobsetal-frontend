import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { Building2, User, Mail, ArrowRight, ArrowLeft, Eye, EyeOff, Users, Globe, Phone, Briefcase } from 'lucide-react';
import { Header } from '@/components/layout/Header';

export default function RegisterRecruiter() {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    // Account Details
    email: '',
    password: '',
    confirmPassword: '',

    // Personal Details
    name: '',
    contactNumber: '',
    designation: '',

    // Company Details
    companyName: '',
    companyWebsite: '',
    companyIndustry: '',
    companySize: '',
    companyLocation: '',

    // Hiring Preferences
    departments: [] as string[],
    jobTypes: [] as string[],
    hiringFrequency: '',

    // Social Media
    linkedin: '',
    twitter: '',
    facebook: '',
    instagram: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [customIndustry, setCustomIndustry] = useState('');
  const [showCustomIndustry, setShowCustomIndustry] = useState(false);
  const [loading, setLoading] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const isCustom = formData.companyIndustry && !industries.includes(formData.companyIndustry) && formData.companyIndustry !== 'Other';
    setShowCustomIndustry(isCustom);
    if (isCustom) {
      setCustomIndustry(formData.companyIndustry);
    } else if (!isCustom && customIndustry) {
      setCustomIndustry('');
    }
  }, [formData.companyIndustry]);

  const industries = [
    'IT & Software',
    'Healthcare',
    'Education',
    'Finance',
    'Manufacturing',
    'Retail',
    'Consulting',
    'Media & Entertainment',
    'Real Estate',
    'Transportation',
    'Food & Beverage',
    'Other'
  ];

  const companySizes = [
    '1-10',
    '11-50',
    '51-200',
    '201-500',
    '501-1000',
    '1000+'
  ];

  const jobTypes = [
    'internship',
    'full-time',
    'part-time',
    'contract',
    'remote',
    'hybrid',
    'onsite'
  ];

  const hiringFrequencies = [
    'one-time',
    'monthly',
    'quarterly',
    'ongoing'
  ];

  const handleDepartmentChange = (department: string, checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      departments: checked
        ? [...prev.departments, department]
        : prev.departments.filter(d => d !== department)
    }));
  };

  const handleJobTypeChange = (jobType: string, checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      jobTypes: checked
        ? [...prev.jobTypes, jobType]
        : prev.jobTypes.filter(jt => jt !== jobType)
    }));
  };

  const steps = [
    { number: 1, title: 'Account Details', icon: Mail },
    { number: 2, title: 'Personal Info', icon: User },
    { number: 3, title: 'Company Info', icon: Building2 },
    { number: 4, title: 'Hiring Preferences', icon: Users },
    { number: 5, title: 'Social Profiles', icon: Globe }
  ];

  const validateStep = (step: number) => {
    switch (step) {
      case 1: // Account Details
        if (!formData.email) {
          toast.error('Please enter your email address');
          return false;
        }
        if (!formData.password || !formData.confirmPassword) {
          toast.error('Please set a password');
          return false;
        }
        if (formData.password !== formData.confirmPassword) {
          toast.error('Passwords do not match');
          return false;
        }
        if (formData.password.length < 6) {
          toast.error('Password must be at least 6 characters');
          return false;
        }
        break;
      case 2: // Personal Details
        if (!formData.name || !formData.contactNumber || !formData.designation) {
          toast.error('Please fill in all required personal details');
          return false;
        }
        break;
      case 3: // Company Details
        if (!formData.companyName || !formData.companyWebsite || !formData.companyIndustry || !formData.companySize || !formData.companyLocation) {
          toast.error('Please fill in all required company details');
          return false;
        }
        break;
      case 4: // Hiring Preferences
        if (formData.departments.length === 0 || formData.jobTypes.length === 0 || !formData.hiringFrequency) {
          toast.error('Please specify your hiring preferences');
          return false;
        }
        break;
      case 5: // Social Media
        if (!formData.linkedin) {
          toast.error('LinkedIn profile is required');
          return false;
        }
        break;
    }
    return true;
  };

  const nextStep = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const prevStep = () => {
    setCurrentStep(prev => prev - 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateStep(5)) return;

    setLoading(true);

    try {
      await register({
        name: formData.name,
        email: formData.email,
        password: formData.password,
        role: 'recruiter',
        companyName: formData.companyName,
        companyWebsite: formData.companyWebsite,
        companyIndustry: formData.companyIndustry,
        companySize: formData.companySize,
        companyLocation: formData.companyLocation,
        contactNumber: formData.contactNumber,
        designation: formData.designation,
        linkedin: formData.linkedin,
        twitter: formData.twitter,
        facebook: formData.facebook,
        instagram: formData.instagram,
        departments: formData.departments.join(', '),
        jobTypes: formData.jobTypes,
        hiringFrequency: formData.hiringFrequency,
      } as any);
      toast.success('Registration submitted! Your account is pending admin approval.');
      navigate('/login');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-3.5 sm:space-y-4">
            <div className="text-center mb-5 sm:mb-6">
              <Mail className="h-7 w-7 sm:h-8 sm:w-8 mx-auto mb-2 text-green-600" />
              <h3 className="text-base sm:text-lg font-semibold">Account Details</h3>
              <p className="text-xs sm:text-sm text-muted-foreground">Set up your login credentials</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm font-medium">
                Official Email *
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="enter your email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
                className="h-10 sm:h-11 px-3 sm:px-4 text-sm sm:text-base"
              />
              <p className="text-xs text-muted-foreground">This email will be used for login</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-sm font-medium">
                Password *
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="enter your password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                  className="h-10 sm:h-11 pr-9 sm:pr-10 px-3 sm:px-4 text-sm sm:text-base"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="text-xs text-muted-foreground">Must be at least 6 characters long</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword" className="text-sm font-medium">
                Confirm Password *
              </Label>
              <div className="relative">
                <Input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="re-enter your password"
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                  required
                  className="h-10 sm:h-11 pr-9 sm:pr-10 px-3 sm:px-4 text-sm sm:text-base"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-3.5 sm:space-y-4">
            <div className="text-center mb-5 sm:mb-6">
              <User className="h-7 w-7 sm:h-8 sm:w-8 mx-auto mb-2 text-green-600" />
              <h3 className="text-base sm:text-lg font-semibold">Personal Information</h3>
              <p className="text-xs sm:text-sm text-muted-foreground">Tell us about yourself</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="name" className="text-sm font-medium">
                Full Name *
              </Label>
              <Input
                id="name"
                placeholder="enter your full name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                className="h-10 sm:h-11 px-3 sm:px-4 text-sm sm:text-base"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="contactNumber" className="text-sm font-medium">
                Phone Number *
              </Label>
              <Input
                id="contactNumber"
                type="tel"
                placeholder="enter your phone number"
                value={formData.contactNumber}
                onChange={(e) => setFormData({ ...formData, contactNumber: e.target.value })}
                required
                className="h-10 sm:h-11 px-3 sm:px-4 text-sm sm:text-base"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="designation" className="text-sm font-medium">
                Job Title *
              </Label>
              <Input
                id="designation"
                placeholder="enter your job title"
                value={formData.designation}
                onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                required
                className="h-10 sm:h-11 px-3 sm:px-4 text-sm sm:text-base"
              />
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-3.5 sm:space-y-4">
            <div className="text-center mb-5 sm:mb-6">
              <Building2 className="h-7 w-7 sm:h-8 sm:w-8 mx-auto mb-2 text-green-600" />
              <h3 className="text-base sm:text-lg font-semibold">Company Information</h3>
              <p className="text-xs sm:text-sm text-muted-foreground">Tell us about your company</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="companyName" className="text-sm font-medium">
                Company Name *
              </Label>
              <Input
                id="companyName"
                placeholder="enter your company name"
                value={formData.companyName}
                onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                required
                className="h-10 sm:h-11 px-3 sm:px-4 text-sm sm:text-base"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="companyWebsite" className="text-sm font-medium">
                Company Website *
              </Label>
              <Input
                id="companyWebsite"
                type="url"
                placeholder="enter your company website"
                value={formData.companyWebsite}
                onChange={(e) => setFormData({ ...formData, companyWebsite: e.target.value })}
                required
                className="h-10 sm:h-11 px-3 sm:px-4 text-sm sm:text-base"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="companyIndustry" className="text-sm font-medium">
                Industry *
              </Label>
              <Select 
                value={showCustomIndustry ? 'Other' : formData.companyIndustry} 
                onValueChange={(value) => {
                  if (value === 'Other') {
                    setShowCustomIndustry(true);
                    setFormData({ ...formData, companyIndustry: customIndustry });
                  } else {
                    setShowCustomIndustry(false);
                    setCustomIndustry('');
                    setFormData({ ...formData, companyIndustry: value });
                  }
                }}
              >
                <SelectTrigger className="h-10 sm:h-11 text-sm sm:text-base">
                  <SelectValue placeholder="select your industry" />
                </SelectTrigger>
                <SelectContent>
                  {industries.map((industry) => (
                    <SelectItem key={industry} value={industry}>
                      {industry}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {showCustomIndustry && (
                <Input
                  placeholder="Please specify your industry"
                  value={customIndustry}
                  onChange={(e) => {
                    setCustomIndustry(e.target.value);
                    setFormData({ ...formData, companyIndustry: e.target.value });
                  }}
                  className="mt-2 h-10 sm:h-11 px-3 sm:px-4 text-sm sm:text-base"
                />
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="companySize" className="text-sm font-medium">
                Company Size *
              </Label>
              <Select value={formData.companySize} onValueChange={(value) => setFormData({ ...formData, companySize: value })}>
                <SelectTrigger className="h-10 sm:h-11 text-sm sm:text-base">
                  <SelectValue placeholder="select your company size" />
                </SelectTrigger>
                <SelectContent>
                  {companySizes.map((size) => (
                    <SelectItem key={size} value={size}>
                      {size} employees
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="companyLocation" className="text-sm font-medium">
                HQ Location *
              </Label>
              <Input
                id="companyLocation"
                placeholder="enter your HQ location"
                value={formData.companyLocation}
                onChange={(e) => setFormData({ ...formData, companyLocation: e.target.value })}
                required
                className="h-10 sm:h-11 px-3 sm:px-4 text-sm sm:text-base"
              />
            </div>
          </div>
        );

      case 4:
        return (
          <div className="space-y-3.5 sm:space-y-4">
            <div className="text-center mb-5 sm:mb-6">
              <Users className="h-7 w-7 sm:h-8 sm:w-8 mx-auto mb-2 text-green-600" />
              <h3 className="text-base sm:text-lg font-semibold">Hiring Preferences</h3>
              <p className="text-xs sm:text-sm text-muted-foreground">Tell us about your hiring needs</p>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium">
                Departments/Roles You Hire For *
              </Label>
              <Input
                placeholder="enter departments you hire for"
                value={formData.departments.join(', ')}
                onChange={(e) => setFormData({ ...formData, departments: e.target.value.split(',').map(d => d.trim()).filter(d => d) })}
                className="h-10 sm:h-11 px-3 sm:px-4 text-sm sm:text-base"
              />
              <p className="text-xs text-muted-foreground">Separate multiple departments with commas</p>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium">
                Preferred Job Types *
              </Label>
              <div className="grid grid-cols-2 gap-3">
                {jobTypes.map((type) => (
                  <div key={type} className="flex items-center space-x-2">
                    <Checkbox
                      id={type}
                      checked={formData.jobTypes.includes(type)}
                      onCheckedChange={(checked) => handleJobTypeChange(type, checked as boolean)}
                    />
                    <Label htmlFor={type} className="text-sm font-normal capitalize">
                      {type}
                    </Label>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="hiringFrequency" className="text-sm font-medium">
                Average Hiring Frequency *
              </Label>
              <Select value={formData.hiringFrequency} onValueChange={(value) => setFormData({ ...formData, hiringFrequency: value })}>
                <SelectTrigger className="h-10 sm:h-11 text-sm sm:text-base">
                  <SelectValue placeholder="select your hiring frequency" />
                </SelectTrigger>
                <SelectContent>
                  {hiringFrequencies.map((freq) => (
                    <SelectItem key={freq} value={freq}>
                      {freq.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        );

      case 5:
        return (
          <div className="space-y-3.5 sm:space-y-4">
            <div className="text-center mb-5 sm:mb-6">
              <Globe className="h-7 w-7 sm:h-8 sm:w-8 mx-auto mb-2 text-green-600" />
              <h3 className="text-base sm:text-lg font-semibold">Social Profiles</h3>
              <p className="text-xs sm:text-sm text-muted-foreground">Connect your professional profiles</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="linkedin" className="text-sm font-medium">
                LinkedIn Profile *
              </Label>
              <Input
                id="linkedin"
                placeholder="enter your LinkedIn profile URL"
                value={formData.linkedin}
                onChange={(e) => setFormData({ ...formData, linkedin: e.target.value })}
                required
                className="h-10 sm:h-11 px-3 sm:px-4 text-sm sm:text-base"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="twitter" className="text-sm font-medium">
                Twitter Profile
              </Label>
              <Input
                id="twitter"
                placeholder="enter your Twitter profile URL"
                value={formData.twitter}
                onChange={(e) => setFormData({ ...formData, twitter: e.target.value })}
                className="h-10 sm:h-11 px-3 sm:px-4 text-sm sm:text-base"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="facebook" className="text-sm font-medium">
                Facebook Profile
              </Label>
              <Input
                id="facebook"
                placeholder="enter your Facebook profile URL"
                value={formData.facebook}
                onChange={(e) => setFormData({ ...formData, facebook: e.target.value })}
                className="h-10 sm:h-11 px-3 sm:px-4 text-sm sm:text-base"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="instagram" className="text-sm font-medium">
                Instagram Profile
              </Label>
              <Input
                id="instagram"
                placeholder="enter your Instagram profile URL"
                value={formData.instagram}
                onChange={(e) => setFormData({ ...formData, instagram: e.target.value })}
                className="h-10 sm:h-11 px-3 sm:px-4 text-sm sm:text-base"
              />
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      
      {/* Background Design Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 -left-10 w-72 h-72 bg-green-200 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob"></div>
        <div className="absolute top-1/2 -right-10 w-72 h-72 bg-emerald-200 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-2000"></div>
        <div className="absolute bottom-1/4 left-1/2 w-72 h-72 bg-teal-200 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-4000"></div>
      </div>

      <div className="flex-1 flex items-center justify-center p-3 sm:p-4 md:p-6 relative z-10">
        <div className="w-full max-w-2xl">
          {/* Header Section */}
          <div className="text-center mb-6 sm:mb-8">
            <div className="flex justify-center mb-4">
              <div className="bg-gradient-to-br from-blue-500 to-indigo-600 text-white p-2.5 sm:p-3 rounded-xl">
                <Briefcase className="h-6 w-6" />
              </div>
            </div>
            <h1 className="text-2xl sm:text-3xl md:text-3xl font-bold tracking-tight mb-2">
              Register as Recruiter
            </h1>
            <p className="text-base sm:text-lg text-muted-foreground">
              <span className="font-semibold text-green-600">🎉 FREE FOREVER!</span> Post unlimited jobs with zero fees. No verification required - anyone can start hiring instantly.
            </p>
          </div>

          {/* Progress Steps */}
          <div className="flex justify-center mb-6">
            <div className="flex flex-col items-center space-y-2 w-full max-w-md">
              {/* Circles with inline connectors between them */}
              <div className="flex items-center w-full">
                {steps.map((step, index) => (
                  <React.Fragment key={step.number}>
                    <div className="flex flex-col items-center">
                      <div
                        className={`flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full border-2 ${
                          currentStep >= step.number
                            ? 'bg-green-500 border-green-500 text-white'
                            : 'border-muted-foreground/30 text-muted-foreground'
                        }`}
                      >
                        <step.icon className="h-4 w-4" />
                      </div>
                    </div>
                    {index < steps.length - 1 && (
                      <div
                        className={`flex-1 h-1 mx-2 ${
                          currentStep > step.number ? 'bg-green-500' : 'bg-muted-foreground/30'
                        }`}
                      />
                    )}
                  </React.Fragment>
                ))}
              </div>
              
              {/* Step Labels aligned directly under each circle (centered) */}
              <div className="flex w-full mt-2">
                {steps.map((step, index) => (
                  <React.Fragment key={step.number}>
                    <div className="flex flex-col items-center" style={{ width: '2.5rem' }}>
                      <span
                        className={`text-xs font-medium text-center ${
                          currentStep === step.number ? 'text-green-600' : 'text-muted-foreground'
                        }`}
                        aria-current={currentStep === step.number ? 'step' : undefined}
                      >
                        {step.title}
                      </span>
                    </div>
                    {index < steps.length - 1 && (
                      <div className="flex-1" />
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>

          {/* Registration Card */}
          <Card className="border-0 shadow-lg">
            <CardContent className="p-4 sm:p-6">
              <form onSubmit={handleSubmit}>
                {renderStepContent()}

                <div className="flex justify-between mt-6 sm:mt-8">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={prevStep}
                    disabled={currentStep === 1}
                    className="flex items-center gap-2 h-10 sm:h-11 text-sm sm:text-base"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Previous
                  </Button>

                  {currentStep < steps.length ? (
                    <Button
                      type="button"
                      onClick={nextStep}
                      className="flex items-center gap-2 h-10 sm:h-11 text-sm sm:text-base bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
                    >
                      Next
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  ) : (
                    <Button
                      type="submit"
                      disabled={loading}
                      className="flex items-center gap-2 h-10 sm:h-11 text-sm sm:text-base bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
                    >
                      {loading ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          Submitting...
                        </>
                      ) : (
                        <>
                          Submit for Approval
                          <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </form>

              {/* Free Posting Highlight */}
              <div className="mt-5 sm:mt-6 p-4 bg-red-50 border-2 border-red-200 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <div className="bg-green-500 text-white p-1.5 rounded-full">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <h4 className="font-semibold text-red-800">Recruiters applications will be checked and approved by admin</h4>
                </div>
                
              </div>

              <div className="mt-5 sm:mt-6 pt-4 border-t border-border">
                <div className="text-center">
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    Already have an account?{' '}
                    <Link to="/recruiter/login" className="text-primary hover:underline font-medium">
                      Sign in as Recruiter
                    </Link>
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
