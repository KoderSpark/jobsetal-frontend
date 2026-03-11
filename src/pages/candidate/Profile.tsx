import { Upload, Save, Edit, User, GraduationCap, Briefcase, Code, FileText, Award, Globe, Plus, X, Loader2, ExternalLink, Languages as LanguagesIcon, Github, Linkedin, Link, Download, LayoutDashboard, Menu } from 'lucide-react';
import { Link as RouterLink } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { apiUrl } from '@/lib/config';
import { Header } from '@/components/layout/Header';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import { uploadAvatar, uploadResume, validateAvatar, validateResume, downloadBase64File, getFilenameFromBase64, openBase64InNewTab } from '@/lib/uploads';

// Type definitions (minimal shapes to satisfy usage in this component)
interface Education {
  id: string;
  qualification: string;
  course: string;
  institution: string;
  startYear: string;
  endYear: string;
  percentage: string;
}

interface Experience {
  id: string;
  company: string;
  role: string;
  startDate: string; // ISO date string (yyyy-MM-dd)
  endDate: string;   // ISO date string or ''
  description: string;
  achievements: string;
}

interface Skill {
  id: string;
  name: string;
  type: 'primary' | 'secondary';
  proficiency: 'beginner' | 'intermediate' | 'advanced' | 'expert';
}

interface Project {
  id: string;
  title: string;
  description: string;
  techStack: string;
  link: string;
}

interface Certificate {
  id: string;
  name: string;
  issuer: string;
  issueDate: string; // ISO date string (yyyy-MM-dd)
  fileUrl?: string;
}

interface FormDataShape {
  name: string;
  email: string;
  phone: string;
  location: string;
  dateOfBirth: string;
  gender: string;
  bio: string;
  summary: string;
  education: Education[];
  experience: Experience[];
  skills: Skill[];
  projects: Project[];
  certificates: Certificate[];
  resume: string;
  languages: string[];
  linkedin: string;
  github: string;
  portfolio: string;
  website: string;
}

