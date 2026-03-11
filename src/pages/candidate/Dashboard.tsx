import { useState, useEffect } from 'react';
import { apiUrl } from '@/lib/config';
import { Link } from 'react-router-dom';
import { Header } from '@/components/layout/Header';
import { Job, Application } from '@/data/mockData';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Search, MapPin, IndianRupee, Clock, Briefcase, FileText, Bookmark, BookmarkCheck, Zap, User, Settings, Bell, BarChart3, Heart, ExternalLink, Download, Github, Linkedin, Globe, Link as LinkIcon, Mail, Phone } from 'lucide-react';
import { downloadBase64File, getFilenameFromBase64, openBase64InNewTab } from '@/lib/uploads';
import { toast } from 'sonner';

export default function CandidateDashboard() {
  const { user, profileVersion } = useAuth();
  const [jobs, setJobs] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [jobContacts, setJobContacts] = useState<Record<string, { name?: string; email?: string; phone?: string }>>({});
  const [filteredJobs, setFilteredJobs] = useState<any[]>([]);
  const [savedJobs, setSavedJobs] = useState<string[]>([]);
  const [selectedJob, setSelectedJob] = useState<any | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [quickApplyOpen, setQuickApplyOpen] = useState(false);
  const [quickApplyJob, setQuickApplyJob] = useState<any | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [locationFilter, setLocationFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [remoteFilter, setRemoteFilter] = useState('all');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [applicationsTab, setApplicationsTab] = useState<'pending' | 'approved' | 'rejected'>('pending');
  const [profileLoading, setProfileLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  const [profileCompleteness, setProfileCompleteness] = useState(0);
  const [filterDialogOpen, setFilterDialogOpen] = useState(false);

  // Count only saved jobs that still exist in current jobs list
  const savedJobsExistingCount = jobs.filter(j => savedJobs.includes(j.id)).length;

  // Helpers to normalize application/job relationships regardless of backend/local shape
  const getAppJobId = (app: any): string | undefined => {
    if (!app) return undefined;
    return app.jobId || app.job?.id || app.job?._id || app.job || undefined;
  };
  const getAppCandidateId = (app: any): string | undefined => {
    if (!app) return undefined;
    return app.candidateId || app.candidate?.id || app.candidate?._id || app.candidate || user?.id;
  };
  const normalizeApplication = (app: any): any => {
  const jobObj = app?.job && typeof app.job === 'object' ? app.job : null;
  const postedBy = jobObj?.postedBy && typeof jobObj.postedBy === 'object' ? jobObj.postedBy : null;
    return {
      id: app?.id || app?._id || `${Date.now()}`,
      jobId: getAppJobId(app),
      candidateId: getAppCandidateId(app),
      status: app?.status || 'pending',
      appliedAt: app?.appliedAt || app?.createdAt || new Date().toISOString(),
      // Fallback job info from populated application, used when job is not present in jobs list (e.g., deactivated)
      jobTitle: jobObj?.title || undefined,
      jobCompany: jobObj?.company || undefined,
      jobLocation: jobObj?.location || undefined,
      jobType: jobObj?.type || undefined,
      jobPostedByName: postedBy?.name || undefined,
      jobPostedByEmail: postedBy?.email || undefined,
      jobPostedByPhone: postedBy?.contactNumber || postedBy?.profile?.contactNumber || undefined,
    };
  };
  const hasAppliedForJob = (jobId: string): boolean => {
    return applications.some(a => getAppJobId(a) === jobId && getAppCandidateId(a) === user?.id);
  };

  // Keep Applications tab accessible even when empty; show empty-state UI within the tab

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        // Try to fetch from backend API
  const response = await fetch(apiUrl('/api/jobs'));

        if (response.ok) {
          const data = await response.json();
          // Convert backend format to frontend format
          const jobsData = data.jobs.map((job: any) => ({
            id: job.id,
            title: job.title,
            company: job.company,
            location: job.location,
            type: job.type,
            category: 'Technology', // Default category
            workMode: job.workMode || (job.remote ? 'remote' : 'on-site'),
            numberOfOpenings: job.numberOfOpenings || job.openings || 1,
            salary: Math.round((job.salaryMin + job.salaryMax) / 2), // Average salary
            description: job.description,
            requirements: job.requirements || [],
            responsibilities: job.responsibilities || [],
            requiredSkills: job.requiredSkills || job.tags || [],
            preferredSkills: [],
            experienceRequired: 'Not specified',
            educationRequirement: 'Not specified',
            employmentLevel: 'mid',
            tags: job.tags || [],
            deadline: job.deadline,
            postedBy: job.postedBy?.id || job.postedBy,
            postedByName: job.postedBy?.name || job.company || 'Unknown',
            postedByEmail: job.postedBy?.email || null,
            postedByPhone: job.postedBy?.contactNumber || job.postedBy?.profile?.contactNumber || null,
            salaryMin: job.salaryMin,
            salaryMax: job.salaryMax,
            applicationsCount: job.applicationsCount ?? job.applicationCount ?? job.applications?.length,
            createdAt: job.createdAt,
            isActive: job.isActive
          }));

          // Filter active jobs and sort by createdAt in descending order (most recent first)
          const activeJobs = jobsData.filter((job: any) => job.isActive);
          const sortedJobs = activeJobs.sort((a: any, b: any) => 
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
          setJobs(sortedJobs);
          setFilteredJobs(sortedJobs);
        } else {
          throw new Error('API fetch failed');
        }
      } catch (error) {
        console.warn('API fetch failed, falling back to localStorage:', error);
        // Fallback to localStorage
        const storedJobs = JSON.parse(localStorage.getItem('mockJobs') || '[]');
        const activeJobs = storedJobs.filter((job: any) => job.isActive);
        const sortedJobs = activeJobs.sort((a: any, b: any) => 
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        setJobs(sortedJobs);
        setFilteredJobs(sortedJobs);
      }
    };

    fetchJobs();

    const loadApplications = async () => {
      try {
        const token = localStorage.getItem('token');
  let apps: any[] | null = null;
        if (token) {
          // Correct candidate endpoint per backend docs
          try {
            const res = await fetch(apiUrl('/api/applications/my'), { headers: { Authorization: `Bearer ${token}` } });
            if (res.ok) {
              const data = await res.json();
              const list = Array.isArray(data) ? data : (Array.isArray(data.applications) ? data.applications : null);
              if (list) { apps = list as any[]; }
            }
          } catch {}
        }
        if (!apps) {
          const fromMock = JSON.parse(localStorage.getItem('mockApplications') || '[]');
          const fromGeneric = JSON.parse(localStorage.getItem('applications') || '[]');
          const merged = [...fromMock, ...fromGeneric];
          apps = merged.filter((app: any) => getAppCandidateId(app) === user?.id);
        }
        // Normalize all application items to a consistent shape consumed by UI
        const normalized = (apps || []).map(normalizeApplication).filter(a => Boolean(a.jobId));
        setApplications(normalized);
      } catch (e) {
        console.warn('Failed to load applications, defaulting to localStorage', e);
        const storedApplications = JSON.parse(localStorage.getItem('mockApplications') || '[]');
        const userApps = storedApplications.filter((app: any) => getAppCandidateId(app) === user?.id).map(normalizeApplication);
        setApplications(userApps);
      }
    };

    loadApplications();

    // Load saved jobs (per-user key with legacy migration)
    const key = user?.id ? `savedJobs_${user.id}` : null;
    let saved: string[] = [];
    if (key) {
      const perUserRaw = localStorage.getItem(key);
      if (perUserRaw) {
        try { saved = JSON.parse(perUserRaw); } catch { saved = []; }
      } else {
        const legacyRaw = localStorage.getItem('savedJobs');
        if (legacyRaw) {
          try {
            const legacy = JSON.parse(legacyRaw);
            saved = Array.isArray(legacy) ? legacy : [];
            localStorage.setItem(key, JSON.stringify(saved));
          } catch { saved = []; }
        }
      }
    }
    setSavedJobs(saved);
  }, [user]);

  // Sync saved jobs from backend when authenticated
  useEffect(() => {
    const syncSaved = async () => {
      const token = localStorage.getItem('token');
      if (!token || !user?.id) return;
      try {
        const res = await fetch(apiUrl('/api/saved-jobs'), {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const data = await res.json();
        const backendIds = (data.savedJobs || []).map((j: any) => j.id || j._id || j);
        setSavedJobs(backendIds);
        localStorage.setItem(`savedJobs_${user.id}`, JSON.stringify(backendIds));
      } catch {}
    };
    syncSaved();
  }, [user?.id]);

  useEffect(() => {
    let filtered = jobs;

    if (searchTerm) {
      filtered = filtered.filter(job =>
        job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        job.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
        job.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    if (locationFilter !== 'all') {
      filtered = filtered.filter(job => job.location.includes(locationFilter));
    }

    if (typeFilter !== 'all') {
      filtered = filtered.filter(job => job.type === typeFilter);
    }

    if (remoteFilter === 'remote') {
      filtered = filtered.filter(job => job.workMode === 'remote');
    } else if (remoteFilter === 'on-site') {
      filtered = filtered.filter(job => job.workMode === 'on-site');
    }

    setFilteredJobs(filtered);
  }, [searchTerm, locationFilter, typeFilter, remoteFilter, jobs]);

  // Prune saved job IDs that no longer exist in the current jobs list
  useEffect(() => {
    if (!savedJobs.length) return;
    const activeIds = new Set(jobs.map(j => j.id));
    const pruned = savedJobs.filter(id => activeIds.has(id));
    if (pruned.length !== savedJobs.length) {
      setSavedJobs(pruned);
      if (user?.id) {
        localStorage.setItem(`savedJobs_${user.id}`, JSON.stringify(pruned));
      }
    }
  }, [jobs]);

  // Fetch missing recruiter contact info for accepted applications as a last-resort fallback
  useEffect(() => {
    const run = async () => {
      try {
        const token = localStorage.getItem('token');
        const approvedApps = applications.filter((a: any) => a.status === 'accepted');
        const toFetch: string[] = [];
        for (const app of approvedApps) {
          const jobId = getAppJobId(app);
          if (!jobId) continue;
          const job = jobs.find(j => j.id === jobId);
          const hasEmail = Boolean(job?.postedByEmail || (app as any).jobPostedByEmail || jobContacts[jobId]?.email);
          const hasPhone = Boolean((job as any)?.postedByPhone || (app as any).jobPostedByPhone || jobContacts[jobId]?.phone);
          if (!hasEmail && !hasPhone && !toFetch.includes(jobId)) {
            toFetch.push(jobId);
          }
        }
        if (!toFetch.length) return;
        // Fetch in parallel
        const results = await Promise.allSettled(
          toFetch.map(async (jobId) => {
            const res = await fetch(apiUrl(`/api/jobs/${jobId}`), {
              headers: token ? { Authorization: `Bearer ${token}` } : undefined,
            });
            if (!res.ok) return { jobId, data: null };
            const job = await res.json();
            const postedBy = job?.postedBy || {};
            const phone = postedBy?.contactNumber || postedBy?.profile?.contactNumber;
            return { jobId, data: { name: postedBy?.name, email: postedBy?.email, phone } };
          })
        );
        const next: Record<string, { name?: string; email?: string; phone?: string }> = {};
        for (const r of results) {
          if (r.status === 'fulfilled' && r.value?.data) {
            next[r.value.jobId] = r.value.data;
          }
        }
        if (Object.keys(next).length) {
          setJobContacts(prev => ({ ...prev, ...next }));
        }
      } catch {}
    };
    run();
  }, [applications, jobs]);

  // Fetch candidate profile for preview
  useEffect(() => {
    const loadProfile = async () => {
      try {
        setProfileLoading(true);
        const token = localStorage.getItem('token');
        const res = await fetch(apiUrl('/api/auth/me'), {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const userData = await res.json();
          setProfile(userData);
          setProfileCompleteness(computeProfileCompleteness(userData));
        }
      } catch (e) {
        console.error('Failed to load profile preview', e);
      } finally {
        setProfileLoading(false);
      }
    };

    // load on mount and whenever profile updates anywhere (e.g., after save in Profile page)
    loadProfile();
  }, [profileVersion]);

  const toggleSaveJob = async (jobId: string) => {
    if (!user) return;
    const token = localStorage.getItem('token');
    const isSaved = savedJobs.includes(jobId);
    // optimistic update
    const next = isSaved ? savedJobs.filter(id => id !== jobId) : [...savedJobs, jobId];
    setSavedJobs(next);
    localStorage.setItem(`savedJobs_${user.id}`, JSON.stringify(next));
    try {
      if (token) {
        const res = await fetch(apiUrl('/api/saved-jobs'), {
          method: isSaved ? 'DELETE' : 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ jobId }),
        });
        if (!res.ok) throw new Error('Failed to update saved jobs');
        const data = await res.json();
        // reconcile with backend result
        const backendIds = (data.savedJobs || []).map((j: any) => j.id || j._id || j);
        setSavedJobs(backendIds);
        localStorage.setItem(`savedJobs_${user.id}`, JSON.stringify(backendIds));
        toast.success(isSaved ? 'Removed from saved jobs' : 'Job saved successfully');
      } else {
        toast.info(isSaved ? 'Removed locally (not logged in token?)' : 'Saved locally');
      }
    } catch (e:any) {
      // rollback optimistic update on error
      setSavedJobs(savedJobs);
      localStorage.setItem(`savedJobs_${user.id}`, JSON.stringify(savedJobs));
      toast.error(e.message || 'Could not update saved job');
    }
  };

  const quickApply = (job: any) => {
    if (profileCompleteness < 75) {
      toast.error('Complete at least 75% of your profile before applying to jobs');
      setActiveTab('profile');
      return;
    }
    // Open confirmation dialog first
    setQuickApplyJob(job);
    setQuickApplyOpen(true);
  };

  const performQuickApply = async () => {
    if (!quickApplyJob || !user) return;
    const jobId = quickApplyJob.id;
    // Prevent duplicate applications
    if (hasAppliedForJob(jobId)) {
      toast.info('You have already applied to this job.');
      setQuickApplyOpen(false);
      return;
    }

    // Try backend first
    const token = localStorage.getItem('token');
    let success = false;
    let createdApp: Application | null = null;
    if (token) {
      try {
        const res = await fetch(apiUrl('/api/applications'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ jobId }),
        });
        if (res.ok) {
          const app = await res.json();
          createdApp = {
            id: (app as any)?.id || (app as any)?._id || `${Date.now()}`,
            candidateId: user.id,
            jobId,
            status: (app as any)?.status || 'pending',
            appliedAt: (app as any)?.appliedAt || new Date().toISOString(),
          } as Application;
          success = true;
        } else {
          try {
            const err = await res.json();
            if (res.status === 400 && /already applied/i.test(err?.message || '')) {
              // Sync applications from backend so UI reflects reality
              try {
                const token2 = localStorage.getItem('token');
                if (token2) {
                  const r = await fetch(apiUrl('/api/applications/my'), { headers: { Authorization: `Bearer ${token2}` } });
                  if (r.ok) {
                    const data2 = await r.json();
                    const list2 = Array.isArray(data2) ? data2 : (Array.isArray(data2.applications) ? data2.applications : []);
                    const normalized2 = (list2 || []).map(normalizeApplication).filter(a => Boolean(a.jobId));
                    setApplications(normalized2);
                  }
                }
              } catch {}
              toast.info('You have already applied to this job.');
              setQuickApplyOpen(false);
              return;
            }
            toast.error(err?.message || 'Failed to submit application');
          } catch {
            toast.error('Failed to submit application');
          }
        }
      } catch {
        // will fallback to local
      }
    }

    if (!success) {
      // Fallback to localStorage mock
      createdApp = {
        id: `${Date.now()}`,
        candidateId: user.id,
        jobId,
        status: 'pending',
        appliedAt: new Date().toISOString(),
      } as Application;
      const existing = JSON.parse(localStorage.getItem('mockApplications') || '[]');
      localStorage.setItem('mockApplications', JSON.stringify([createdApp, ...existing]));
      success = true;
    }

    if (success && createdApp) {
      // Update state (normalized)
      setApplications(prev => [normalizeApplication(createdApp), ...prev]);
      // Optimistically bump count on job if known
      setJobs(prev => prev.map(j => j.id === jobId ? {
        ...j,
        applicationsCount: typeof j.applicationsCount === 'number' ? (j.applicationsCount + 1) : j.applicationsCount,
      } : j));
      toast.success('Application submitted successfully.');
    } else {
      toast.error('Failed to submit application. Please try again.');
    }

    setQuickApplyOpen(false);
    setQuickApplyJob(null);
  };

  const withdrawApplication = async (application: any) => {
    try {
      const token = localStorage.getItem('token');
      if (token) {
        // Prefer deletion: remove application entirely
        const res = await fetch(apiUrl(`/api/applications/${application.id}`), {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          // Remove from state
          setApplications(prev => prev.filter((a: any) => a.id !== application.id));
          // Optimistically decrement job applications count if present
          setJobs(prev => prev.map(j => j.id === getAppJobId(application) ? {
            ...j,
            applicationsCount: typeof (j as any).applicationsCount === 'number' ? Math.max(0, (j as any).applicationsCount - 1) : (j as any).applicationsCount,
          } : j));
          // Remove from local mocks
          const ls = JSON.parse(localStorage.getItem('mockApplications') || '[]').filter((a: any) => a.id !== application.id);
          localStorage.setItem('mockApplications', JSON.stringify(ls));
          toast.success('Application removed.');
          return;
        }
        // Non-OK: surface server message and do not fake success
        try {
          const err = await res.json();
          toast.error(err?.message || 'Failed to remove application');
        } catch {
          toast.error('Failed to remove application');
        }
      }
    } catch {}
    // No token or network error: do not claim success; suggest login/retry
    if (!localStorage.getItem('token')) {
      toast.error('Please log in to remove your application.');
    } else {
      toast.error('Network error while removing application. Please try again.');
    }
  };

  const getJobForApplication = (jobId: string) => {
    return jobs.find(job => job.id === jobId);
  };

  const getFallbackJobFromApplication = (app: any) => {
    // Construct a minimal job-like object from application-populated data
    if (!app) return undefined;
    const id = getAppJobId(app);
    if (!id) return undefined;
    return {
      id,
      title: app.jobTitle || 'Job',
      company: app.jobCompany || 'Company',
      location: app.jobLocation || '—',
      type: app.jobType || '—',
      description: '',
      requiredSkills: [],
      deadline: undefined,
      postedByName: app.jobPostedByName,
      postedByEmail: app.jobPostedByEmail,
      recruiterEmail: app.jobPostedByEmail,
    } as any;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'shortlisted': return 'bg-green-100 text-green-800 border-green-200';
      case 'rejected': return 'bg-red-100 text-red-800 border-red-200';
      case 'accepted': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'withdrawn': return 'bg-gray-200 text-gray-800 border-gray-300';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const computeProfileCompleteness = (userData: any) => {
    try {
      let completed = 0;
      const total = 9;
      const prof = userData?.profile || {};

      if (userData?.name && userData?.email) completed++;
      if (prof.contactNumber && prof.location) completed++;
      if (prof.bio || prof.summary) completed++;
      if (Array.isArray(prof.education) && prof.education.length > 0) completed++;
      if (Array.isArray(prof.experience) && prof.experience.length > 0) completed++;
      if (Array.isArray(prof.skills) && prof.skills.length > 0) completed++;
      if (Array.isArray(prof.projects) && prof.projects.length > 0) completed++;
      if (prof.linkedin || prof.github) completed++;
      if (prof.resume || (Array.isArray(prof.certificates) && prof.certificates.length > 0)) completed++;

      return Math.round((completed / total) * 100);
    } catch {
      return 0;
    }
  };

  // Profile completeness will be computed from /api/auth/me

  const navigationItems = [
    { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
    { id: 'jobs', label: 'Find Jobs', icon: Briefcase },
    { id: 'applications', label: 'Applications', icon: FileText },
    { id: 'saved', label: 'Saved Jobs', icon: BookmarkCheck },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <div className="space-y-5 sm:space-y-6">
            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
                <CardContent className="p-4 sm:p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs sm:text-sm font-medium text-blue-600">Applications</p>
                      <p className="text-xl sm:text-2xl font-bold text-blue-900">{applications.length}</p>
                    </div>
                    <FileText className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600" />
                  </div>
                </CardContent>
              </Card>

              {/* Interviews card removed as requested */}

              <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
                <CardContent className="p-4 sm:p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs sm:text-sm font-medium text-purple-600">Saved Jobs</p>
                      <p className="text-xl sm:text-2xl font-bold text-purple-900">{savedJobsExistingCount}</p>
                    </div>
                    <BookmarkCheck className="h-6 w-6 sm:h-8 sm:w-8 text-purple-600" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200">
                <CardContent className="p-4 sm:p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs sm:text-sm font-medium text-orange-600">Profile Score</p>
                      <p className="text-xl sm:text-2xl font-bold text-orange-900">{profileCompleteness}%</p>
                    </div>
                    <User className="h-6 w-6 sm:h-8 sm:w-8 text-orange-600" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Profile Completeness (only show if not 100%) */}
            {profileCompleteness < 100 && (
              <Card>
                <CardHeader className="pb-3 sm:pb-4">
                  <CardTitle className="text-base sm:text-lg">Profile Completeness</CardTitle>
                  <CardDescription className="text-sm">
                    {profileCompleteness < 75
                      ? 'Complete at least 75% of your profile to apply for jobs'
                      : 'Complete your profile to get better job matches'}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 sm:space-y-4">
                  <Progress value={profileCompleteness} className="h-2" />
                  <div className="flex justify-between text-xs sm:text-sm">
                    <span>{profileCompleteness}% Complete</span>
                    <Button variant="outline" size="sm" asChild className="h-9">
                      <Link to="/candidate/profile">Complete Profile</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Recent Applications */}
            <Card>
              <CardHeader className="pb-3 sm:pb-4">
                <CardTitle className="text-base sm:text-lg">Recent Applications</CardTitle>
                <CardDescription className="text-sm">Your most recent job applications</CardDescription>
              </CardHeader>
              <CardContent className="p-4 sm:p-6">
                {applications.slice(0, 3).map((application) => {
                  const job = getJobForApplication(application.jobId);
                  const jobDisplay = job || getFallbackJobFromApplication(application);
                  if (!jobDisplay) return null;

                  return (
                    <div key={application.id} className="flex items-center justify-between py-2.5 sm:py-3 border-b last:border-b-0">
                      <div className="flex-1">
                        <h4 className="font-semibold text-sm sm:text-base">{jobDisplay.title}</h4>
                        <p className="text-xs sm:text-sm text-muted-foreground">{jobDisplay.company}</p>
                        <div className="flex items-center gap-1.5 sm:gap-2 mt-1">
                          <Badge variant="outline" className={getStatusColor(application.status)}>
                            {application.status}
                          </Badge>
                          <span className="text-[11px] sm:text-xs text-muted-foreground">
                            Applied {new Date(application.appliedAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-9 text-xs"
                        onClick={() => { setSelectedJob(jobDisplay); setDetailsOpen(true); }}
                      >
                        View
                      </Button>
                    </div>
                  );
                })}
                {applications.length === 0 && (
                  <div className="text-center py-6">
                    <FileText className="h-10 w-10 sm:h-12 sm:w-12 mx-auto mb-4 text-muted-foreground" />
                    <p className="text-sm sm:text-base text-muted-foreground">No applications yet</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        );

      case 'jobs':
        return (
          <div className="space-y-6">
            {/* Search and Filters (desktop/tablet) */}
            <Card className="hidden sm:block">
              <CardContent className="p-5 sm:p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="space-y-1.5 sm:space-y-2">
                    <Label htmlFor="search" className="text-sm">Search Jobs</Label>
                    <div className="relative">
                      <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="search"
                        placeholder="Job title, company, skills..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10 h-10"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5 sm:space-y-2">
                    <Label className="text-sm">Location</Label>
                    <Select value={locationFilter} onValueChange={setLocationFilter}>
                      <SelectTrigger className="h-10">
                        <SelectValue placeholder="All locations" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All locations</SelectItem>
                        <SelectItem value="Remote">Remote</SelectItem>
                        <SelectItem value="San Francisco">San Francisco</SelectItem>
                        <SelectItem value="New York">New York</SelectItem>
                        <SelectItem value="Austin">Austin</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5 sm:space-y-2">
                    <Label className="text-sm">Job Type</Label>
                    <Select value={typeFilter} onValueChange={setTypeFilter}>
                      <SelectTrigger className="h-10">
                        <SelectValue placeholder="All types" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All types</SelectItem>
                        <SelectItem value="full-time">Full-time</SelectItem>
                        <SelectItem value="part-time">Part-time</SelectItem>
                        <SelectItem value="internship">Internship</SelectItem>
                        <SelectItem value="contract">Contract</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5 sm:space-y-2">
                    <Label className="text-sm">Work Mode</Label>
                    <Select value={remoteFilter} onValueChange={setRemoteFilter}>
                      <SelectTrigger className="h-10">
                        <SelectValue placeholder="All" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All</SelectItem>
                        <SelectItem value="remote">Remote only</SelectItem>
                        <SelectItem value="on-site">On-site only</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                {(searchTerm || locationFilter !== 'all' || typeFilter !== 'all' || remoteFilter !== 'all') && (
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => {
                      setSearchTerm('');
                      setLocationFilter('all');
                      setTypeFilter('all');
                      setRemoteFilter('all');
                    }}
                  >
                    Clear Filters
                  </Button>
                )}
              </CardContent>
            </Card>

            {/* Mobile search + filter trigger */}
            <div className="sm:hidden flex items-center gap-2">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search jobs..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 h-9 text-sm"
                />
              </div>
              <Button variant="outline" size="sm" className="h-9 px-3 text-xs" onClick={() => setFilterDialogOpen(true)}>
                Filters
              </Button>
            </div>

            {/* Jobs Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
              {filteredJobs.map((job) => {
                const hasApplied = hasAppliedForJob(job.id);
                const isSaved = savedJobs.includes(job.id);
                
                return (
                  <Card key={job.id} className="group hover:shadow-lg transition-all duration-300 hover:-translate-y-1 border hover:border-blue-200">
                    <CardHeader className="pb-3 sm:pb-4">
                      <div className="flex justify-between items-start mb-2 sm:mb-3">
                        <div className="flex-1">
                          <CardTitle className="text-base sm:text-lg mb-1 group-hover:text-blue-600 transition-colors line-clamp-2">
                            {job.title}
                          </CardTitle>
                          <CardDescription className="font-medium text-sm sm:text-base">
                            {job.company}
                          </CardDescription>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => toggleSaveJob(job.id)}
                          className="h-7 w-7 sm:h-8 sm:w-8"
                        >
                          {isSaved ? (
                            <BookmarkCheck className="h-4 w-4 text-blue-600 fill-blue-600" />
                          ) : (
                            <Bookmark className="h-4 w-4 text-muted-foreground" />
                          )}
                        </Button>
                      </div>
                      
                      <div className="flex flex-wrap gap-1.5 sm:gap-2">
                        <Badge variant="secondary" className="capitalize text-[10px] sm:text-xs py-0.5">{job.type}</Badge>
                        {job.workMode === 'remote' && <Badge variant="outline" className="text-[10px] sm:text-xs py-0.5">Remote</Badge>}
                        {hasApplied && <Badge className="bg-green-100 text-green-800 border-green-200 text-[10px] sm:text-xs py-0.5">Applied</Badge>}
                      </div>
                    </CardHeader>

                    <CardContent className="space-y-3 sm:space-y-4 pt-0">
                      {/* Brief Description */}
                      {job.description && (
                        <p className="text-xs sm:text-sm text-muted-foreground line-clamp-3">{job.description}</p>
                      )}

                      <div className="space-y-1.5 sm:space-y-2 text-xs sm:text-sm text-muted-foreground">
                        <div className="flex items-center gap-1.5 sm:gap-2">
                          <MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                          {job.location}
                        </div>
                        <div className="flex items-center gap-1.5 sm:gap-2">
                          <IndianRupee className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                          {job.salary ? `₹${Number(job.salary).toLocaleString()}` : 'Not specified'}
                        </div>
                        <div className="flex items-center gap-1.5 sm:gap-2">
                          <Briefcase className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                          Openings: {job.numberOfOpenings ?? 1}
                        </div>
                        <div className="flex items-center gap-1.5 sm:gap-2">
                          <Clock className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                          Closes {new Date(job.deadline).toLocaleDateString()}
                        </div>
                        <div className="flex items-center gap-1.5 sm:gap-2">
                          <User className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                          Posted by {job.postedByName || 'Unknown'}
                        </div>
                        <div className="flex items-center gap-1.5 sm:gap-2">
                          <FileText className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                          Applications received: {typeof (job as any).applicationsCount === 'number' ? (job as any).applicationsCount : (applications.filter(a => a.jobId === job.id).length || 'N/A')}
                        </div>
                      </div>

                      {/* Required Skills */}
                      {Array.isArray(job.requiredSkills) && job.requiredSkills.length > 0 && (
                        <div>
                          <div className="text-[11px] sm:text-xs font-medium mb-1">Required Skills</div>
                          <div className="flex flex-wrap gap-1">
                            {job.requiredSkills.slice(0, 6).map((tag: string) => (
                              <Badge key={tag} variant="outline" className="text-[10px] sm:text-xs py-0.5">{tag}</Badge>
                            ))}
                            {job.requiredSkills.length > 6 && (
                              <Badge variant="outline" className="text-[10px] sm:text-xs py-0.5">+{job.requiredSkills.length - 6} more</Badge>
                            )}
                          </div>
                        </div>
                      )}

                      <div className="flex gap-2">
                        <Button 
                          variant="outline"
                          className="flex-1 h-9 sm:h-10 text-xs sm:text-sm"
                          onClick={() => { setSelectedJob(job); setDetailsOpen(true); }}
                        >
                          View all details
                        </Button>
                        {!hasApplied && (
                          <Button 
                            variant="outline" 
                            onClick={() => quickApply(job)}
                            className="shrink-0 h-9 sm:h-10 text-xs sm:text-sm"
                          >
                            <Zap className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1" />
                            Quick Apply
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {filteredJobs.length === 0 && (
              <Card className="p-12 text-center">
                <Briefcase className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-semibold mb-2">No jobs found</h3>
                <p className="text-muted-foreground">Try adjusting your search filters</p>
              </Card>
            )}
          </div>
        );

      case 'applications':
        return (
          <div className="space-y-6">
            <Card>
              <CardContent className="p-4 sm:p-6">
                <Tabs value={applicationsTab} onValueChange={(v) => setApplicationsTab(v as any)}>
                  <TabsList className="mb-3 sm:mb-4">
                    <TabsTrigger value="pending" className="text-xs sm:text-sm">Pending</TabsTrigger>
                    <TabsTrigger value="approved" className="text-xs sm:text-sm">Approved</TabsTrigger>
                    <TabsTrigger value="rejected" className="text-xs sm:text-sm">Rejected</TabsTrigger>
                  </TabsList>

                  {(() => {
                    const approvedStatuses = new Set(['accepted','shortlisted']);
                    const lists = {
                      pending: applications.filter(a => a.status === 'pending'),
                      approved: applications.filter(a => approvedStatuses.has(a.status)),
                      rejected: applications.filter(a => a.status === 'rejected'),
                    } as const;

                    const renderList = (list: any[], emptyTitle: string) => {
                      if (!list.length) {
                        return (
                          <div className="text-center py-10 sm:py-12">
                            <FileText className="h-12 w-12 sm:h-16 sm:w-16 mx-auto mb-4 text-muted-foreground" />
                            <h3 className="text-base sm:text-lg font-semibold mb-2">{emptyTitle}</h3>
                            <p className="text-sm sm:text-base text-muted-foreground mb-5 sm:mb-6">Start applying to jobs to see them here</p>
                            <Button className="h-9 text-xs sm:h-10 sm:text-sm" onClick={() => setActiveTab('jobs')}>Browse Jobs</Button>
                          </div>
                        );
                      }

                      return (
                        <div className="space-y-4">
                          {list.map((application: any) => {
                            const job = getJobForApplication(application.jobId) || getFallbackJobFromApplication(application);
                            if (!job) return null;
                            const allowWithdraw = application.status === 'pending';
                            const contactFromCache = jobContacts[job.id] || {};
                            const recruiterContact = job.postedByEmail || job.recruiterEmail || application.jobPostedByEmail || contactFromCache.email || null;
                            const recruiterPhone = (job as any).postedByPhone || application.jobPostedByPhone || contactFromCache.phone || null;
                            const recruiterName = job.postedByName || contactFromCache.name || null;
                            return (
                              <Card key={application.id} className="hover:shadow-md transition-shadow">
                                <CardContent className="p-4 sm:p-6">
                                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
                                    <div className="flex-1 space-y-2">
                                      <h3 className="text-base sm:text-lg font-semibold">{job.title}</h3>
                                      <p className="text-sm text-muted-foreground">{job.company}</p>
                                      {job.description && (
                                        <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2">{job.description}</p>
                                      )}
                                      <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 sm:gap-2 text-xs sm:text-sm text-muted-foreground">
                                        <div className="flex items-center gap-1.5 sm:gap-2"><MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> {job.location}</div>
                                        <div className="flex items-center gap-1.5 sm:gap-2"><IndianRupee className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> {job.salary ? `₹${Number(job.salary).toLocaleString()}` : 'Not specified'}</div>
                                        <div className="flex items-center gap-1.5 sm:gap-2"><Clock className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Last date {job.deadline ? new Date(job.deadline).toLocaleDateString() : '—'}</div>
                                        <div className="flex items-center gap-1.5 sm:gap-2"><User className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Posted by {job.postedByName || 'Unknown'}</div>
                                        <div className="flex items-center gap-1.5 sm:gap-2"><FileText className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Applications received: {typeof (job as any).applicationsCount === 'number' ? (job as any).applicationsCount : ((applications.filter(a => getAppJobId(a) === job.id).length) || 'N/A')}</div>
                                        {application.status === 'accepted' && recruiterContact && (
                                          <div className="flex items-center gap-1.5 sm:gap-2"><Mail className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> <span className="font-medium">Email:</span> <a href={`mailto:${recruiterContact}`} className="underline" title={recruiterContact}>{recruiterContact}</a></div>
                                        )}
                                        {application.status === 'accepted' && recruiterPhone && (
                                          <div className="flex items-center gap-1.5 sm:gap-2"><Phone className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> <span className="font-medium">Contact:</span> <a href={`tel:${recruiterPhone}`} className="underline" title="Call recruiter">{recruiterPhone}</a></div>
                                        )}
                                      </div>
                                      {Array.isArray(job.requiredSkills) && job.requiredSkills.length > 0 && (
                                        <div className="flex flex-wrap gap-1 mt-1">
                                          {job.requiredSkills.slice(0, 6).map((s: string) => (
                                            <Badge key={s} variant="outline" className="text-[10px] sm:text-xs py-0.5">{s}</Badge>
                                          ))}
                                        </div>
                                      )}
                                      <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm mt-2">
                                        <Badge className={getStatusColor(application.status)}>
                                          {application.status.charAt(0).toUpperCase() + application.status.slice(1)}
                                        </Badge>
                                        <span className="text-muted-foreground">
                                          Applied {new Date(application.appliedAt).toLocaleDateString()}
                                        </span>
                                      </div>
                                      {application.status === 'accepted' && (
                                        <div className="mt-3 p-3 border rounded-md bg-green-50 text-xs sm:text-sm">
                                          <div className="font-medium text-green-800 mb-1">Application accepted — contact the recruiter for next steps</div>
                                          <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-green-900">
                                            {recruiterName && (
                                              <span className="flex items-center gap-1"><User className="h-4 w-4" /> {recruiterName}</span>
                                            )}
                                            {recruiterContact && (
                                              <span className="flex items-center gap-2">
                                                <Mail className="h-4 w-4" />
                                                <span className="font-medium">Email:</span>
                                                <a href={`mailto:${recruiterContact}`} className="underline" title={recruiterContact}>{recruiterContact}</a>
                                              </span>
                                            )}
                                            { recruiterPhone ? (
                                              <span className="flex items-center gap-2">
                                                <Phone className="h-4 w-4" />
                                                <span className="font-medium">Contact:</span>
                                                <a href={`tel:${recruiterPhone}`} className="underline" title="Call recruiter">{recruiterPhone}</a>
                                              </span>
                                            ) : null }
                                            {!recruiterContact && !recruiterPhone && (
                                              <span className="text-muted-foreground">Recruiter contact not available</span>
                                            )}
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                    <div className="flex gap-2 md:flex-col">
                                      <Button 
                                        variant="outline"
                                        className="h-9 sm:h-10 text-xs sm:text-sm"
                                        onClick={() => { setSelectedJob(job); setDetailsOpen(true); }}
                                      >
                                        View Job
                                      </Button>
                                      {allowWithdraw && (
                                        <Button 
                                          variant="destructive"
                                          className="h-9 sm:h-10 text-xs sm:text-sm"
                                          onClick={() => withdrawApplication(application)}
                                        >
                                          Withdraw
                                        </Button>
                                      )}
                                    </div>
                                  </div>
                                </CardContent>
                              </Card>
                            );
                          })}
                        </div>
                      );
                    };

                    return (
                      <>
                        <TabsContent value="pending">{renderList(lists.pending, 'No pending applications yet')}</TabsContent>
                        <TabsContent value="approved">{renderList(lists.approved, 'No approved applications yet')}</TabsContent>
                        <TabsContent value="rejected">{renderList(lists.rejected, 'No rejected applications yet')}</TabsContent>
                      </>
                    );
                  })()}
                </Tabs>
              </CardContent>
            </Card>
          </div>
        );

      case 'saved':
        return (
          <div className="space-y-6">
            <Card>
              <CardContent className="p-4 sm:p-6">
                {jobs.filter(job => savedJobs.includes(job.id)).length === 0 ? (
                  <div className="text-center py-10 sm:py-12">
                    <Bookmark className="h-12 w-12 sm:h-16 sm:w-16 mx-auto mb-4 text-muted-foreground" />
                    <h3 className="text-base sm:text-lg font-semibold mb-2">No saved jobs</h3>
                    <p className="text-sm sm:text-base text-muted-foreground mb-5 sm:mb-6">Save jobs you're interested in to find them easily later</p>
                    <Button className="h-9 text-xs sm:h-10 sm:text-sm" onClick={() => setActiveTab('jobs')}>
                      Browse Jobs
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                    {jobs.filter(job => savedJobs.includes(job.id)).map((job) => {
                      const hasApplied = hasAppliedForJob(job.id);
                      const isSaved = true;
                      return (
                        <Card key={job.id} className="group hover:shadow-lg transition-all duration-300 hover:-translate-y-1 border hover:border-blue-200">
                          <CardContent className="p-4 sm:p-6">
                            <div className="flex justify-between items-start mb-2 sm:mb-3">
                              <div className="flex-1">
                                <h3 className="font-semibold text-base sm:text-lg mb-1 group-hover:text-blue-600 transition-colors line-clamp-2">{job.title}</h3>
                                <p className="text-muted-foreground font-medium text-sm sm:text-base">{job.company}</p>
                              </div>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => toggleSaveJob(job.id)}
                                className="h-7 w-7 sm:h-8 sm:w-8"
                              >
                                {isSaved ? (
                                  <BookmarkCheck className="h-4 w-4 text-blue-600 fill-blue-600" />
                                ) : (
                                  <Bookmark className="h-4 w-4 text-muted-foreground" />
                                )}
                              </Button>
                            </div>

                            <div className="flex flex-wrap gap-1.5 sm:gap-2 mb-2 sm:mb-3">
                              <Badge variant="secondary" className="capitalize text-[10px] sm:text-xs py-0.5">{job.type}</Badge>
                              {job.workMode === 'remote' && <Badge variant="outline" className="text-[10px] sm:text-xs py-0.5">Remote</Badge>}
                              {hasApplied && <Badge className="bg-green-100 text-green-800 border-green-200 text-[10px] sm:text-xs py-0.5">Applied</Badge>}
                            </div>

                            {job.description && (
                              <p className="text-xs sm:text-sm text-muted-foreground line-clamp-3 mb-2 sm:mb-3">{job.description}</p>
                            )}

                            <div className="space-y-1.5 sm:space-y-2 text-xs sm:text-sm text-muted-foreground mb-3 sm:mb-4">
                              <div className="flex items-center gap-1.5 sm:gap-2">
                                <MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                {job.location}
                              </div>
                              <div className="flex items-center gap-1.5 sm:gap-2">
                                <IndianRupee className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                {job.salary ? `₹${Number(job.salary).toLocaleString()}` : 'Not specified'}
                              </div>
                              <div className="flex items-center gap-1.5 sm:gap-2">
                                <Briefcase className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                Openings: {job.numberOfOpenings ?? 1}
                              </div>
                              <div className="flex items-center gap-1.5 sm:gap-2">
                                <Clock className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                Closes {new Date(job.deadline).toLocaleDateString()}
                              </div>
                              <div className="flex items-center gap-1.5 sm:gap-2">
                                <User className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                Posted by {job.postedByName || 'Unknown'}
                              </div>
                              <div className="flex items-center gap-1.5 sm:gap-2">
                                <FileText className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                Applications received: {typeof (job as any).applicationsCount === 'number' ? (job as any).applicationsCount : ((applications.filter(a => getAppJobId(a) === job.id).length) || 'N/A')}
                              </div>
                            </div>

                            {Array.isArray(job.requiredSkills) && job.requiredSkills.length > 0 && (
                              <div className="mb-3 sm:mb-4">
                                <div className="text-[11px] sm:text-xs font-medium mb-1">Required Skills</div>
                                <div className="flex flex-wrap gap-1">
                                  {job.requiredSkills.slice(0, 6).map((tag: string) => (
                                    <Badge key={tag} variant="outline" className="text-[10px] sm:text-xs py-0.5">{tag}</Badge>
                                  ))}
                                  {job.requiredSkills.length > 6 && (
                                    <Badge variant="outline" className="text-[10px] sm:text-xs py-0.5">+{job.requiredSkills.length - 6} more</Badge>
                                  )}
                                </div>
                              </div>
                            )}

                            <div className="flex gap-2">
                              <Button 
                                variant="outline"
                                className="flex-1 h-9 sm:h-10 text-xs sm:text-sm"
                                onClick={() => { setSelectedJob(job); setDetailsOpen(true); }}
                              >
                                View all details
                              </Button>
                              {!hasApplied && (
                                <Button 
                                  variant="outline" 
                                  onClick={() => quickApply(job)}
                                  className="shrink-0 h-9 sm:h-10 text-xs sm:text-sm"
                                >
                                  <Zap className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1" />
                                  Quick Apply
                                </Button>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        );

      case 'profile': {
        if (profileLoading) {
          return (
            <Card className="p-8 text-center">
              <p className="text-muted-foreground">Loading profile…</p>
            </Card>
          );
        }

        const p = profile || {};
        const prof = p.profile || {};
        const has = {
          basic: Boolean(prof.contactNumber || prof.location || prof.bio || prof.summary || prof.gender || prof.dateOfBirth),
          education: Array.isArray(prof.education) && prof.education.length > 0,
          experience: Array.isArray(prof.experience) && prof.experience.length > 0,
          skills: Array.isArray(prof.skills) && prof.skills.length > 0,
          projects: Array.isArray(prof.projects) && prof.projects.length > 0,
          languages: Array.isArray(prof.languages) && prof.languages.length > 0,
          links: Boolean(prof.linkedin || prof.github || prof.portfolio || prof.website),
          resume: Boolean(prof.resume),
        };

        return (
          <div className="space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Profile Preview</CardTitle>
                  <CardDescription>A quick view of your profile details</CardDescription>
                </div>
                <Button asChild>
                  <Link to="/candidate/profile">Edit Profile</Link>
                </Button>
              </CardHeader>
              <CardContent className="space-y-8">
                {/* Centered Avatar Preview */}
                <div className="flex flex-col items-center text-center gap-2">
                  <Avatar className="h-24 w-24 ring-2 ring-muted">
                    <AvatarImage src={p.avatar || user?.avatar} alt={p.name} />
                    <AvatarFallback className="text-lg">{(p.name || user?.name)?.[0]?.toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div className="font-semibold">{p.name}</div>
                  <div className="text-sm text-muted-foreground">{p.email}</div>
                </div>
                {/* Basic Info */}
                <div>
                  <h3 className="font-semibold mb-3">Basic Information</h3>
                  {!has.basic ? (
                    <p className="text-sm text-muted-foreground">No additional basic details provided yet.</p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-muted-foreground">Full Name</span>
                        <p className="font-medium">{p.name || 'Not provided'}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Email</span>
                        <p>{p.email || 'Not provided'}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Phone</span>
                        <p>{prof.contactNumber || 'Not provided'}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Location</span>
                        <p>{prof.location || 'Not provided'}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Date of Birth</span>
                        <p>{prof.dateOfBirth ? new Date(prof.dateOfBirth).toLocaleDateString() : 'Not provided'}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Gender</span>
                        <p>{prof.gender || 'Not provided'}</p>
                      </div>
                      {prof.summary && (
                        <div className="md:col-span-2">
                          <span className="text-muted-foreground">Executive Summary</span>
                          <p className="mt-1">{prof.summary}</p>
                        </div>
                      )}
                      {prof.bio && (
                        <div className="md:col-span-2">
                          <span className="text-muted-foreground">Bio</span>
                          <p className="mt-1">{prof.bio}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Education */}
                <div>
                  <h3 className="font-semibold mb-3">Education</h3>
                  {!has.education ? (
                    <p className="text-sm text-muted-foreground">No education details added.</p>
                  ) : (
                    <div className="space-y-3">
                      {prof.education.map((edu: any, idx: number) => (
                        <div key={idx} className="border-l-4 border-blue-500 pl-3">
                          <p className="font-medium">{edu.qualification} in {edu.course}</p>
                          <p className="text-sm text-muted-foreground">{edu.institution}</p>
                          <p className="text-xs text-muted-foreground">{edu.startYear} - {edu.endYear || 'Present'} {edu.percentage ? `• ${edu.percentage}%` : ''}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Experience */}
                <div>
                  <h3 className="font-semibold mb-3">Experience</h3>
                  {!has.experience ? (
                    <p className="text-sm text-muted-foreground">No work experience added.</p>
                  ) : (
                    <div className="space-y-3">
                      {prof.experience.map((exp: any, idx: number) => (
                        <div key={idx} className="border-l-4 border-green-500 pl-3">
                          <p className="font-medium">{exp.role}</p>
                          <p className="text-sm text-muted-foreground">{exp.company}</p>
                          <p className="text-xs text-muted-foreground">{exp.startDate ? new Date(exp.startDate).toLocaleDateString() : ''} - {exp.endDate ? new Date(exp.endDate).toLocaleDateString() : 'Present'}</p>
                          {exp.description && <p className="text-sm mt-1">{exp.description}</p>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Skills */}
                <div>
                  <h3 className="font-semibold mb-3">Skills</h3>
                  {!has.skills ? (
                    <p className="text-sm text-muted-foreground">No skills added.</p>
                  ) : (
                    <div className="space-y-2">
                      <div>
                        <p className="text-sm text-muted-foreground mb-2">Primary</p>
                        <div className="flex flex-wrap gap-2">
                          {prof.skills.filter((s: any) => s.type === 'primary').map((s: any, i: number) => (
                            <Badge key={`p-${i}`} variant="secondary">{s.name} ({s.proficiency})</Badge>
                          ))}
                        </div>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground mb-2">Secondary</p>
                        <div className="flex flex-wrap gap-2">
                          {prof.skills.filter((s: any) => s.type === 'secondary').map((s: any, i: number) => (
                            <Badge key={`s-${i}`} variant="outline">{s.name} ({s.proficiency})</Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Projects */}
                <div>
                  <h3 className="font-semibold mb-3">Projects</h3>
                  {!has.projects ? (
                    <p className="text-sm text-muted-foreground">No projects added.</p>
                  ) : (
                    <div className="space-y-3">
                      {prof.projects.map((prj: any, idx: number) => (
                        <div key={idx} className="border rounded-md p-3">
                          <p className="font-medium">{prj.title}</p>
                          <p className="text-sm text-muted-foreground mt-1">{prj.description}</p>
                          {prj.techStack && <p className="text-xs text-muted-foreground mt-1">Tech: {prj.techStack}</p>}
                          {prj.link && (
                            <a href={prj.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center text-blue-600 text-sm mt-2">
                              <ExternalLink className="h-4 w-4 mr-1" /> View Project
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Languages & Links */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="font-semibold mb-3">Languages</h3>
                    {!has.languages ? (
                      <p className="text-sm text-muted-foreground">No languages added.</p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {prof.languages.map((lang: string, i: number) => (
                          <Badge key={i} variant="outline">{lang}</Badge>
                        ))}
                      </div>
                    )}
                  </div>
                  <div>
                    <h3 className="font-semibold mb-3">Social Links</h3>
                    {!has.links ? (
                      <p className="text-sm text-muted-foreground">No links added.</p>
                    ) : (
                      <div className="space-y-2">
                        {prof.linkedin && (
                          <a href={prof.linkedin} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-blue-600">
                            <Linkedin className="h-4 w-4" /> LinkedIn
                          </a>
                        )}
                        {prof.github && (
                          <a href={prof.github} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-gray-700">
                            <Github className="h-4 w-4" /> GitHub
                          </a>
                        )}
                        {prof.portfolio && (
                          <a href={prof.portfolio} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-purple-700">
                            <Globe className="h-4 w-4" /> Portfolio
                          </a>
                        )}
                        {prof.website && (
                          <a href={prof.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-green-700">
                            <LinkIcon className="h-4 w-4" /> Website
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Resume */}
                <div>
                  <h3 className="font-semibold mb-3">Resume</h3>
                  {!has.resume ? (
                    <p className="text-sm text-muted-foreground">No resume uploaded.</p>
                  ) : (
                    <div className="flex items-center justify-between p-3 border rounded-md bg-muted/50">
                      <div className="flex items-center gap-3">
                        <FileText className="h-6 w-6 text-blue-600" />
                        <div>
                          <p className="font-medium">Your resume</p>
                          <p className="text-xs text-muted-foreground">Preview or download</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            try {
                              const filename = getFilenameFromBase64(prof.resume, 'resume');
                              openBase64InNewTab(prof.resume, filename);
                            } catch (e) {
                              console.error('Open resume failed', e);
                            }
                          }}
                        >
                          <ExternalLink className="h-4 w-4 mr-1" /> View
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            try {
                              const filename = getFilenameFromBase64(prof.resume, 'resume');
                              downloadBase64File(prof.resume, filename);
                            } catch (e) {
                              console.error('Download resume failed', e);
                            }
                          }}
                        >
                          <Download className="h-4 w-4 mr-1" /> Download
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        );
      }

      default:
        return <div>Content for {activeTab}</div>;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50/30">
      <Header />
      
      <div className="flex-1 flex">
        {/* Sidebar Navigation */}
  <div className="w-64 bg-white border-r hidden lg:block lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] lg:overflow-auto">
          <div className="p-6 border-b">
            <div className="flex items-center gap-3">
              <Avatar className="h-10 w-10">
                <AvatarImage src={user?.avatar} alt={user?.name} />
                <AvatarFallback>{user?.name?.[0]?.toUpperCase()}</AvatarFallback>
              </Avatar>
              <div>
                <p className="font-semibold text-sm">{user?.name}</p>
                <p className="text-xs text-muted-foreground">Candidate</p>
              </div>
            </div>
          </div>

          <nav className="p-4 space-y-1">
            {navigationItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2 text-sm rounded-lg transition-colors ${
                    activeTab === item.id
                      ? 'bg-blue-50 text-blue-700 border border-blue-200'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Mobile Navigation */}
        <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t z-40">
          <div className="flex justify-around p-2">
            {navigationItems.slice(0, 4).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex flex-col items-center p-2 rounded-lg transition-colors ${
                    activeTab === item.id
                      ? 'text-blue-600 bg-blue-50'
                      : 'text-gray-600'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span className="text-xs mt-1">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 lg:ml-0 pb-20 lg:pb-0">
          <div className="p-4 sm:p-6">
            {/* Welcome Header */}
            <div className="mb-6 sm:mb-8">
              <h1 className="text-2xl sm:text-3xl font-bold mb-1.5 sm:mb-2">
                {activeTab === 'dashboard' ? `Welcome back, ${user?.name}! 👋` :
                 activeTab === 'jobs' ? 'Find Your Dream Job' :
                 activeTab === 'applications' ? 'My Applications' :
                 activeTab === 'saved' ? 'Saved Jobs' :
                 'Dashboard'}
              </h1>
              <p className="text-sm sm:text-base text-muted-foreground">
                {activeTab === 'dashboard' ? 'Here\'s your job search overview' :
                 activeTab === 'jobs' ? 'Discover opportunities that match your skills' :
                 activeTab === 'applications' ? 'Track your job applications and their status' :
                 activeTab === 'saved' ? 'Jobs you\'ve saved for later' :
                 'Manage your profile and settings'}
              </p>
            </div>

            {renderContent()}
          </div>
        </div>
      </div>

      
      {/* Global job details dialog */}
      <JobDetailsDialog open={detailsOpen} onOpenChange={(v) => { setDetailsOpen(v); if (!v) setSelectedJob(null); }} job={selectedJob} />
      {/* Mobile Filters Dialog */}
      <Dialog open={filterDialogOpen} onOpenChange={setFilterDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg">Filters</DialogTitle>
            <DialogDescription className="text-sm">Refine your job search</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="m-search" className="text-xs font-medium">Search</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="m-search"
                  placeholder="Job title, company, skills..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 h-9 text-sm"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-medium">Location</Label>
              <Select value={locationFilter} onValueChange={setLocationFilter}>
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue placeholder="All locations" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All locations</SelectItem>
                  <SelectItem value="Remote">Remote</SelectItem>
                  <SelectItem value="San Francisco">San Francisco</SelectItem>
                  <SelectItem value="New York">New York</SelectItem>
                  <SelectItem value="Austin">Austin</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-medium">Job Type</Label>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue placeholder="All types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All types</SelectItem>
                  <SelectItem value="full-time">Full-time</SelectItem>
                  <SelectItem value="part-time">Part-time</SelectItem>
                  <SelectItem value="internship">Internship</SelectItem>
                  <SelectItem value="contract">Contract</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-medium">Work Mode</Label>
              <Select value={remoteFilter} onValueChange={setRemoteFilter}>
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue placeholder="All" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="remote">Remote only</SelectItem>
                  <SelectItem value="on-site">On-site only</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {(searchTerm || locationFilter !== 'all' || typeFilter !== 'all' || remoteFilter !== 'all') && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => { setSearchTerm(''); setLocationFilter('all'); setTypeFilter('all'); setRemoteFilter('all'); }}
                className="h-9 text-xs"
              >
                Clear Filters
              </Button>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFilterDialogOpen(false)} className="h-9 text-xs">Close</Button>
            <Button onClick={() => setFilterDialogOpen(false)} className="h-9 text-xs">Apply</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Quick Apply confirmation dialog */}
      <Dialog open={quickApplyOpen} onOpenChange={setQuickApplyOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Quick Apply</DialogTitle>
            <DialogDescription>
              {quickApplyJob ? (
                <>
                  You are about to apply to <span className="font-medium">{quickApplyJob.title}</span> at <span className="font-medium">{quickApplyJob.company}</span>.
                  Your full profile information will be sent to the recruiter.
                </>
              ) : 'Your full profile will be sent to the recruiter.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 text-sm text-muted-foreground">
            <div className="flex items-center gap-2"><MapPin className="h-4 w-4" /> {quickApplyJob?.location}</div>
            <div className="flex items-center gap-2"><IndianRupee className="h-4 w-4" /> {quickApplyJob?.salary ? `₹${Number(quickApplyJob?.salary).toLocaleString()}` : 'Not specified'}</div>
            <div className="flex items-center gap-2"><Clock className="h-4 w-4" /> Last date {quickApplyJob?.deadline ? new Date(quickApplyJob?.deadline).toLocaleDateString() : '—'}</div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setQuickApplyOpen(false)}>Cancel</Button>
            <Button onClick={performQuickApply}>Apply</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
 
// Job Details Dialog (render once at root to avoid multiple instances)
// Placed after default export to keep component tree simple
function JobDetailsDialog({ open, onOpenChange, job }: { open: boolean; onOpenChange: (v: boolean) => void; job: any | null; }) {
  if (!job) return null;

  const skills = job.requiredSkills || job.tags || [];
  const responsibilities = job.responsibilities || [];
  const requirements = job.requirements || [];
  // Remove any leading bullet/number markers users may have typed into the text
  const cleanBullet = (s: string) => (s || '').replace(/^\s*(?:[•·●*\-–—]+|\d+[.)])\s*/u, '');
  // Salary display: collapse identical min/max to a single value, show whichever exists, else fallback
  const salaryDisplay = (() => {
    const min = Number(job.salaryMin);
    const max = Number(job.salaryMax);
    const hasMin = !isNaN(min) && min > 0;
    const hasMax = !isNaN(max) && max > 0;
    if (hasMin && hasMax) {
      if (min === max) return `₹${min.toLocaleString()}`;
      const low = Math.min(min, max);
      const high = Math.max(min, max);
      return `₹${low.toLocaleString()} - ₹${high.toLocaleString()}`;
    }
    if (hasMin) return `₹${min.toLocaleString()}`;
    if (hasMax) return `₹${max.toLocaleString()}`;
    return job.salary ? `₹${Number(job.salary).toLocaleString()}` : 'Not specified';
  })();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{job.title}</DialogTitle>
          <DialogDescription>{job.company}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
            <div><span className="text-muted-foreground">Location:</span> {job.location}</div>
            <div><span className="text-muted-foreground">Type:</span> {job.type}</div>
            <div><span className="text-muted-foreground">Work Mode:</span> {job.workMode}</div>
            <div><span className="text-muted-foreground">Salary:</span> {salaryDisplay}</div>
            <div><span className="text-muted-foreground">Posted By:</span> {job.postedByName || 'Unknown'}</div>
            <div><span className="text-muted-foreground">Posted On:</span> {job.createdAt ? new Date(job.createdAt).toLocaleDateString() : '—'}</div>
            <div><span className="text-muted-foreground">Last Date:</span> {job.deadline ? new Date(job.deadline).toLocaleDateString() : '—'}</div>
            <div><span className="text-muted-foreground">Applications:</span> {typeof (job as any).applicationsCount === 'number' ? (job as any).applicationsCount : 'N/A'}</div>
          </div>

          {job.description && (
            <div>
              <div className="font-medium mb-1">Job Description</div>
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{job.description}</p>
            </div>
          )}

          {requirements.length > 0 && (
            <div>
              <div className="font-medium mb-1">Requirements</div>
              <ul className="list-disc pl-5 space-y-1 text-sm">
                {requirements.map((r: string, i: number) => <li key={`req-${i}`}>{cleanBullet(r)}</li>)}
              </ul>
            </div>
          )}

          {responsibilities.length > 0 && (
            <div>
              <div className="font-medium mb-1">Responsibilities</div>
              <ul className="list-disc pl-5 space-y-1 text-sm">
                {responsibilities.map((r: string, i: number) => <li key={`resp-${i}`}>{cleanBullet(r)}</li>)}
              </ul>
            </div>
          )}

          {skills.length > 0 && (
            <div>
              <div className="font-medium mb-1">Skills Required</div>
              <div className="flex flex-wrap gap-2">
                {skills.map((s: string) => (
                  <Badge key={s} variant="outline">{s}</Badge>
                ))}
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
