import { useState, useRef, useEffect } from 'react';
import { apiUrl } from '@/lib/config';
import { useNavigate, useParams } from 'react-router-dom';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { ArrowLeft, X, ChevronRight, ChevronLeft, CheckCircle2 } from 'lucide-react';
import { Job } from '@/data/mockData';

type FormStage = 'basic' | 'details' | 'application' | 'review';

export default function PostJob() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [currentStage, setCurrentStage] = useState<FormStage>('basic');
  const [completedStages, setCompletedStages] = useState<FormStage[]>([]);
  const { id: editJobId } = useParams();
  const isEditMode = Boolean(editJobId);
  const [formData, setFormData] = useState({
    // Basic Job Info
    title: '',
    category: '',
    type: 'full-time' as Job['type'],
    workMode: 'on-site' as Job['workMode'],
    location: '',
    numberOfOpenings: '',

    // Job Details
    description: '',
    responsibilities: '',
    requiredSkills: [] as string[],
    preferredSkills: [] as string[],
    experienceRequired: '',
    educationRequirement: '',
    salary: '',
    employmentLevel: 'mid' as Job['employmentLevel'],

    // Application Info
    deadline: '',
  });

  // Auto-populate based on previous job postings (create mode), or load job for editing
  useEffect(() => {
    const load = async () => {
      if (isEditMode && editJobId) {
        try {
          const token = localStorage.getItem('token');
          if (token) {
            const res = await fetch(apiUrl(`/api/jobs/${editJobId}`));
            if (res.ok) {
              const job = await res.json();
              setFormData(prev => ({
                ...prev,
                title: job.title || '',
                category: job.category || '',
                type: job.type || 'full-time',
                workMode: job.workMode || (job.remote ? 'remote' : (prev.workMode || 'on-site')),
                location: job.location || '',
                numberOfOpenings: String(job.numberOfOpenings || prev.numberOfOpenings || ''),
                description: job.description || '',
                responsibilities: Array.isArray(job.responsibilities) ? job.responsibilities.join('\n') : (job.responsibilities || ''),
                requiredSkills: job.requiredSkills || job.tags || prev.requiredSkills,
                preferredSkills: job.preferredSkills || prev.preferredSkills,
                experienceRequired: job.experienceRequired || prev.experienceRequired,
                educationRequirement: job.educationRequirement || prev.educationRequirement,
                salary: String(job.salaryMin ?? job.salary ?? prev.salary ?? ''),
                employmentLevel: job.employmentLevel || prev.employmentLevel,
                deadline: job.deadline ? new Date(job.deadline).toISOString().split('T')[0] : (prev.deadline || ''),
              }));
              return;
            }
          }
        } catch {}
        // Fallback to localStorage if API fails
        const previousJobs = JSON.parse(localStorage.getItem('mockJobs') || '[]');
        const job = previousJobs.find((j: Job) => j.id === editJobId);
        if (job) {
          setFormData(prev => ({
            ...prev,
            title: job.title || '',
            category: job.category || '',
            type: job.type || 'full-time',
            workMode: job.workMode || 'on-site',
            location: job.location || '',
            numberOfOpenings: String(job.numberOfOpenings || ''),
            description: job.description || '',
            responsibilities: Array.isArray(job.responsibilities) ? job.responsibilities.join('\n') : (job.responsibilities || ''),
            requiredSkills: job.requiredSkills || job.tags || [],
            preferredSkills: job.preferredSkills || [],
            experienceRequired: job.experienceRequired || '',
            educationRequirement: job.educationRequirement || '',
            salary: String(job.salary ?? ''),
            employmentLevel: job.employmentLevel || 'mid',
            deadline: job.deadline ? new Date(job.deadline).toISOString().split('T')[0] : '',
          }));
        }
      } else {
        // Create mode: prefill from latest job
        const previousJobs = JSON.parse(localStorage.getItem('mockJobs') || '[]');
        const userJobs = previousJobs.filter((job: Job) => job.postedBy === user?.id);
        if (userJobs.length > 0) {
          const latestJob = userJobs[userJobs.length - 1];
          setFormData(prev => ({
            ...prev,
            category: latestJob.category || '',
            type: latestJob.type || 'full-time',
            workMode: latestJob.workMode || 'on-site',
            employmentLevel: latestJob.employmentLevel || 'mid',
            location: latestJob.location || '',
          }));
        }
      }
    };
    load();
  }, [user?.id, isEditMode, editJobId]);

  const stages: { id: FormStage; title: string; description: string }[] = [
    { id: 'basic', title: 'Basic Info', description: 'Job title & basic details' },
    { id: 'details', title: 'Job Details', description: 'Requirements & description' },
    { id: 'application', title: 'Application', description: 'Deadline & process' },
    { id: 'review', title: 'Review', description: 'Final check & submit' },
  ];

  const validateStage = (stage: FormStage): boolean => {
    switch (stage) {
      case 'basic':
        return !!(formData.title && formData.category && formData.location && formData.numberOfOpenings);
      case 'details':
        return !!(formData.description && formData.responsibilities && formData.experienceRequired && 
                 formData.educationRequirement && formData.salary && formData.requiredSkills.length > 0);
      case 'application':
        return !!(formData.deadline);
      default:
        return true;
    }
  };

  const goToNextStage = () => {
    if (!validateStage(currentStage)) {
      toast.error('Please fill all required fields before proceeding');
      return;
    }

    if (!completedStages.includes(currentStage)) {
      setCompletedStages([...completedStages, currentStage]);
    }

    const stageIndex = stages.findIndex(stage => stage.id === currentStage);
    if (stageIndex < stages.length - 1) {
      setCurrentStage(stages[stageIndex + 1].id);
    }
  };

  const goToPreviousStage = () => {
    const stageIndex = stages.findIndex(stage => stage.id === currentStage);
    if (stageIndex > 0) {
      setCurrentStage(stages[stageIndex - 1].id);
    }
  };

  const goToStage = (stage: FormStage) => {
    const stageIndex = stages.findIndex(s => s.id === stage);
    const currentStageIndex = stages.findIndex(s => s.id === currentStage);
    
    // Allow going to completed stages or previous stages
    if (completedStages.includes(stage) || stageIndex < currentStageIndex) {
      setCurrentStage(stage);
    }
  };

  const addSkill = (skillType: 'requiredSkills' | 'preferredSkills', skill: string) => {
    const trimmedSkill = skill.trim();
    if (trimmedSkill && !formData[skillType].includes(trimmedSkill)) {
      setFormData({
        ...formData,
        [skillType]: [...formData[skillType], trimmedSkill]
      });
    }
  };

  const removeSkill = (skillType: 'requiredSkills' | 'preferredSkills', skillToRemove: string) => {
    setFormData({
      ...formData,
      [skillType]: formData[skillType].filter(skill => skill !== skillToRemove)
    });
  };

  const SkillsInput = ({ 
    label, 
    skillType, 
    placeholder, 
    required = false 
  }: { 
    label: string; 
    skillType: 'requiredSkills' | 'preferredSkills'; 
    placeholder: string; 
    required?: boolean 
  }) => {
    const inputRef = useRef<HTMLInputElement>(null);

    const handleAddSkill = () => {
      const input = inputRef.current;
      if (input && input.value.trim()) {
        addSkill(skillType, input.value);
        input.value = '';
        setTimeout(() => {
          if (inputRef.current) {
            inputRef.current.focus();
          }
        }, 10);
      }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const input = e.currentTarget;
        const skill = input.value;
        if (skill.trim()) {
          addSkill(skillType, skill);
          input.value = '';
          setTimeout(() => {
            if (inputRef.current) {
              inputRef.current.focus();
            }
          }, 10);
        }
      }
    };

    return (
      <div className="space-y-2">
        <Label htmlFor={skillType}>{label} {required && '*'}</Label>
        <div className="flex gap-2">
          <Input
            ref={inputRef}
            id={skillType}
            placeholder={placeholder}
            onKeyDown={handleKeyDown}
            className="flex-1"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAddSkill}
          >
            Add
          </Button>
        </div>
        {formData[skillType].length > 0 && (
          <div className="flex flex-wrap gap-2 mt-2">
            {formData[skillType].map((skill, index) => (
              <Badge key={index} variant="secondary" className="flex items-center gap-1">
                {skill}
                <button
                  type="button"
                  onClick={() => removeSkill(skillType, skill)}
                  className="ml-1 hover:bg-secondary-foreground/20 rounded-full p-0.5"
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
        )}
      </div>
    );
  };

  // Explicit posting action for Review step only
  const postJob = async () => {
    if (currentStage !== 'review') {
      // Safety: if not on review, just advance
      goToNextStage();
      return;
    }
    setLoading(true);

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        toast.error('You must be logged in to post a job');
        navigate('/login');
        return;
      }

      // Map frontend data to backend schema (send every field)
      const jobData = {
        title: formData.title,
        company: user!.name,
        category: formData.category,
        type: formData.type,
        workMode: formData.workMode,
        remote: formData.workMode === 'remote',
        location: formData.location,
        numberOfOpenings: parseInt(formData.numberOfOpenings) || 1,
        salaryMin: parseInt(formData.salary),
        salaryMax: parseInt(formData.salary),
        description: formData.description,
        responsibilities: formData.responsibilities.split('\n').filter(r => r.trim()),
        // Backend expects arrays; map required skills to requirements as a reasonable proxy
        requirements: formData.requiredSkills,
        requiredSkills: formData.requiredSkills,
        preferredSkills: formData.preferredSkills,
        experienceRequired: formData.experienceRequired,
        educationRequirement: formData.educationRequirement,
        employmentLevel: formData.employmentLevel,
        // Keep tags for compatibility with existing lists
        tags: formData.requiredSkills,
        deadline: formData.deadline,
      };

      const response = await fetch(isEditMode ? apiUrl(`/api/jobs/${editJobId}`) : apiUrl('/api/jobs'), {
        method: isEditMode ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(jobData),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to post job');
      }

      const savedJob = await response.json();

      // Also save to localStorage for immediate UI updates (fallback)
      const jobs = JSON.parse(localStorage.getItem('mockJobs') || '[]');
      const localJob: Job = {
        id: savedJob.id,
        title: formData.title,
        company: user!.name,
        location: formData.location,
        type: formData.type,
        category: formData.category,
        workMode: formData.workMode,
        numberOfOpenings: parseInt(formData.numberOfOpenings) || 1,
        salary: parseInt(formData.salary),
        description: formData.description,
        requirements: formData.responsibilities.split('\n').filter(r => r.trim()),
        responsibilities: formData.responsibilities.split('\n').filter(r => r.trim()),
        requiredSkills: formData.requiredSkills,
        preferredSkills: formData.preferredSkills,
        experienceRequired: formData.experienceRequired,
        educationRequirement: formData.educationRequirement,
        employmentLevel: formData.employmentLevel,
        tags: formData.requiredSkills,
        deadline: formData.deadline,
        postedBy: user!.id,
        createdAt: isEditMode ? (jobs.find((j: Job) => j.id === savedJob.id)?.createdAt || new Date().toISOString()) : new Date().toISOString(),
        isActive: true,
      };

      if (isEditMode) {
        const idx = jobs.findIndex((j: Job) => j.id === savedJob.id);
        if (idx >= 0) {
          jobs[idx] = localJob;
        } else {
          jobs.push(localJob);
        }
      } else {
        jobs.push(localJob);
      }
      localStorage.setItem('mockJobs', JSON.stringify(jobs));

      toast.success(isEditMode ? 'Job updated successfully!' : 'Job posted successfully!');
      navigate('/recruiter');
    } catch (error) {
      console.error('Error posting job:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to post job');
    } finally {
      setLoading(false);
    }
  };

  const renderBasicInfoStage = () => (
    <div className="space-y-6">
      <div className="text-center mb-4 sm:mb-6">
        <h3 className="text-lg sm:text-xl font-semibold text-primary">🧾 Basic Job Information</h3>
        <p className="text-muted-foreground text-sm sm:text-base">Start with the essential details about your job opening</p>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
        <div className="space-y-2">
          <Label htmlFor="title">Job Title *</Label>
          <Input
            id="title"
            placeholder="Frontend Developer – React.js"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="category">Job Category / Function *</Label>
          <Select value={formData.category} onValueChange={(value) => setFormData({ ...formData, category: value })}>
            <SelectTrigger>
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="IT">IT</SelectItem>
              <SelectItem value="Marketing">Marketing</SelectItem>
              <SelectItem value="Finance">Finance</SelectItem>
              <SelectItem value="Design">Design</SelectItem>
              <SelectItem value="Data Science">Data Science</SelectItem>
              <SelectItem value="Other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="type">Job Type *</Label>
          <Select value={formData.type} onValueChange={(value: Job['type']) => setFormData({ ...formData, type: value })}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="full-time">Full-time</SelectItem>
              <SelectItem value="part-time">Part-time</SelectItem>
              <SelectItem value="internship">Internship</SelectItem>
              <SelectItem value="contract">Contract</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="workMode">Work Mode *</Label>
          <Select value={formData.workMode} onValueChange={(value: Job['workMode']) => setFormData({ ...formData, workMode: value })}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="on-site">On-site</SelectItem>
              <SelectItem value="hybrid">Hybrid</SelectItem>
              <SelectItem value="remote">Remote</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="location">Location *</Label>
          <Input
            id="location"
            placeholder="City, State, Country"
            value={formData.location}
            onChange={(e) => setFormData({ ...formData, location: e.target.value })}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="numberOfOpenings">Number of Openings *</Label>
          <Input
            id="numberOfOpenings"
            type="number"
            placeholder="1"
            min="1"
            value={formData.numberOfOpenings}
            onChange={(e) => setFormData({ ...formData, numberOfOpenings: e.target.value })}
            required
          />
        </div>
      </div>
    </div>
  );

  const renderDetailsStage = () => (
    <div className="space-y-6">
      <div className="text-center mb-4 sm:mb-6">
        <h3 className="text-lg sm:text-xl font-semibold text-primary">💼 Job Details & Requirements</h3>
        <p className="text-muted-foreground text-sm sm:text-base">Describe the role, responsibilities, and required qualifications</p>
      </div>

      <div className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="description">Job Description *</Label>
          <Textarea
            id="description"
            placeholder="Describe the role, team, company culture, and what makes this position exciting..."
            rows={3}
            className="min-h-[80px] sm:min-h-[100px]"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="responsibilities">Roles & Responsibilities *</Label>
          <Textarea
            id="responsibilities"
            placeholder="List key responsibilities (one per line)
• Develop and maintain web applications
• Collaborate with design and product teams
• Write clean, maintainable code"
            rows={3}
            className="min-h-[80px] sm:min-h-[100px]"
            value={formData.responsibilities}
            onChange={(e) => setFormData({ ...formData, responsibilities: e.target.value })}
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
          <SkillsInput
            label="Required Skills *"
            skillType="requiredSkills"
            placeholder="Type a skill and press Enter or click Add"
            required
          />

          <SkillsInput
            label="Preferred Skills"
            skillType="preferredSkills"
            placeholder="Type a skill and press Enter or click Add"
          />

          <div className="space-y-2">
            <Label htmlFor="experienceRequired">Experience Required *</Label>
            <Input
              id="experienceRequired"
              placeholder="2–5 years in web development"
              value={formData.experienceRequired}
              onChange={(e) => setFormData({ ...formData, experienceRequired: e.target.value })}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="educationRequirement">Education Requirement *</Label>
            <Input
              id="educationRequirement"
              placeholder="Bachelor's degree in Computer Science or related field"
              value={formData.educationRequirement}
              onChange={(e) => setFormData({ ...formData, educationRequirement: e.target.value })}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="salary">Annual Salary (CTC) *</Label>
            <Input
              id="salary"
              type="number"
              placeholder="100000"
              min="0"
              value={formData.salary}
              onChange={(e) => setFormData({ ...formData, salary: e.target.value })}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="employmentLevel">Employment Level *</Label>
            <Select value={formData.employmentLevel} onValueChange={(value: Job['employmentLevel']) => setFormData({ ...formData, employmentLevel: value })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="entry">Entry Level</SelectItem>
                <SelectItem value="mid">Mid Level</SelectItem>
                <SelectItem value="senior">Senior Level</SelectItem>
                <SelectItem value="manager">Manager</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>
    </div>
  );

  const renderApplicationStage = () => (
    <div className="space-y-6">
      <div className="text-center mb-4 sm:mb-6">
        <h3 className="text-lg sm:text-xl font-semibold text-primary">🕒 Application Process</h3>
        <p className="text-muted-foreground text-sm sm:text-base">Set the timeline and application details</p>
      </div>

      <div className="max-w-md mx-auto space-y-4 sm:space-y-6">
        <div className="space-y-2">
          <Label htmlFor="deadline">Application Deadline *</Label>
          <Input
            id="deadline"
            type="date"
            value={formData.deadline}
            onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
            min={new Date().toISOString().split('T')[0]}
            required
          />
          <p className="text-sm text-muted-foreground">
            Candidates will be able to apply until this date
          </p>
        </div>

        <div className="bg-muted/50 p-4 rounded-lg">
          <h4 className="font-semibold mb-2">Application Process Summary</h4>
          <p className="text-sm text-muted-foreground">
            Candidates will apply directly through the platform. You'll receive applications in your recruiter dashboard where you can review, shortlist, and contact candidates.
          </p>
        </div>
      </div>
    </div>
  );

  const renderReviewStage = () => (
    <div className="space-y-6">
      <div className="text-center mb-4 sm:mb-6">
        <h3 className="text-lg sm:text-xl font-semibold text-primary">📋 Review Job Posting</h3>
        <p className="text-muted-foreground text-sm sm:text-base">Please review all details before publishing your job</p>
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Basic Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div>
                <Label className="text-sm font-medium">Job Title</Label>
                <p>{formData.title || 'Not provided'}</p>
              </div>
              <div>
                <Label className="text-sm font-medium">Category</Label>
                <p>{formData.category || 'Not provided'}</p>
              </div>
              <div>
                <Label className="text-sm font-medium">Job Type</Label>
                <p>{formData.type || 'Not provided'}</p>
              </div>
              <div>
                <Label className="text-sm font-medium">Work Mode</Label>
                <p>{formData.workMode || 'Not provided'}</p>
              </div>
              <div>
                <Label className="text-sm font-medium">Location</Label>
                <p>{formData.location || 'Not provided'}</p>
              </div>
              <div>
                <Label className="text-sm font-medium">Openings</Label>
                <p>{formData.numberOfOpenings || 'Not provided'}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Job Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="text-sm font-medium">Job Description</Label>
              <p className="mt-1 whitespace-pre-wrap">{formData.description || 'Not provided'}</p>
            </div>
            <div>
              <Label className="text-sm font-medium">Responsibilities</Label>
              <p className="mt-1 whitespace-pre-wrap">{formData.responsibilities || 'Not provided'}</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium">Experience Required</Label>
                <p>{formData.experienceRequired || 'Not provided'}</p>
              </div>
              <div>
                <Label className="text-sm font-medium">Education</Label>
                <p>{formData.educationRequirement || 'Not provided'}</p>
              </div>
              <div>
                <Label className="text-sm font-medium">Salary</Label>
                <p>{formData.salary ? `₹${parseInt(formData.salary).toLocaleString()}` : 'Not provided'}</p>
              </div>
              <div>
                <Label className="text-sm font-medium">Employment Level</Label>
                <p>{formData.employmentLevel || 'Not provided'}</p>
              </div>
            </div>
            <div>
              <Label className="text-sm font-medium">Required Skills</Label>
              <div className="flex flex-wrap gap-2 mt-1">
                {formData.requiredSkills.length > 0 ? (
                  formData.requiredSkills.map((skill, index) => (
                    <Badge key={index} variant="secondary">{skill}</Badge>
                  ))
                ) : (
                  <p className="text-muted-foreground">No skills added</p>
                )}
              </div>
            </div>
            <div>
              <Label className="text-sm font-medium">Preferred Skills</Label>
              <div className="flex flex-wrap gap-2 mt-1">
                {formData.preferredSkills.length > 0 ? (
                  formData.preferredSkills.map((skill, index) => (
                    <Badge key={index} variant="outline">{skill}</Badge>
                  ))
                ) : (
                  <p className="text-muted-foreground">No preferred skills added</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Application Information</CardTitle>
          </CardHeader>
          <CardContent>
            <div>
              <Label className="text-sm font-medium">Application Deadline</Label>
              <p>{formData.deadline ? new Date(formData.deadline).toLocaleDateString() : 'Not provided'}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );

  const renderCurrentStage = () => {
    switch (currentStage) {
      case 'basic':
        return renderBasicInfoStage();
      case 'details':
        return renderDetailsStage();
      case 'application':
        return renderApplicationStage();
      case 'review':
        return renderReviewStage();
      default:
        return renderBasicInfoStage();
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <div className="flex-1 py-4 sm:py-6 lg:py-8">
        <div className="container max-w-full sm:max-w-4xl px-4 sm:px-6">
          <Button variant="ghost" onClick={() => navigate('/recruiter')} className="mb-4 sm:mb-6">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Dashboard
          </Button>

          <Card>
            <CardHeader>
              <CardTitle className="text-xl sm:text-2xl text-center">{isEditMode ? 'Edit Job' : 'Post a New Job'}</CardTitle>
              
              {/* FREE POSTING HIGHLIGHT BANNER */}
              <div className="mt-4 p-4 bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-200 rounded-lg">
                <div className="flex items-center justify-center gap-3 mb-2">
                  <div className="bg-green-500 text-white p-2 rounded-full animate-pulse">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-bold text-green-800">🎉 100% FREE FOREVER!</h3>
                </div>
                <p className="text-green-700 text-center font-medium text-sm">
                  Post unlimited jobs with ZERO cost • No payment required • No verification needed
                </p>
              </div>
              
              {/* Progress Indicator */}
              <div className="mt-4 sm:mt-6">
                <div className="flex items-center justify-between relative">
                  <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-muted -translate-y-1/2 -z-10" />
                  <div 
                    className="absolute top-1/2 left-0 h-0.5 bg-primary -translate-y-1/2 -z-10 transition-all duration-300"
                    style={{ 
                      width: `${(stages.findIndex(s => s.id === currentStage) / (stages.length - 1)) * 100}%` 
                    }}
                  />
                  {stages.map((stage, index) => {
                    const isCompleted = completedStages.includes(stage.id) || stage.id === currentStage;
                    const isCurrent = stage.id === currentStage;
                    const canNavigate = completedStages.includes(stage.id) || stages.findIndex(s => s.id === stage.id) < stages.findIndex(s => s.id === currentStage);
                    
                    return (
                      <button
                        key={stage.id}
                        type="button"
                        onClick={() => canNavigate && goToStage(stage.id)}
                        className={`flex flex-col items-center relative ${canNavigate ? 'cursor-pointer' : 'cursor-not-allowed'}`}
                      >
                        <div className={`w-6 h-6 sm:w-8 sm:h-8 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                          isCompleted 
                            ? 'bg-primary border-primary text-primary-foreground' 
                            : isCurrent
                            ? 'border-primary bg-background text-primary'
                            : 'border-muted-foreground bg-background text-muted-foreground'
                        }`}>
                          {isCompleted && !isCurrent ? (
                            <CheckCircle2 className="h-3 w-3 sm:h-4 sm:w-4" />
                          ) : (
                            <span className="text-xs sm:text-sm font-medium">{index + 1}</span>
                          )}
                        </div>
                        <div className="mt-1 sm:mt-2 text-center">
                          <div className={`text-xs sm:text-sm font-medium ${
                            isCurrent ? 'text-primary' : isCompleted ? 'text-foreground' : 'text-muted-foreground'
                          }`}>
                            {stage.title}
                          </div>
                          <div className="text-xs text-muted-foreground hidden sm:block">
                            {stage.description}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </CardHeader>
            
            <CardContent>
              <form onSubmit={(e) => e.preventDefault()} onKeyDown={(e) => {
                // Prevent implicit submit via Enter on all stages to avoid auto-posting
                if (e.key === 'Enter') {
                  e.preventDefault();
                }
              }}>
                {renderCurrentStage()}

                {/* Navigation Buttons */}
                <div className="flex flex-col sm:flex-row justify-between gap-3 sm:gap-0 pt-6 sm:pt-8 mt-6 sm:mt-8 border-t">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={currentStage === 'basic' ? () => navigate('/recruiter') : goToPreviousStage}
                    disabled={loading}
                  >
                    <ChevronLeft className="mr-2 h-4 w-4" />
                    {currentStage === 'basic' ? 'Cancel' : 'Previous'}
                  </Button>

                  {currentStage === 'review' ? (
                    <Button type="button" onClick={postJob} disabled={loading}>
                      {loading ? (
                        <>
                          <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                          {isEditMode ? 'Saving Changes...' : 'Posting Job...'}
                        </>
                      ) : (
                        isEditMode ? 'Save Changes' : 'Post Job'
                      )}
                    </Button>
                  ) : (
                    <Button type="button" onClick={goToNextStage}>
                      Next
                      <ChevronRight className="ml-2 h-4 w-4" />
                    </Button>
                  )}
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>

      <Footer />
    </div>
  );
}