export default function CandidateProfile() {
  const { user, updateUser, notifyProfileUpdated } = useAuth();
  // Core form data state
  const [formData, setFormData] = useState<FormDataShape>({
    name: '',
    email: '',
    phone: '',
    location: '',
    dateOfBirth: '',
    gender: '',
    bio: '',
    summary: '',
    education: [],
    experience: [],
    skills: [],
    projects: [],
    certificates: [],
    resume: '',
    languages: [],
    linkedin: '',
    github: '',
    portfolio: '',
    website: '',
  });
  const [activeSection, setActiveSection] = useState<string>('basic');
  const [editModes, setEditModes] = useState<Record<string, boolean>>({
    basic: false,
    education: false,
    experience: false,
    skills: false,
    projects: false,
    resume: false,
    certificates: false,
    additional: false,
  });
  const [isLoading, setIsLoading] = useState<boolean>(true); // loading initial profile
  const [loading, setLoading] = useState<boolean>(false); // saving section
  const [avatarUploading, setAvatarUploading] = useState<boolean>(false);
  const [resumeUploading, setResumeUploading] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState<boolean>(false);
  // Helper: does a section have any data filled?
  const hasSectionData = (section: string) => {
    switch (section) {
      case 'basic': {
        // Treat basic as having data only if user filled additional fields beyond name/email
        return Boolean(
          formData.phone ||
          formData.location ||
          formData.dateOfBirth ||
          formData.gender ||
          formData.bio ||
          formData.summary
        );
      }
      case 'education':
        return formData.education && formData.education.length > 0;
      case 'experience':
        return formData.experience && formData.experience.length > 0;
      case 'skills':
        return formData.skills && formData.skills.length > 0;
      case 'projects':
        return formData.projects && formData.projects.length > 0;
      case 'resume':
        return Boolean(formData.resume);
      case 'certificates':
        return formData.certificates && formData.certificates.length > 0;
      case 'additional':
        return Boolean(
          (formData.languages && formData.languages.length > 0) ||
          formData.linkedin ||
          formData.github ||
          formData.portfolio ||
          formData.website
        );
      default:
        return false;
    }
  };

  // Temporary state for adding new items
  const [newEducation, setNewEducation] = useState<Omit<Education, 'id'>>({
    qualification: '',
    course: '',
    institution: '',
    startYear: '',
    endYear: '',
    percentage: '',
  });

  const [newExperience, setNewExperience] = useState<Omit<Experience, 'id'>>({
    company: '',
    role: '',
    startDate: '',
    endDate: '',
    description: '',
    achievements: '',
  });

  const [newSkill, setNewSkill] = useState<Omit<Skill, 'id'>>({
    name: '',
    type: 'primary',
    proficiency: 'intermediate',
  });

  const [newProject, setNewProject] = useState<Omit<Project, 'id'>>({
    title: '',
    description: '',
    techStack: '',
    link: '',
  });

  const [newCertificate, setNewCertificate] = useState<Omit<Certificate, 'id'>>({
    name: '',
    issuer: '',
    issueDate: '',
  });

  const [languageInput, setLanguageInput] = useState('');

  const sections = [
    { id: 'basic', label: 'Basic Info', icon: User },
    { id: 'education', label: 'Education', icon: GraduationCap },
    { id: 'experience', label: 'Experience', icon: Briefcase },
    { id: 'skills', label: 'Skills', icon: Code },
    { id: 'projects', label: 'Projects', icon: FileText },
    { id: 'resume', label: 'Resume', icon: FileText },
    { id: 'certificates', label: 'Certificates', icon: Award },
    { id: 'additional', label: 'Additional', icon: Globe },
  ];

  // Persist the active section across refreshes
  const ACTIVE_SECTION_STORAGE_KEY = 'candidateProfile.activeSection';

  // On mount, restore the last active section if valid
  useEffect(() => {
    try {
      const stored = localStorage.getItem(ACTIVE_SECTION_STORAGE_KEY);
      if (stored && sections.some((s) => s.id === stored)) {
        setActiveSection(stored);
      }
    } catch {
      // ignore storage errors (e.g., private mode)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Whenever activeSection changes, save it
  useEffect(() => {
    try {
      localStorage.setItem(ACTIVE_SECTION_STORAGE_KEY, activeSection);
    } catch {
      // ignore storage errors
    }
  }, [activeSection]);

  // Calculate profile completeness
  const calculateProfileCompleteness = () => {
    let completed = 0;
    const total = 9;

    if (formData.name && formData.email) completed++;
    if (formData.phone && formData.location) completed++;
    if (formData.bio || formData.summary) completed++;
    if (formData.education.length > 0) completed++;
    if (formData.experience.length > 0) completed++;
    if (formData.skills.length > 0) completed++;
    if (formData.projects.length > 0) completed++;
    if (formData.linkedin || formData.github) completed++;
    if (formData.resume || formData.certificates.length > 0) completed++;

    return Math.round((completed / total) * 100);
  };

  const profileCompleteness = calculateProfileCompleteness();

  // Load profile data on component mount
  useEffect(() => {
    const loadProfileData = async () => {
      try {
        const token = localStorage.getItem('token');
  const response = await fetch(apiUrl('/api/auth/me'), {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const userData = await response.json();
          console.log('Loaded user data:', userData);
          // Always set form data, even if profile is null
          setFormData({
            name: userData.name || '',
            email: userData.email || '',
            phone: userData.profile?.contactNumber || '',
            location: userData.profile?.location || '',
            dateOfBirth: userData.profile?.dateOfBirth ? userData.profile.dateOfBirth.split('T')[0] : '',
            gender: userData.profile?.gender || '',
            bio: userData.profile?.bio || '',
            summary: userData.profile?.summary || '',
            education: userData.profile?.education?.map((edu: any, index: number) => ({
              id: `edu-${index}`,
              ...edu,
            })) || [],
            experience: userData.profile?.experience?.map((exp: any, index: number) => ({
              id: `exp-${index}`,
              startDate: exp.startDate ? exp.startDate.split('T')[0] : '',
              endDate: exp.endDate ? exp.endDate.split('T')[0] : '',
              ...exp,
            })) || [],
            skills: userData.profile?.skills?.map((skill: any, index: number) => ({
              id: `skill-${index}`,
              ...skill,
            })) || [],
            projects: userData.profile?.projects?.map((project: any, index: number) => ({
              id: `proj-${index}`,
              ...project,
            })) || [],
            certificates: userData.profile?.certificates?.map((cert: any, index: number) => ({
              id: `cert-${index}`,
              issueDate: cert.issueDate ? cert.issueDate.split('T')[0] : '',
              ...cert,
            })) || [],
            resume: userData.profile?.resume || '',
            languages: userData.profile?.languages || [],
            linkedin: userData.profile?.linkedin || '',
            github: userData.profile?.github || '',
            portfolio: userData.profile?.portfolio || '',
            website: userData.profile?.website || '',
          });
        }
      } catch (error) {
        console.error('Failed to load profile data:', error);
        toast.error('Failed to load profile data');
      } finally {
        setIsLoading(false);
      }
    };

    loadProfileData();
  }, []);

  const saveSection = async (section: string) => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');

      // Prepare data based on section
      let updateData: any = {};

      switch (section) {
        case 'basic':
          updateData = {
            name: formData.name,
            profile: {
              contactNumber: formData.phone,
              dateOfBirth: formData.dateOfBirth ? new Date(formData.dateOfBirth) : undefined,
              gender: formData.gender,
              location: formData.location,
              bio: formData.bio,
              summary: formData.summary,
            },
          };
          break;
        case 'education':
          updateData = {
            profile: {
              education: formData.education.map(edu => ({
                qualification: edu.qualification,
                course: edu.course,
                institution: edu.institution,
                startYear: edu.startYear,
                endYear: edu.endYear,
                percentage: edu.percentage,
              })),
            },
          };
          break;
        case 'experience':
          updateData = {
            profile: {
              experience: formData.experience.map(exp => ({
                company: exp.company,
                role: exp.role,
                startDate: new Date(exp.startDate),
                endDate: exp.endDate ? new Date(exp.endDate) : undefined,
                description: exp.description,
                achievements: exp.achievements,
              })),
            },
          };
          break;
        case 'skills':
          updateData = {
            profile: {
              skills: formData.skills.map(skill => ({
                name: skill.name,
                type: skill.type,
                proficiency: skill.proficiency,
              })),
            },
          };
          break;
        case 'projects':
          updateData = {
            profile: {
              projects: formData.projects.map(project => ({
                title: project.title,
                description: project.description,
                techStack: project.techStack,
                link: project.link,
              })),
            },
          };
          break;
        case 'resume':
          updateData = {
            profile: {
              ...(formData.resume && { resume: formData.resume }),
            },
          };
          break;
        case 'certificates':
          updateData = {
            profile: {
              certificates: formData.certificates.map(cert => ({
                name: cert.name,
                issuer: cert.issuer,
                issueDate: new Date(cert.issueDate),
              })),
            },
          };
          break;
        case 'additional':
          updateData = {
            profile: {
              languages: formData.languages,
              linkedin: formData.linkedin,
              github: formData.github,
              portfolio: formData.portfolio,
              website: formData.website,
            },
          };
          break;
        default:
          throw new Error('Invalid section');
      }

  const response = await fetch(apiUrl('/api/auth/profile'), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(updateData),
      });

      console.log('Sending update data:', updateData);

      if (response.ok) {
        const responseData = await response.json();
        console.log('Backend response:', responseData);
        toast.success(`${section.charAt(0).toUpperCase() + section.slice(1)} updated successfully!`);
        // Reload profile data to ensure local state is in sync
  const userResponse = await fetch(apiUrl('/api/auth/me'), {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });
        if (userResponse.ok) {
          const userData = await userResponse.json();
          setFormData({
            name: userData.name || '',
            email: userData.email || '',
            phone: userData.profile?.contactNumber || '',
            location: userData.profile?.location || '',
            dateOfBirth: userData.profile?.dateOfBirth ? userData.profile.dateOfBirth.split('T')[0] : '',
            gender: userData.profile?.gender || '',
            bio: userData.profile?.bio || '',
            summary: userData.profile?.summary || '',
            education: userData.profile?.education?.map((edu: any, index: number) => ({
              id: `edu-${index}`,
              ...edu,
            })) || [],
            experience: userData.profile?.experience?.map((exp: any, index: number) => ({
              id: `exp-${index}`,
              startDate: exp.startDate ? exp.startDate.split('T')[0] : '',
              endDate: exp.endDate ? exp.endDate.split('T')[0] : '',
              ...exp,
            })) || [],
            skills: userData.profile?.skills?.map((skill: any, index: number) => ({
              id: `skill-${index}`,
              ...skill,
            })) || [],
            projects: userData.profile?.projects?.map((project: any, index: number) => ({
              id: `proj-${index}`,
              ...project,
            })) || [],
            certificates: userData.profile?.certificates?.map((cert: any, index: number) => ({
              id: `cert-${index}`,
              issueDate: cert.issueDate ? cert.issueDate.split('T')[0] : '',
              ...cert,
            })) || [],
            resume: userData.profile?.resume || '',
            languages: userData.profile?.languages || [],
            linkedin: userData.profile?.linkedin || '',
            github: userData.profile?.github || '',
            portfolio: userData.profile?.portfolio || '',
            website: userData.profile?.website || '',
          });
          // Signal to the rest of the app (e.g., dashboard) that profile has changed
          try { notifyProfileUpdated(); } catch {}
        }
        // Exit edit mode after successful save
        setEditModes(prev => ({
          ...prev,
          [section]: false
        }));
      } else {
        const error = await response.json();
        throw new Error(error.message || 'Failed to update profile');
      }
    } catch (error) {
      console.error('Profile update error:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const validation = validateAvatar(file);
    if (!validation.valid) {
      toast.error(validation.error);
      return;
    }

    setAvatarUploading(true);
    setUploadProgress(0);

    try {
      const avatarUrl = await uploadAvatar(file, (progress) => {
        setUploadProgress(progress);
      });

      // Update user avatar
      const token = localStorage.getItem('token');
  const response = await fetch(apiUrl('/api/auth/profile'), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          avatar: avatarUrl,
        }),
      });

      if (response.ok) {
        toast.success('Avatar uploaded successfully!');
        // Refresh user data (optional) and update auth user avatar immediately
        try {
          updateUser({ avatar: avatarUrl });
          notifyProfileUpdated();
        } catch {}
      } else {
        throw new Error('Failed to update avatar');
      }
    } catch (error) {
      console.error('Avatar upload error:', error);
      toast.error('Failed to upload avatar');
    } finally {
      setAvatarUploading(false);
      setUploadProgress(0);
    }
  };

  const handleResumeUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const validation = validateResume(file);
    if (!validation.valid) {
      toast.error(validation.error);
      return;
    }

    setResumeUploading(true);
    setUploadProgress(0);

    try {
      const resumeUrl = await uploadResume(file, (progress) => {
        setUploadProgress(progress);
      });

      // Update user profile with resume URL
      const token = localStorage.getItem('token');
  const response = await fetch(apiUrl('/api/auth/profile'), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          profile: {
            resume: resumeUrl,
          },
        }),
      });

      if (response.ok) {
        toast.success('Resume uploaded successfully!');
        // Update local form data
        setFormData(prev => ({
          ...prev,
          resume: resumeUrl,
        }));
        // Refresh user data
  const userResponse = await fetch(apiUrl('/api/auth/me'), {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });
        if (userResponse.ok) {
          const userData = await userResponse.json();
          // Update local user state if needed
          try { notifyProfileUpdated(); } catch {}
        }
      } else {
        throw new Error('Failed to update profile');
      }
    } catch (error) {
      console.error('Resume upload error:', error);
      toast.error('Failed to upload resume');
    } finally {
      setResumeUploading(false);
      setUploadProgress(0);
    }
  };

  // Add/Remove handlers
  const addEducation = () => {
    if (!newEducation.qualification || !newEducation.course || !newEducation.institution) {
      toast.error('Please fill in all required education fields');
      return;
    }

    const education = {
      ...newEducation,
      id: `edu-${Date.now()}`,
    };

    setFormData(prev => ({
      ...prev,
      education: [...prev.education, education],
    }));

    setNewEducation({
      qualification: '',
      course: '',
      institution: '',
      startYear: '',
      endYear: '',
      percentage: '',
    });

    toast.success('Education added successfully!');
  };

  const removeEducation = (id: string) => {
    setFormData(prev => ({
      ...prev,
      education: prev.education.filter(edu => edu.id !== id),
    }));
  };

  const addExperience = () => {
    if (!newExperience.company || !newExperience.role || !newExperience.startDate) {
      toast.error('Please fill in all required experience fields');
      return;
    }

    const experience = {
      ...newExperience,
      id: `exp-${Date.now()}`,
    };

    setFormData(prev => ({
      ...prev,
      experience: [...prev.experience, experience],
    }));

    setNewExperience({
      company: '',
      role: '',
      startDate: '',
      endDate: '',
      description: '',
      achievements: '',
    });

    toast.success('Experience added successfully!');
  };

  const removeExperience = (id: string) => {
    setFormData(prev => ({
      ...prev,
      experience: prev.experience.filter(exp => exp.id !== id),
    }));
  };

  const addSkill = () => {
    if (!newSkill.name) {
      toast.error('Please enter a skill name');
      return;
    }

    const skill = {
      ...newSkill,
      id: `skill-${Date.now()}`,
    };

    setFormData(prev => ({
      ...prev,
      skills: [...prev.skills, skill],
    }));

    setNewSkill({
      name: '',
      type: 'primary',
      proficiency: 'intermediate',
    });
  };

  const removeSkill = (id: string) => {
    setFormData(prev => ({
      ...prev,
      skills: prev.skills.filter(skill => skill.id !== id),
    }));
  };

  const addProject = () => {
    if (!newProject.title || !newProject.description) {
      toast.error('Please fill in project title and description');
      return;
    }

    const project = {
      ...newProject,
      id: `proj-${Date.now()}`,
    };

    setFormData(prev => ({
      ...prev,
      projects: [...prev.projects, project],
    }));

    setNewProject({
      title: '',
      description: '',
      techStack: '',
      link: '',
    });

    toast.success('Project added successfully!');
  };

  const removeProject = (id: string) => {
    setFormData(prev => ({
      ...prev,
      projects: prev.projects.filter(proj => proj.id !== id),
    }));
  };

  const addCertificate = () => {
    if (!newCertificate.name || !newCertificate.issuer || !newCertificate.issueDate) {
      toast.error('Please fill in all certificate fields');
      return;
    }

    const certificate = {
      ...newCertificate,
      id: `cert-${Date.now()}`,
    };

    setFormData(prev => ({
      ...prev,
      certificates: [...prev.certificates, certificate],
    }));

    setNewCertificate({
      name: '',
      issuer: '',
      issueDate: '',
    });

    toast.success('Certificate added successfully!');
  };

  const removeCertificate = (id: string) => {
    setFormData(prev => ({
      ...prev,
      certificates: prev.certificates.filter(cert => cert.id !== id),
    }));
  };

  const addLanguage = () => {
    if (!languageInput.trim()) return;

    if (!formData.languages.includes(languageInput.trim())) {
      setFormData(prev => ({
        ...prev,
        languages: [...prev.languages, languageInput.trim()],
      }));
    }

    setLanguageInput('');
  };

  const removeLanguage = (language: string) => {
    setFormData(prev => ({
      ...prev,
      languages: prev.languages.filter(lang => lang !== language),
    }));
  };

  const handleLanguageKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addLanguage();
    }
  };

  const renderSectionView = (section: string) => {
    const toggleEdit = () => {
      setEditModes(prev => ({
        ...prev,
        [section]: !prev[section as keyof typeof prev]
      }));
    };

    switch (section) {
      case 'basic':
        return (
          <div className="space-y-4 sm:space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold">Basic Information</h2>
                <p className="text-muted-foreground text-sm sm:text-base">Your personal and contact details</p>
              </div>
              {hasSectionData('basic') ? (
                <Button onClick={toggleEdit} variant="outline">
                  <Edit className="mr-2 h-4 w-4" />
                  Edit
                </Button>
              ) : (
                <Button onClick={toggleEdit}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add basic details
                </Button>
              )}
            </div>

            <Card>
              <CardContent className="p-4 sm:p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Full Name</Label>
                    <p className="text-base sm:text-lg font-medium">{formData.name || 'Not provided'}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Email</Label>
                    <p className="text-base sm:text-lg">{formData.email || 'Not provided'}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Phone Number</Label>
                    <p className="text-base sm:text-lg">{formData.phone || 'Not provided'}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Location</Label>
                    <p className="text-base sm:text-lg">{formData.location || 'Not provided'}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Date of Birth</Label>
                    <p className="text-base sm:text-lg">{formData.dateOfBirth ? new Date(formData.dateOfBirth).toLocaleDateString() : 'Not provided'}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Gender</Label>
                    <p className="text-base sm:text-lg">{formData.gender || 'Not provided'}</p>
                  </div>
                </div>
                {formData.summary && (
                  <div className="mt-4 sm:mt-6">
                    <Label className="text-sm font-medium text-muted-foreground">Executive Summary</Label>
                    <p className="text-base sm:text-lg mt-2 leading-relaxed">{formData.summary}</p>
                  </div>
                )}
                {formData.bio && (
                  <div className="mt-3 sm:mt-4">
                    <Label className="text-sm font-medium text-muted-foreground">Bio</Label>
                    <p className="text-base sm:text-lg mt-2 leading-relaxed">{formData.bio}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        );

      case 'education':
        return (
          <div className="space-y-4 sm:space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold">Education</h2>
                <p className="text-muted-foreground text-sm sm:text-base">Your educational background</p>
              </div>
              {hasSectionData('education') ? (
                <Button onClick={toggleEdit} variant="outline">
                  <Edit className="mr-2 h-4 w-4" />
                  Edit
                </Button>
              ) : (
                <Button onClick={toggleEdit}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add education details
                </Button>
              )}
            </div>

            <Card>
              <CardContent className="p-4 sm:p-6">
                {formData.education.length === 0 ? (
                  <p className="text-muted-foreground text-center py-6 sm:py-8 text-sm sm:text-base">No education details added yet.</p>
                ) : (
                  <div className="space-y-3 sm:space-y-4">
                    {formData.education.map((edu) => (
                      <div key={edu.id} className="border-l-4 border-blue-500 pl-4 py-2">
                        <h4 className="font-semibold text-base sm:text-lg">{edu.qualification} in {edu.course}</h4>
                        <p className="text-muted-foreground font-medium">{edu.institution}</p>
                        <p className="text-sm text-muted-foreground">
                          {edu.startYear} - {edu.endYear || 'Present'}
                          {edu.percentage && ` • ${edu.percentage}%`}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        );

      case 'experience':
        return (
          <div className="space-y-4 sm:space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold">Work Experience</h2>
                <p className="text-muted-foreground text-sm sm:text-base">Your professional experience</p>
              </div>
              {hasSectionData('experience') ? (
                <Button onClick={toggleEdit} variant="outline">
                  <Edit className="mr-2 h-4 w-4" />
                  Edit
                </Button>
              ) : (
                <Button onClick={toggleEdit}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add experience details
                </Button>
              )}
            </div>

            <Card>
              <CardContent className="p-4 sm:p-6">
                {formData.experience.length === 0 ? (
                  <p className="text-muted-foreground text-center py-6 sm:py-8 text-sm sm:text-base">No work experience added yet.</p>
                ) : (
                  <div className="space-y-3 sm:space-y-4">
                    {formData.experience.map((exp) => (
                      <div key={exp.id} className="border-l-4 border-green-500 pl-4 py-2">
                        <h4 className="font-semibold text-base sm:text-lg">{exp.role}</h4>
                        <p className="text-muted-foreground font-medium">{exp.company}</p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(exp.startDate).toLocaleDateString()} - {exp.endDate ? new Date(exp.endDate).toLocaleDateString() : 'Present'}
                        </p>
                        <p className="text-sm mt-2">{exp.description}</p>
                        {exp.achievements && (
                          <div className="mt-2">
                            <p className="text-sm font-medium text-muted-foreground">Key Achievements:</p>
                            <p className="text-sm">{exp.achievements}</p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        );

      case 'skills':
        return (
          <div className="space-y-4 sm:space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold">Skills</h2>
                <p className="text-muted-foreground text-sm sm:text-base">Your technical and professional skills</p>
              </div>
              {hasSectionData('skills') ? (
                <Button onClick={toggleEdit} variant="outline">
                  <Edit className="mr-2 h-4 w-4" />
                  Edit
                </Button>
              ) : (
                <Button onClick={toggleEdit}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add skills details
                </Button>
              )}
            </div>

            <Card>
              <CardContent className="p-4 sm:p-6">
                {formData.skills.length === 0 ? (
                  <p className="text-muted-foreground text-center py-6 sm:py-8 text-sm sm:text-base">No skills added yet.</p>
                ) : (
                  <div className="space-y-3 sm:space-y-4">
                    <div>
                      <h4 className="font-semibold mb-2 sm:mb-3">Primary Skills</h4>
                      <div className="flex flex-wrap gap-2">
                        {formData.skills.filter(skill => skill.type === 'primary').map((skill) => (
                          <Badge key={skill.id} variant="default" className="px-2 py-0.5 text-[10px] sm:px-3 sm:py-1 sm:text-xs">
                            {skill.name} ({skill.proficiency})
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <div>
                      <h4 className="font-semibold mb-2 sm:mb-3">Secondary Skills</h4>
                      <div className="flex flex-wrap gap-2">
                        {formData.skills.filter(skill => skill.type === 'secondary').map((skill) => (
                          <Badge key={skill.id} variant="outline" className="px-2 py-0.5 text-[10px] sm:px-3 sm:py-1 sm:text-xs">
                            {skill.name} ({skill.proficiency})
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        );

      case 'projects':
        return (
          <div className="space-y-4 sm:space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold">Projects</h2>
                <p className="text-muted-foreground text-sm sm:text-base">Your notable projects and work</p>
              </div>
              {hasSectionData('projects') ? (
                <Button onClick={toggleEdit} variant="outline">
                  <Edit className="mr-2 h-4 w-4" />
                  Edit
                </Button>
              ) : (
                <Button onClick={toggleEdit}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add projects details
                </Button>
              )}
            </div>

            <Card>
              <CardContent className="p-4 sm:p-6">
                {formData.projects.length === 0 ? (
                  <p className="text-muted-foreground text-center py-6 sm:py-8 text-sm sm:text-base">No projects added yet.</p>
                ) : (
                  <div className="space-y-3 sm:space-y-4">
                    {formData.projects.map((project) => (
                      <div key={project.id} className="border rounded-lg p-3 sm:p-4">
                        <h4 className="font-semibold text-base sm:text-lg">{project.title}</h4>
                        <p className="mt-2 text-muted-foreground">{project.description}</p>
                        {project.techStack && (
                          <div className="mt-2">
                            <p className="text-sm font-medium text-muted-foreground">Tech Stack:</p>
                            <p className="text-sm">{project.techStack}</p>
                          </div>
                        )}
                        {project.link && (
                          <div className="mt-2">
                            <a href={project.link} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline flex items-center gap-1">
                              <ExternalLink className="h-4 w-4" />
                              View Project
                            </a>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        );

      case 'resume':
        return (
          <div className="space-y-4 sm:space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold">Resume</h2>
                <p className="text-muted-foreground text-sm sm:text-base">Your uploaded resume</p>
              </div>
              {hasSectionData('resume') ? (
                <Button onClick={toggleEdit} variant="outline">
                  <Edit className="mr-2 h-4 w-4" />
                  Edit
                </Button>
              ) : (
                <Button onClick={toggleEdit}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add resume
                </Button>
              )}
            </div>

            <Card>
              <CardContent className="p-4 sm:p-6">
                {formData.resume ? (
                  <div className="flex items-center justify-between p-3 sm:p-4 border rounded-lg bg-muted/50">
                    <div className="flex items-center gap-3">
                      <FileText className="h-6 w-6 sm:h-8 sm:w-8 text-blue-500" />
                      <div>
                        <p className="font-medium">Resume</p>
                        <p className="text-sm text-muted-foreground">Your resume</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {/* Mobile: icon-only actions */}
                      <Button
                        aria-label="View resume"
                        variant="outline"
                        size="icon"
                        className="sm:hidden"
                        onClick={() => {
                          if (!formData.resume) {
                            toast.error('No resume to view');
                            return;
                          }
                          const filename = getFilenameFromBase64(formData.resume, 'resume');
                          openBase64InNewTab(formData.resume, filename);
                        }}
                      >
                        <ExternalLink className="h-4 w-4" />
                      </Button>
                      <Button
                        aria-label="Download resume"
                        variant="outline"
                        size="icon"
                        className="sm:hidden"
                        onClick={() => {
                          try {
                            if (!formData.resume) {
                              toast.error('No resume available for download');
                              return;
                            }
                            const filename = getFilenameFromBase64(formData.resume, 'resume');
                            downloadBase64File(formData.resume, filename);
                            toast.success('Resume download started');
                          } catch (error) {
                            console.error('Error downloading resume:', error);
                            toast.error('Failed to download resume');
                          }
                        }}
                      >
                        <Download className="h-4 w-4" />
                      </Button>

                      {/* Desktop: keep labeled buttons */}
                      <Button
                        variant="outline"
                        size="sm"
                        className="hidden sm:inline-flex"
                        onClick={() => {
                          if (!formData.resume) {
                            toast.error('No resume to view');
                            return;
                          }
                          const filename = getFilenameFromBase64(formData.resume, 'resume');
                          openBase64InNewTab(formData.resume, filename);
                        }}
                      >
                        <ExternalLink className="h-4 w-4 mr-1" />
                        View
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="hidden sm:inline-flex"
                        onClick={() => {
                          try {
                            if (!formData.resume) {
                              toast.error('No resume available for download');
                              return;
                            }
                            const filename = getFilenameFromBase64(formData.resume, 'resume');
                            downloadBase64File(formData.resume, filename);
                            toast.success('Resume download started');
                          } catch (error) {
                            console.error('Error downloading resume:', error);
                            toast.error('Failed to download resume');
                          }
                        }}
                      >
                        <Download className="h-4 w-4 mr-1" />
                        Download
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="text-muted-foreground text-center py-6 sm:py-8 text-sm sm:text-base">No resume uploaded yet.</p>
                )}
              </CardContent>
            </Card>
          </div>
        );

      case 'certificates':
        return (
          <div className="space-y-4 sm:space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold">Certificates</h2>
                <p className="text-muted-foreground text-sm sm:text-base">Your professional certificates</p>
              </div>
              {hasSectionData('certificates') ? (
                <Button onClick={toggleEdit} variant="outline">
                  <Edit className="mr-2 h-4 w-4" />
                  Edit
                </Button>
              ) : (
                <Button onClick={toggleEdit}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add certificates
                </Button>
              )}
            </div>

            <Card>
              <CardContent className="p-4 sm:p-6">
                {formData.certificates.length === 0 ? (
                  <p className="text-muted-foreground text-center py-6 sm:py-8 text-sm sm:text-base">No certificates added yet.</p>
                ) : (
                  <div className="space-y-3 sm:space-y-4">
                    {formData.certificates.map((cert) => (
                      <div key={cert.id} className="border rounded-lg p-3 sm:p-4">
                        <h4 className="font-semibold text-base sm:text-lg">{cert.name}</h4>
                        <p className="text-muted-foreground">{cert.issuer}</p>
                        <p className="text-sm text-muted-foreground">
                          Issued: {new Date(cert.issueDate).toLocaleDateString()}
                        </p>
                        {cert.fileUrl && (
                          <div className="mt-2">
                            <a href={cert.fileUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline flex items-center gap-1">
                              <ExternalLink className="h-4 w-4" />
                              View Certificate
                            </a>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        );

      case 'additional':
        return (
          <div className="space-y-4 sm:space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold">Additional Information</h2>
                <p className="text-muted-foreground text-sm sm:text-base">Languages, social links, and other details</p>
              </div>
              {hasSectionData('additional') ? (
                <Button onClick={toggleEdit} variant="outline">
                  <Edit className="mr-2 h-4 w-4" />
                  Edit
                </Button>
              ) : (
                <Button onClick={toggleEdit}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add additional details
                </Button>
              )}
            </div>

            <Card>
              <CardContent className="p-4 sm:p-6">
                <div className="space-y-6">
                  {formData.languages.length > 0 && (
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Languages</Label>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {formData.languages.map((lang, index) => (
                          <Badge key={index} variant="outline" className="text-[10px] sm:text-xs px-2 py-0.5 sm:px-3 sm:py-1">{lang}</Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {(formData.linkedin || formData.github || formData.portfolio || formData.website) && (
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Social Links</Label>
                      <div className="space-y-2 mt-2">
                        {formData.linkedin && (
                          <a href={formData.linkedin} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-blue-600 hover:underline">
                            <Linkedin className="h-4 w-4" />
                            LinkedIn Profile
                          </a>
                        )}
                        {formData.github && (
                          <a href={formData.github} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-muted-foreground hover:text-primary hover:underline transition-colors">
                            <Github className="h-4 w-4" />
                            GitHub Profile
                          </a>
                        )}
                        {formData.portfolio && (
                          <a href={formData.portfolio} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-purple-600 hover:underline">
                            <Globe className="h-4 w-4" />
                            Portfolio
                          </a>
                        )}
                        {formData.website && (
                          <a href={formData.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-green-600 hover:underline">
                            <Link className="h-4 w-4" />
                            Website
                          </a>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        );

      default:
        return <div>Section not found</div>;
    }
  };

  const renderSectionContent = () => {
    const isEditing = editModes[activeSection as keyof typeof editModes];

    if (!isEditing) {
      return renderSectionView(activeSection);
    }

    switch (activeSection) {
      case 'basic':
        return (
          <div className="space-y-4 sm:space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold">Basic Information</h2>
                <p className="text-muted-foreground text-sm sm:text-base">Your personal and contact details</p>
              </div>
              <Button onClick={() => saveSection('basic')} disabled={loading}>
                <Save className="mr-2 h-4 w-4" />
                Save Changes
              </Button>
            </div>

            <Card>
              <CardContent className="p-4 sm:p-6">
                {/* Profile Photo */}
                <div className="mb-6">
                  <Label className="mb-2 block">Profile Photo</Label>
                  <div className="flex items-center gap-4 flex-wrap">
                    <Avatar className="h-12 w-12 sm:h-16 sm:w-16">
                      <AvatarImage src={user?.avatar} alt={formData.name || user?.name} />
                      <AvatarFallback className="text-base sm:text-lg">{(formData.name || user?.name)?.[0]}</AvatarFallback>
                    </Avatar>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" className="h-9" disabled={avatarUploading} asChild>
                        <label htmlFor="avatar-upload" className="cursor-pointer">
                          {avatarUploading ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Uploading...
                            </>
                          ) : (
                            <>
                              <Upload className="mr-2 h-4 w-4" />
                              Upload New Photo
                            </>
                          )}
                        </label>
                      </Button>
                      <input
                        id="avatar-upload"
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarUpload}
                        className="hidden"
                        disabled={avatarUploading}
                      />
                      {avatarUploading && (
                        <span className="text-sm">{Math.round(uploadProgress)}%</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-4 sm:space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="name">Full Name *</Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        required
                        className="h-9 text-sm sm:h-10"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="email">Email *</Label>
                      <Input
                        id="email"
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        required
                        className="h-9 text-sm sm:h-10"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone Number</Label>
                      <Input
                        id="phone"
                        type="tel"
                        placeholder="+1 (555) 000-0000"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className="h-9 text-sm sm:h-10"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="location">Location</Label>
                      <Input
                        id="location"
                        placeholder="San Francisco, CA"
                        value={formData.location}
                        onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                        className="h-9 text-sm sm:h-10"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="dateOfBirth">Date of Birth</Label>
                      <Input
                        id="dateOfBirth"
                        type="date"
                        value={formData.dateOfBirth}
                        onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                        className="h-9 text-sm sm:h-10"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="gender">Gender</Label>
                      <Select value={formData.gender} onValueChange={(value) => setFormData({ ...formData, gender: value })}>
                        <SelectTrigger className="h-9 text-sm sm:h-10">
                          <SelectValue placeholder="Select gender" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="male">Male</SelectItem>
                          <SelectItem value="female">Female</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                          <SelectItem value="prefer-not-to-say">Prefer not to say</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="bio">Bio</Label>
                    <Textarea
                      id="bio"
                      placeholder="Tell us about yourself..."
                      rows={4}
                      value={formData.bio}
                      onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                      className="text-sm"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="summary">Professional Summary</Label>
                    <Textarea
                      id="summary"
                      placeholder="Brief summary of your professional background..."
                      rows={3}
                      value={formData.summary}
                      onChange={(e) => setFormData({ ...formData, summary: e.target.value })}
                      className="text-sm"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        );

      case 'education':
        return (
          <div className="space-y-4 sm:space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold">Education</h2>
                <p className="text-muted-foreground text-sm sm:text-base">Your academic background</p>
              </div>
              <Button onClick={() => saveSection('education')} disabled={loading}>
                <Save className="mr-2 h-4 w-4" />
                Save Changes
              </Button>
            </div>

            <Card>
              <CardContent className="p-4 sm:p-6">
                <div className="space-y-4 sm:space-y-6">
                  {formData.education.map((edu) => (
                    <div key={edu.id} className="border rounded-lg p-4 space-y-2">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <h4 className="font-medium">{edu.qualification} in {edu.course}</h4>
                          <p className="text-sm text-muted-foreground">{edu.institution}</p>
                          <p className="text-sm text-muted-foreground">
                            {edu.startYear} - {edu.endYear || 'Present'} • {edu.percentage}%
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeEducation(edu.id)}
                          className="text-destructive hover:text-destructive"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}

                  <div className="border-2 border-dashed border-border rounded-lg p-4 sm:p-6 space-y-4">
                    <h4 className="font-medium">Add Education</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="qualification">Qualification *</Label>
                        <Select value={newEducation.qualification} onValueChange={(value) => setNewEducation({ ...newEducation, qualification: value })}>
                          <SelectTrigger className="h-9 text-sm sm:h-10">
                            <SelectValue placeholder="Select qualification" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Bachelor's">Bachelor's Degree</SelectItem>
                            <SelectItem value="Master's">Master's Degree</SelectItem>
                            <SelectItem value="PhD">PhD</SelectItem>
                            <SelectItem value="Diploma">Diploma</SelectItem>
                            <SelectItem value="Certificate">Certificate</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="course">Course/Specialization *</Label>
                        <Input
                          id="course"
                          placeholder="Computer Science"
                          value={newEducation.course}
                          onChange={(e) => setNewEducation({ ...newEducation, course: e.target.value })}
                          className="h-9 text-sm sm:h-10"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="institution">Institution *</Label>
                        <Input
                          id="institution"
                          placeholder="University Name"
                          value={newEducation.institution}
                          onChange={(e) => setNewEducation({ ...newEducation, institution: e.target.value })}
                          className="h-9 text-sm sm:h-10"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="percentage">Percentage/CGPA</Label>
                        <Input
                          id="percentage"
                          type="number"
                          placeholder="85"
                          value={newEducation.percentage}
                          onChange={(e) => setNewEducation({ ...newEducation, percentage: e.target.value })}
                          className="h-9 text-sm sm:h-10"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="startYear">Start Year</Label>
                        <Input
                          id="startYear"
                          placeholder="2020"
                          value={newEducation.startYear}
                          onChange={(e) => setNewEducation({ ...newEducation, startYear: e.target.value })}
                          className="h-9 text-sm sm:h-10"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="endYear">End Year</Label>
                        <Input
                          id="endYear"
                          placeholder="2024"
                          value={newEducation.endYear}
                          onChange={(e) => setNewEducation({ ...newEducation, endYear: e.target.value })}
                          className="h-9 text-sm sm:h-10"
                        />
                      </div>
                    </div>

                    <Button type="button" onClick={addEducation} size="sm" className="h-9 text-xs px-3 sm:h-10 sm:text-sm sm:px-4">
                      <Plus className="mr-2 h-4 w-4" />
                      Add Education
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        );

      case 'experience':
        return (
          <div className="space-y-4 sm:space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold">Work Experience</h2>
                <p className="text-muted-foreground text-sm sm:text-base">Your professional work history</p>
              </div>
              <Button onClick={() => saveSection('experience')} disabled={loading}>
                <Save className="mr-2 h-4 w-4" />
                Save Changes
              </Button>
            </div>

            <Card>
              <CardContent className="p-4 sm:p-6">
                <div className="space-y-4 sm:space-y-6">
                  {formData.experience.map((exp) => (
                    <div key={exp.id} className="border rounded-lg p-4 space-y-2">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <h4 className="font-medium">{exp.role}</h4>
                          <p className="text-sm text-muted-foreground">{exp.company}</p>
                          <p className="text-sm text-muted-foreground">
                            {exp.startDate} - {exp.endDate || 'Present'}
                          </p>
                          {exp.description && (
                            <p className="text-sm mt-2">{exp.description}</p>
                          )}
                          {exp.achievements && (
                            <p className="text-sm mt-1 text-green-600">{exp.achievements}</p>
                          )}
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeExperience(exp.id)}
                          className="text-destructive hover:text-destructive"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}

                  <div className="border-2 border-dashed border-border rounded-lg p-4 sm:p-6 space-y-4">
                    <h4 className="font-medium">Add Experience</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="company">Company *</Label>
                        <Input
                          id="company"
                          placeholder="Company Name"
                          value={newExperience.company}
                          onChange={(e) => setNewExperience({ ...newExperience, company: e.target.value })}
                          className="h-9 text-sm sm:h-10"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="role">Role/Position *</Label>
                        <Input
                          id="role"
                          placeholder="Software Engineer"
                          value={newExperience.role}
                          onChange={(e) => setNewExperience({ ...newExperience, role: e.target.value })}
                          className="h-9 text-sm sm:h-10"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="startDate">Start Date *</Label>
                        <Input
                          id="startDate"
                          type="date"
                          value={newExperience.startDate}
                          onChange={(e) => setNewExperience({ ...newExperience, startDate: e.target.value })}
                          className="h-9 text-sm sm:h-10"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="endDate">End Date</Label>
                        <Input
                          id="endDate"
                          type="date"
                          value={newExperience.endDate}
                          onChange={(e) => setNewExperience({ ...newExperience, endDate: e.target.value })}
                          className="h-9 text-sm sm:h-10"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="description">Job Description</Label>
                      <Textarea
                        id="description"
                        placeholder="Describe your role and responsibilities..."
                        rows={3}
                        value={newExperience.description}
                        onChange={(e) => setNewExperience({ ...newExperience, description: e.target.value })}
                        className="text-sm"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="achievements">Key Achievements</Label>
                      <Textarea
                        id="achievements"
                        placeholder="Highlight your accomplishments..."
                        rows={2}
                        value={newExperience.achievements}
                        onChange={(e) => setNewExperience({ ...newExperience, achievements: e.target.value })}
                        className="text-sm"
                      />
                    </div>

                    <Button type="button" onClick={addExperience} size="sm" className="h-9 text-xs px-3 sm:h-10 sm:text-sm sm:px-4">
                      <Plus className="mr-2 h-4 w-4" />
                      Add Experience
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        );

      case 'skills':
        return (
          <div className="space-y-4 sm:space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold">Skills</h2>
                <p className="text-muted-foreground text-sm sm:text-base">Your technical and professional skills</p>
              </div>
              <Button onClick={() => saveSection('skills')} disabled={loading}>
                <Save className="mr-2 h-4 w-4" />
                Save Changes
              </Button>
            </div>

            <Card>
              <CardContent className="p-4 sm:p-6">
                <div className="space-y-4 sm:space-y-6">
                  {formData.skills.map((skill) => (
                    <div key={skill.id} className="flex items-center justify-between p-3 sm:p-4 border rounded-lg">
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <span className="font-medium">{skill.name}</span>
                          <div className="flex gap-2">
                            <Badge variant="secondary" className="text-[10px] sm:text-xs px-2 py-0.5 sm:px-3 sm:py-1">{skill.type}</Badge>
                            <Badge variant="outline" className="text-[10px] sm:text-xs px-2 py-0.5 sm:px-3 sm:py-1">{skill.proficiency}</Badge>
                          </div>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeSkill(skill.id)}
                        className="text-destructive hover:text-destructive"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}

                  <div className="border-2 border-dashed border-border rounded-lg p-4 sm:p-6 space-y-4">
                    <h4 className="font-medium">Add Skill</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="skillName">Skill Name *</Label>
                        <Input
                          id="skillName"
                          placeholder="JavaScript"
                          value={newSkill.name}
                          onChange={(e) => setNewSkill({ ...newSkill, name: e.target.value })}
                          className="h-9 text-sm sm:h-10"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="skillType">Type</Label>
                        <Select value={newSkill.type} onValueChange={(value) => setNewSkill({ ...newSkill, type: value as 'primary' | 'secondary' })}>
                          <SelectTrigger className="h-9 text-sm sm:h-10">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="primary">Primary</SelectItem>
                            <SelectItem value="secondary">Secondary</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="proficiency">Proficiency</Label>
                        <Select value={newSkill.proficiency} onValueChange={(value) => setNewSkill({ ...newSkill, proficiency: value as 'beginner' | 'intermediate' | 'advanced' | 'expert' })}>
                          <SelectTrigger className="h-9 text-sm sm:h-10">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="beginner">Beginner</SelectItem>
                            <SelectItem value="intermediate">Intermediate</SelectItem>
                            <SelectItem value="advanced">Advanced</SelectItem>
                            <SelectItem value="expert">Expert</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <Button type="button" onClick={addSkill} size="sm" className="h-9 text-xs px-3 sm:h-10 sm:text-sm sm:px-4">
                      <Plus className="mr-2 h-4 w-4" />
                      Add Skill
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        );

      case 'projects':
        return (
          <div className="space-y-4 sm:space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold">Projects</h2>
                <p className="text-muted-foreground text-sm sm:text-base">Your personal and professional projects</p>
              </div>
              <Button onClick={() => saveSection('projects')} disabled={loading}>
                <Save className="mr-2 h-4 w-4" />
                Save Changes
              </Button>
            </div>

            <Card>
              <CardContent className="p-4 sm:p-6">
                <div className="space-y-4 sm:space-y-6">
                  {formData.projects.map((project) => (
                    <div key={project.id} className="border rounded-lg p-3 sm:p-4 space-y-2">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <h4 className="font-medium text-sm sm:text-base">{project.title}</h4>
                          <p className="text-xs sm:text-sm mt-1">{project.description}</p>
                          {project.techStack && (
                            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                              Tech Stack: {project.techStack}
                            </p>
                          )}
                          {project.link && (
                            <a
                              href={project.link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs sm:text-sm text-blue-600 hover:underline flex items-center gap-1 mt-1"
                            >
                              <ExternalLink className="h-3 w-3" />
                              View Project
                            </a>
                          )}
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeProject(project.id)}
                          className="text-destructive hover:text-destructive"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}

                  <div className="border-2 border-dashed border-border rounded-lg p-4 sm:p-6 space-y-4">
                    <h4 className="font-medium">Add Project</h4>
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="projectTitle">Project Title *</Label>
                          <Input
                            id="projectTitle"
                            placeholder="E-commerce Website"
                            value={newProject.title}
                            onChange={(e) => setNewProject({ ...newProject, title: e.target.value })}
                            className="h-9 text-sm sm:h-10"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="projectLink">Project Link</Label>
                          <Input
                            id="projectLink"
                            placeholder="https://github.com/username/project"
                            value={newProject.link}
                            onChange={(e) => setNewProject({ ...newProject, link: e.target.value })}
                            className="h-9 text-sm sm:h-10"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="projectDescription">Description *</Label>
                        <Textarea
                          id="projectDescription"
                          placeholder="Describe your project..."
                          rows={3}
                          value={newProject.description}
                          onChange={(e) => setNewProject({ ...newProject, description: e.target.value })}
                          className="text-sm"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="techStack">Tech Stack</Label>
                        <Input
                          id="techStack"
                          placeholder="React, Node.js, MongoDB"
                          value={newProject.techStack}
                          onChange={(e) => setNewProject({ ...newProject, techStack: e.target.value })}
                          className="h-9 text-sm sm:h-10"
                        />
                      </div>

                      <Button type="button" onClick={addProject} size="sm" className="h-9 text-xs px-3 sm:h-10 sm:text-sm sm:px-4">
                        <Plus className="mr-2 h-4 w-4" />
                        Add Project
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        );

      case 'certificates':
        return (
          <div className="space-y-4 sm:space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold">Certificates</h2>
                <p className="text-muted-foreground text-sm sm:text-base">Your professional certificates and qualifications</p>
              </div>
              <Button onClick={() => saveSection('certificates')} disabled={loading}>
                <Save className="mr-2 h-4 w-4" />
                Save Changes
              </Button>
            </div>

            <Card>
              <CardContent className="p-4 sm:p-6">
                <div className="space-y-4 sm:space-y-6">
                  {/* Certificates */}
                  <div className="space-y-4">
                    <h4 className="font-medium">Certificates</h4>
                    {formData.certificates.length === 0 ? (
                      <p className="text-muted-foreground text-center py-6 sm:py-8 text-sm sm:text-base">No certificates added yet.</p>
                    ) : (
                      formData.certificates.map((cert) => (
                        <div key={cert.id} className="flex items-center justify-between p-3 sm:p-4 border rounded-lg">
                          <div>
                            <span className="font-medium text-sm sm:text-base">{cert.name}</span>
                            <p className="text-xs sm:text-sm text-muted-foreground">
                              {cert.issuer} • {cert.issueDate}
                            </p>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeCertificate(cert.id)}
                            className="text-destructive hover:text-destructive"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ))
                    )}

                    <div className="border-2 border-dashed border-border rounded-lg p-4 sm:p-6 space-y-4">
                      <h5 className="font-medium">Add Certificate</h5>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="certName">Certificate Name *</Label>
                          <Input
                            id="certName"
                            placeholder="AWS Certified Developer"
                            value={newCertificate.name}
                            onChange={(e) => setNewCertificate({ ...newCertificate, name: e.target.value })}
                            className="h-9 text-sm sm:h-10"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="certIssuer">Issuer *</Label>
                          <Input
                            id="certIssuer"
                            placeholder="Amazon Web Services"
                            value={newCertificate.issuer}
                            onChange={(e) => setNewCertificate({ ...newCertificate, issuer: e.target.value })}
                            className="h-9 text-sm sm:h-10"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="certDate">Issue Date *</Label>
                          <Input
                            id="certDate"
                            type="date"
                            value={newCertificate.issueDate}
                            onChange={(e) => setNewCertificate({ ...newCertificate, issueDate: e.target.value })}
                            className="h-9 text-sm sm:h-10"
                          />
                        </div>
                      </div>

                      <Button type="button" onClick={addCertificate} size="sm" className="h-9 text-xs px-3 sm:h-10 sm:text-sm sm:px-4">
                        <Plus className="mr-2 h-4 w-4" />
                        Add Certificate
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        );

      case 'additional':
        return (
          <div className="space-y-4 sm:space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold">Additional Information</h2>
                <p className="text-muted-foreground text-sm sm:text-base">Languages and social profiles</p>
              </div>
              <Button onClick={() => saveSection('additional')} disabled={loading}>
                <Save className="mr-2 h-4 w-4" />
                Save Changes
              </Button>
            </div>

            <Card>
              <CardContent className="p-4 sm:p-6">
                <div className="space-y-4 sm:space-y-6">
                  {/* Languages */}
                  <div className="space-y-4">
                    <Label>Languages</Label>
                    <div className="space-y-2">
                      <div className="flex gap-2">
                        <Input
                          placeholder="Add a language..."
                          value={languageInput}
                          onChange={(e) => setLanguageInput(e.target.value)}
                          onKeyPress={handleLanguageKeyPress}
                          className="h-9 text-sm sm:h-10"
                        />
                        <Button type="button" onClick={addLanguage} variant="outline" className="h-9 text-xs sm:h-10 sm:text-sm">
                          Add
                        </Button>
                      </div>
                      {formData.languages.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {formData.languages.map((language, index) => (
                            <div
                              key={index}
                              className="flex items-center gap-1 bg-primary/10 text-primary px-2 py-0.5 rounded-full text-[10px] sm:text-xs sm:px-3 sm:py-1"
                            >
                              <LanguagesIcon className="h-3 w-3" />
                              <span>{language}</span>
                              <button
                                type="button"
                                onClick={() => removeLanguage(language)}
                                className="text-primary hover:text-primary/70 ml-1 text-lg leading-none"
                              >
                                ×
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Social Links */}
                  <div className="space-y-4">
                    <Label>Social Profiles</Label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="linkedin" className="flex items-center gap-2">
                          <Linkedin className="h-4 w-4" />
                          LinkedIn Profile
                        </Label>
                        <Input
                          id="linkedin"
                          placeholder="https://linkedin.com/in/username"
                          value={formData.linkedin}
                          onChange={(e) => setFormData({ ...formData, linkedin: e.target.value })}
                          className="h-9 text-sm sm:h-10"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="github" className="flex items-center gap-2">
                          <Github className="h-4 w-4" />
                          GitHub Profile
                        </Label>
                        <Input
                          id="github"
                          placeholder="https://github.com/username"
                          value={formData.github}
                          onChange={(e) => setFormData({ ...formData, github: e.target.value })}
                          className="h-9 text-sm sm:h-10"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="portfolio" className="flex items-center gap-2">
                          <Link className="h-4 w-4" />
                          Portfolio Website
                        </Label>
                        <Input
                          id="portfolio"
                          placeholder="https://yourportfolio.com"
                          value={formData.portfolio}
                          onChange={(e) => setFormData({ ...formData, portfolio: e.target.value })}
                          className="h-9 text-sm sm:h-10"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="website" className="flex items-center gap-2">
                          <Globe className="h-4 w-4" />
                          Personal Website
                        </Label>
                        <Input
                          id="website"
                          placeholder="https://yourwebsite.com"
                          value={formData.website}
                          onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                          className="h-9 text-sm sm:h-10"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        );

      case 'resume':
        return (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold">Resume</h2>
                <p className="text-muted-foreground">Upload and manage your resume</p>
              </div>
              <Button onClick={() => saveSection('resume')} disabled={loading}>
                <Save className="mr-2 h-4 w-4" />
                Save Changes
              </Button>
            </div>

            <Card>
              <CardContent className="p-6">
                <div className="space-y-6">
                  {/* Resume Upload */}
                  <div className="border-2 border-dashed border-border rounded-lg p-8 text-center">
                    <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                    <h4 className="font-medium mb-2">Upload Resume</h4>
                    <p className="text-sm text-muted-foreground mb-4">
                      Upload your resume in PDF, DOC or DOCX format
                    </p>
                    <div className="flex items-center justify-center gap-2">
                      <Button variant="outline" disabled={resumeUploading} asChild>
                        <label htmlFor="resume-upload" className="cursor-pointer">
                          {resumeUploading ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Uploading...
                            </>
                          ) : (
                            <>
                              <Upload className="mr-2 h-4 w-4" />
                              Upload Resume
                            </>
                          )}
                        </label>
                      </Button>
                      <input
                        id="resume-upload"
                        type="file"
                        accept=".pdf,.doc,.docx"
                        onChange={handleResumeUpload}
                        className="hidden"
                        disabled={resumeUploading}
                      />
                      {resumeUploading && (
                        <span className="text-sm">{Math.round(uploadProgress)}%</span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">
                      Max size 5MB
                    </p>
                  </div>

                  {/* Resume Preview */}
                  {formData.resume && (
                    <div className="border rounded-lg p-4 bg-muted/50">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <FileText className="h-8 w-8 text-blue-500" />
                          <div>
                            <p className="font-medium">Resume Uploaded</p>
                            <p className="text-sm text-muted-foreground">Your resume</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              try {
                                    const filename = getFilenameFromBase64(formData.resume, 'resume');
                                    openBase64InNewTab(formData.resume, filename);
                                  } catch (error) {
                                console.error('Error opening resume:', error);
                                toast.error('Failed to open resume. Please try again.');
                              }
                            }}
                          >
                            <ExternalLink className="h-4 w-4 mr-1" />
                            View
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={async () => {
                              try {
                                const token = localStorage.getItem('token');
                                const response = await fetch(apiUrl('/api/auth/profile'), {
                                  method: 'PUT',
                                  headers: {
                                    'Content-Type': 'application/json',
                                    'Authorization': `Bearer ${token}`,
                                  },
                                  body: JSON.stringify({
                                    profile: {
                                      resume: '',
                                    },
                                  }),
                                });

                                if (response.ok) {
                                  setFormData(prev => ({
                                    ...prev,
                                    resume: '',
                                  }));
                                  toast.success('Resume removed');
                                  try { notifyProfileUpdated(); } catch {}
                                } else {
                                  throw new Error('Failed to remove resume');
                                }
                              } catch (error) {
                                console.error('Resume removal error:', error);
                                toast.error('Failed to remove resume');
                              }
                            }}
                            className="text-destructive hover:text-destructive"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        );

      default:
        return <div>Select a section</div>;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50/30">
      <Header />
      
      <div className="flex-1 flex">
        {/* Mobile Sidebar Overlay */}
        {mobileSidebarOpen && (
          <div 
            className="fixed inset-0 bg-black/50 z-40 lg:hidden"
            onClick={() => setMobileSidebarOpen(false)}
          />
        )}

        {/* Sidebar Navigation */}
        <div className={`w-80 bg-card border-r border-border fixed lg:relative inset-y-0 left-0 z-50 transform transition-transform duration-300 ease-in-out ${
          mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}>
          <div className="p-4 sm:p-6 border-b">
            <div>
              <p className="font-semibold text-base sm:text-lg">{user?.name}</p>
              <p className="text-xs sm:text-sm text-muted-foreground">Candidate</p>
            </div>
          </div>

          {/* Profile Completeness */}
          <div className="p-4 sm:p-6 border-b">
            <div className="space-y-3">
              <div className="flex justify-between text-xs sm:text-sm">
                <span className="font-medium">Profile Completeness</span>
                <span className="text-primary font-semibold">{profileCompleteness}%</span>
              </div>
              <Progress value={profileCompleteness} className="h-2" />
              <p className="text-xs text-muted-foreground">
                Complete your profile to get better job matches
              </p>
            </div>
          </div>

          {/* Quick Nav to Dashboard */}
          <div className="p-4 border-b">
            <Button asChild variant="secondary" className="w-full justify-center">
              <RouterLink to="/candidate" onClick={() => setMobileSidebarOpen(false)}>
                <LayoutDashboard className="h-4 w-4 mr-2" />
                Dashboard
              </RouterLink>
            </Button>
          </div>

          {/* Navigation */}
          <nav className="p-4 space-y-1 overflow-y-auto h-[calc(100vh-280px)]">
            {sections.map((section) => {
              const Icon = section.icon;
              return (
                <button
                  key={section.id}
                  onClick={() => {
                    setActiveSection(section.id);
                    setMobileSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-3 text-sm rounded-lg transition-colors ${
                    activeSection === section.id
                      ? 'bg-primary/10 text-primary border border-primary/20'
                      : 'text-muted-foreground hover:bg-muted'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {section.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Main Content */}
        <div className="flex-1 lg:ml-0 w-full">
          {/* Mobile Header */}
          <div className="lg:hidden p-3 sm:p-4 border-b border-border bg-card flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setMobileSidebarOpen(true)}
                className="p-2"
              >
                <Menu className="h-5 w-5" />
              </Button>
              <div>
                <p className="font-semibold text-sm sm:text-base">{user?.name}</p>
                <p className="text-[11px] sm:text-xs text-muted-foreground">Profile: {profileCompleteness}% complete</p>
              </div>
            </div>
            {/* Avatar removed from mobile header to avoid duplication with navbar */}
          </div>

          {/* Section Navigation for Mobile */}
          <div className="lg:hidden border-b border-border bg-card overflow-x-auto">
            <div className="flex space-x-1 p-4 min-w-max">
              {sections.map((section) => {
                const Icon = section.icon;
                const hasData = hasSectionData(section.id);
                return (
                  <button
                    key={section.id}
                    onClick={() => setActiveSection(section.id)}
                    className={`flex flex-col items-center gap-1 px-3 py-2 rounded-lg text-xs transition-colors min-w-[70px] ${
                      activeSection === section.id
                        ? 'bg-primary/10 text-primary border border-primary/20'
                        : 'text-muted-foreground hover:bg-muted'
                    } ${hasData ? 'font-medium' : ''}`}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="text-center leading-tight">{section.label}</span>
                    {hasData && (
                      <div className="w-1 h-1 bg-blue-500 rounded-full mt-1" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-4 lg:p-6">
            {renderSectionContent()}
          </div>
        </div>
      </div>
    </div>
  );
}
