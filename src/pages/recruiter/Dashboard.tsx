import { useState, useEffect } from 'react';
import { apiUrl } from '@/lib/config';
import { Link, useNavigate } from 'react-router-dom';
import { Header } from '@/components/layout/Header';
import { Job } from '@/data/mockData';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Plus, Edit, Trash2, Users, Briefcase, Eye, Download, BarChart3, FileText, Mail, Calendar, MapPin, IndianRupee, Filter, Menu, X, Search, Phone, CheckCircle } from 'lucide-react';
import { downloadBase64File, getFilenameFromBase64, openBase64InNewTab } from '@/lib/uploads';

export default function RecruiterDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [filteredApplications, setFilteredApplications] = useState<any[]>([]);
  const [appsLoading, setAppsLoading] = useState(false);
  const [appsVersion, setAppsVersion] = useState(0);
  const [showJobModal, setShowJobModal] = useState(false);
  const [selectedJob, setSelectedJob] = useState<any | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [jobFilter, setJobFilter] = useState('all');
  const [activeSection, setActiveSection] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showApplicantModal, setShowApplicantModal] = useState(false);
  const [selectedApplication, setSelectedApplication] = useState<any | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [jobToDelete, setJobToDelete] = useState<any | null>(null);

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const token = localStorage.getItem('token');
        if (token) {
          // Try to fetch from backend API
          const response = await fetch(apiUrl('/api/jobs/my/jobs'), {
            headers: { 'Authorization': `Bearer ${token}` }
          });

          if (response.ok) {
            const data = await response.json();
            // Convert backend format to frontend format
            const jobsData = data.map((job: any) => ({
              id: job.id,
              title: job.title,
              company: job.company,
              location: job.location,
              type: job.type,
              category: 'Technology', // Default category
              workMode: job.remote ? 'remote' : 'on-site',
              numberOfOpenings: 1,
              salary: Math.round((job.salaryMin + job.salaryMax) / 2), // Average salary
              description: job.description,
              requirements: job.requirements || [],
              responsibilities: job.responsibilities || [],
              requiredSkills: job.tags || [],
              preferredSkills: [],
              experienceRequired: 'Not specified',
              educationRequirement: 'Not specified',
              employmentLevel: 'mid',
              tags: job.tags || [],
              deadline: job.deadline,
              postedBy: job.postedBy?.id || user?.id,
              createdAt: job.createdAt,
              isActive: job.isActive
            }));

            // Sort jobs by createdAt in descending order (most recent first)
            const sortedJobs = jobsData.sort((a: Job, b: Job) => 
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
            );
            setJobs(sortedJobs);
          } else {
            // Fallback to localStorage
            const storedJobs = JSON.parse(localStorage.getItem('mockJobs') || '[]');
            const recruiterJobs = storedJobs.filter((job: Job) => job.postedBy === user?.id);
            const sortedJobs = recruiterJobs.sort((a: Job, b: Job) => 
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
            );
            setJobs(sortedJobs);
          }
        } else {
          // Fallback to localStorage if no token
          const storedJobs = JSON.parse(localStorage.getItem('mockJobs') || '[]');
          const recruiterJobs = storedJobs.filter((job: Job) => job.postedBy === user?.id);
          const sortedJobs = recruiterJobs.sort((a: Job, b: Job) => 
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
          setJobs(sortedJobs);
        }
      } catch (error) {
        console.error('Error fetching jobs:', error);
        // Fallback to localStorage on error
        const storedJobs = JSON.parse(localStorage.getItem('mockJobs') || '[]');
        const recruiterJobs = storedJobs.filter((job: Job) => job.postedBy === user?.id);
        const sortedJobs = recruiterJobs.sort((a: Job, b: Job) => 
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        setJobs(sortedJobs);
      }
    };

    if (user) {
      fetchJobs();
    }
  }, [user]);

  // Normalize application shape from backend/local
  const getAppJobId = (app: any) => app?.jobId || app?.job?.id || app?.job?._id || app?.job;
  const getAppCandidateId = (app: any) => app?.candidateId || app?.candidate?.id || app?.candidate?._id || app?.candidate;
  const normalizeRecruiterApp = (app: any) => ({
    id: app?.id || app?._id,
    status: app?.status || 'pending',
    appliedAt: app?.appliedAt || app?.createdAt || new Date().toISOString(),
    job: app?.job,
    jobId: getAppJobId(app),
    candidate: app?.candidate,
    candidateId: getAppCandidateId(app),
    resumeUrl: app?.resumeUrl || app?.candidate?.profile?.resume,
  });

  useEffect(() => {
    const loadRecruiterApplications = async () => {
      try {
        setAppsLoading(true);
        const token = localStorage.getItem('token');
        let apps: any[] | null = null;
        if (token) {
          const res = await fetch(apiUrl('/api/applications/recruiter'), {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data)) apps = data;
          } else {
            let msg = 'Failed to load applications';
            try {
              const err = await res.json();
              if (err?.message) msg = err.message;
            } catch {}
            toast.error(msg);
          }
        }
        if (!apps) {
          const stored = JSON.parse(localStorage.getItem('mockApplications') || '[]');
          // Filter applications that belong to my jobs
          const recruiterApps = stored.filter((app: any) => jobs.some(job => job.id === getAppJobId(app)));
          apps = recruiterApps;
        }
        const normalized = (apps || []).map(normalizeRecruiterApp);
        setApplications(normalized);
        setFilteredApplications(normalized);
      } catch (e) {
        const stored = JSON.parse(localStorage.getItem('mockApplications') || '[]');
        const recruiterApps = stored.filter((app: any) => jobs.some(job => job.id === getAppJobId(app)));
        const normalized = recruiterApps.map(normalizeRecruiterApp);
        setApplications(normalized);
        setFilteredApplications(normalized);
        toast.error('Could not load applications');
      } finally {
        setAppsLoading(false);
      }
    };
    if (jobs.length) loadRecruiterApplications();
  }, [jobs, appsVersion]);

  useEffect(() => {
    let filtered = applications;

    if (searchTerm) {
      filtered = filtered.filter(app => {
        const candidate = getCandidateInfo(app);
        return candidate?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
               candidate?.email?.toLowerCase().includes(searchTerm.toLowerCase());
      });
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(app => app.status === statusFilter);
    }

    if (jobFilter !== 'all') {
      filtered = filtered.filter(app => getAppJobId(app) === jobFilter);
    }

    setFilteredApplications(filtered);
  }, [searchTerm, statusFilter, jobFilter, applications]);

  const handleDeleteJob = async (jobId: string) => {
    try {
      const token = localStorage.getItem('token');
      if (token) {
        // Try to delete from backend API
        const response = await fetch(apiUrl(`/api/jobs/${jobId}`), {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.ok) {
          // Remove from local state
          setJobs(jobs.filter(j => j.id !== jobId));
          toast.success('Job deleted successfully');
          return;
        }
      }
    } catch (error) {
      console.warn('API delete failed, falling back to localStorage:', error);
    }

    // Fallback to localStorage
    const storedJobs = JSON.parse(localStorage.getItem('mockJobs') || '[]');
    const updatedJobs = storedJobs.filter((j: Job) => j.id !== jobId);
    localStorage.setItem('mockJobs', JSON.stringify(updatedJobs));
    setJobs(jobs.filter(j => j.id !== jobId));
    toast.success('Job deleted successfully');
  };

  const getJobApplications = (jobId: string) => {
    return applications.filter(app => app.jobId === jobId);
  };

  // Candidate info comes populated from backend; fallback to local only if missing
  const getCandidateInfo = (app: any) => {
    if (app?.candidate) return app.candidate;
    const users = JSON.parse(localStorage.getItem('mockUsers') || '[]');
    return users.find((u: any) => u.id === getAppCandidateId(app));
  };

  const handleUpdateApplicationStatus = async (appId: string, status: string) => {
    try {
      const token = localStorage.getItem('token');
      if (token) {
        const res = await fetch(apiUrl(`/api/applications/${appId}`), {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ status }),
        });
        if (res.ok) {
          const updated = normalizeRecruiterApp(await res.json());
          setApplications(prev => prev.map(a => a.id === appId ? updated : a));
          setFilteredApplications(prev => prev.map(a => a.id === appId ? updated : a));
          toast.success(`Application ${status}`);
          // Ensure all derived counts/lists refresh from backend for consistency
          setAppsVersion(v => v + 1);
          return;
        }
      }
    } catch (e) {
      // fall through to local update
    }
    // Fallback local update
    const storedApplications = JSON.parse(localStorage.getItem('mockApplications') || '[]');
    const updatedApps = storedApplications.map((app: any) => app.id === appId ? { ...app, status } : app);
    localStorage.setItem('mockApplications', JSON.stringify(updatedApps));
    setApplications(prev => prev.map(a => a.id === appId ? { ...a, status } : a));
    setFilteredApplications(prev => prev.map(a => a.id === appId ? { ...a, status } : a));
    toast.success(`Application ${status}`);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'accepted': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'rejected': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getApplicationStats = () => {
    const total = applications.length;
    const pending = applications.filter(app => app.status === 'pending').length;
    const accepted = applications.filter(app => app.status === 'accepted').length;
    const rejected = applications.filter(app => app.status === 'rejected').length;
    return { total, pending, accepted, rejected };
  };

  const stats = getApplicationStats();

  const navigationItems = [
    { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
    { id: 'jobs', label: 'My Jobs', icon: Briefcase },
    { id: 'applications', label: 'Applications', icon: Users },
  ];

  const renderContent = () => {
    switch (activeSection) {
      case 'dashboard':
        return (
          <div className="space-y-4 sm:space-y-5 lg:space-y-6">
            {/* FREE POSTING WELCOME BANNER */}
            <Card className="border-2 border-green-200 bg-gradient-to-r from-green-50 to-emerald-50">
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className="bg-green-500 text-white p-2 rounded-full animate-pulse">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-green-800">🎉 Welcome to FREE Job Posting!</h3>
                    <p className="text-sm text-green-700">Post unlimited jobs forever with ZERO cost • No verification needed</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 sm:gap-6">
              <Card>
                <CardContent className="p-4 sm:p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs sm:text-sm font-medium text-muted-foreground">Active Jobs</p>
                      <p className="text-xl sm:text-2xl font-bold">{jobs.length}</p>
                    </div>
                    <div className="p-2 sm:p-3 bg-blue-100 rounded-lg">
                      <Briefcase className="h-4 w-4 sm:h-6 sm:w-6 text-blue-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4 sm:p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs sm:text-sm font-medium text-muted-foreground">Total Applications</p>
                      <p className="text-xl sm:text-2xl font-bold">{stats.total}</p>
                    </div>
                    <div className="p-2 sm:p-3 bg-green-100 rounded-lg">
                      <Users className="h-4 w-4 sm:h-6 sm:w-6 text-green-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4 sm:p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs sm:text-sm font-medium text-muted-foreground">Pending Review</p>
                      <p className="text-xl sm:text-2xl font-bold">{stats.pending}</p>
                    </div>
                    <div className="p-2 sm:p-3 bg-yellow-100 rounded-lg">
                      <FileText className="h-4 w-4 sm:h-6 sm:w-6 text-yellow-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 sm:p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs sm:text-sm font-medium text-muted-foreground">Accepted</p>
                      <p className="text-xl sm:text-2xl font-bold">{stats.accepted}</p>
                    </div>
                    <div className="p-2 sm:p-3 bg-blue-100 rounded-lg">
                      <CheckCircle className="h-4 w-4 sm:h-6 sm:w-6 text-blue-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
                <CardDescription>Manage your recruitment activities</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col sm:flex-row gap-4">
                  <Button 
                    onClick={() => navigate('/recruiter/post-job')} 
                    className="flex-1 h-12 sm:h-14 lg:h-16 text-sm sm:text-base lg:text-lg"
                  >
                    <Plus className="mr-2 sm:mr-3 h-4 w-4 sm:h-5 sm:w-5" />
                    Post New Job
                  </Button>
                  
                  <Button 
                    onClick={() => setActiveSection('jobs')}
                    variant="outline"
                    className="flex-1 h-12 sm:h-14 lg:h-16 text-sm sm:text-base lg:text-lg"
                  >
                    <Briefcase className="mr-2 sm:mr-3 h-4 w-4 sm:h-5 sm:w-5" />
                    Manage Jobs
                  </Button>
                  
                  <Button 
                    onClick={() => setActiveSection('applications')}
                    variant="outline"
                    className="flex-1 h-12 sm:h-14 lg:h-16 text-sm sm:text-base lg:text-lg"
                  >
                    <Users className="mr-2 sm:mr-3 h-4 w-4 sm:h-5 sm:w-5" />
                    View Applications
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Recent Jobs */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Recent Jobs</CardTitle>
                  <CardDescription>Your most recent job postings</CardDescription>
                </div>
                <Button variant="outline" onClick={() => setActiveSection('jobs')}>
                  View All
                </Button>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                  {jobs.slice(0, 3).map((job) => {
                    const jobApplications = getJobApplications(job.id);
                    return (
                      <Card key={job.id} className="hover:shadow-md transition-shadow">
                        <CardContent className="p-3 sm:p-4">
                          <div className="flex justify-between items-start mb-2 sm:mb-3">
                            <h4 className="font-semibold text-sm sm:text-base lg:text-lg line-clamp-2">{job.title}</h4>
                            <Badge className={job.isActive ? 'bg-green-100 text-green-800 text-xs' : 'bg-gray-100 text-gray-800 text-xs'}>
                              {job.isActive ? 'Active' : 'Inactive'}
                            </Badge>
                          </div>
                          
                          <div className="space-y-1 sm:space-y-2 text-xs sm:text-sm text-muted-foreground mb-2 sm:mb-3">
                            <div className="flex items-center gap-1 sm:gap-2">
                              <MapPin className="h-3 w-3" />
                              {job.location}
                            </div>
                            <div className="flex items-center gap-1 sm:gap-2">
                              <IndianRupee className="h-3 w-3" />
                              ₹{job.salary.toLocaleString()}
                            </div>
                            <div className="flex items-center gap-1 sm:gap-2">
                              <Users className="h-3 w-3" />
                              {jobApplications.length} applicants
                            </div>
                          </div>

                          <div className="flex gap-1 sm:gap-2">
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="flex-1 text-xs sm:text-sm"
                              onClick={() => { setSelectedJob(job); setShowJobModal(true); }}
                            >
                              <Eye className="h-3 w-3 mr-1" />
                              View
                            </Button>
                            <Button 
                              variant="outline" 
                              size="sm"
                              className="text-red-600 hover:text-red-700 hover:bg-red-50 text-xs sm:text-sm"
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
                
                {jobs.length === 0 && (
                  <div className="text-center py-8">
                    <Briefcase className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                    <p className="text-muted-foreground">No jobs posted yet</p>
                    <Button onClick={() => navigate('/recruiter/post-job')} className="bg-green-600 hover:bg-green-700 text-white">
                      <Plus className="mr-2 h-4 w-4" />
                      Post Your First Job (FREE!)
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        );

      case 'jobs':
        return (
          <div className="space-y-4 sm:space-y-5 lg:space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg sm:text-xl lg:text-2xl font-bold">My Job Postings</h2>
                <p className="text-muted-foreground">Manage and track your job listings</p>
              </div>
              <Button onClick={() => navigate('/recruiter/post-job')} className="bg-green-600 hover:bg-green-700 text-white">
                <Plus className="mr-2 h-4 w-4" />
                Post New Job (FREE!)
              </Button>
            </div>

            {jobs.length === 0 ? (
              <Card className="p-12 text-center">
                <Briefcase className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-semibold mb-2">No jobs posted yet</h3>
                <p className="text-muted-foreground mb-6">Start by posting your first job to attract candidates</p>
                <Button onClick={() => navigate('/recruiter/post-job')} className="bg-green-600 hover:bg-green-700 text-white">
                  <Plus className="mr-2 h-4 w-4" />
                  Post a Job (FREE!)
                </Button>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
                {jobs.map((job) => {
                  const jobApplications = getJobApplications(job.id);
                  const pendingCount = jobApplications.filter(app => app.status === 'pending').length;
                  const acceptedCount = jobApplications.filter(app => app.status === 'accepted').length;
                  
                  return (
                    <Card key={job.id} className="hover:shadow-lg transition-shadow">
                      <CardContent className="p-4 sm:p-6">
                        <div className="flex justify-between items-start mb-3 sm:mb-4">
                          <div className="flex-1">
                            <h3 className="font-semibold text-base sm:text-lg mb-1 line-clamp-2">{job.title}</h3>
                            <p className="text-sm text-muted-foreground">{job.company}</p>
                          </div>
                          <Badge className={job.isActive ? 'bg-green-100 text-green-800 text-xs' : 'bg-gray-100 text-gray-800 text-xs'}>
                            {job.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </div>

                        <div className="space-y-2 text-sm text-muted-foreground mb-3 sm:mb-4">
                          <div className="flex items-center gap-2">
                            <MapPin className="h-3 w-3 sm:h-4 sm:w-4" />
                            {job.location}
                          </div>
                          <div className="flex items-center gap-2">
                            <IndianRupee className="h-3 w-3 sm:h-4 sm:w-4" />
                            ₹{job.salary.toLocaleString()}
                          </div>
                          <div className="flex items-center gap-2">
                            <Calendar className="h-3 w-3 sm:h-4 sm:w-4" />
                            Posted {new Date(job.createdAt).toLocaleDateString()}
                          </div>
                        </div>

                        {/* Application Stats */}
                        <div className="grid grid-cols-3 gap-1 sm:gap-2 mb-3 sm:mb-4 text-center">
                          <div className="p-1 sm:p-2 bg-blue-50 rounded-lg">
                            <div className="font-semibold text-blue-600 text-sm sm:text-base">{jobApplications.length}</div>
                            <div className="text-xs text-blue-600">Total</div>
                          </div>
                          <div className="p-1 sm:p-2 bg-yellow-50 rounded-lg">
                            <div className="font-semibold text-yellow-600 text-sm sm:text-base">{pendingCount}</div>
                            <div className="text-xs text-yellow-600">Pending</div>
                          </div>
                          <div className="p-1 sm:p-2 bg-emerald-50 rounded-lg">
                            <div className="font-semibold text-emerald-600 text-sm sm:text-base">{acceptedCount}</div>
                            <div className="text-xs text-emerald-600">Accepted</div>
                          </div>
                        </div>

                        <div className="flex gap-1 sm:gap-2">
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="flex-1 text-xs sm:text-sm"
                            onClick={() => { setSelectedJob(job); setShowJobModal(true); }}
                          >
                            <Eye className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                            View
                          </Button>
                          <Button variant="outline" size="sm" className="text-xs sm:text-sm" onClick={() => navigate(`/recruiter/edit-job/${job.id}`)}>
                            <Edit className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                            Edit
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handleDeleteJob(job.id)}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50 text-xs sm:text-sm"
                          >
                            <Trash2 className="h-3 w-3 sm:h-4 sm:w-4" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        );

      case 'applications':
        return (
          <div className="space-y-4 sm:space-y-5 lg:space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg sm:text-xl lg:text-2xl font-bold">Applications</h2>
                <p className="text-muted-foreground">Manage and review candidate applications</p>
              </div>
            </div>

            {/* Filters */}
            <Card>
              <CardContent className="p-4 sm:p-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                  <div className="space-y-2">
                    <Label className="text-sm">Search Candidates</Label>
                    <div className="relative">
                      <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search by name or email..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10 h-9 sm:h-10"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-sm">Status</Label>
                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                      <SelectTrigger className="h-9 sm:h-10">
                        <SelectValue placeholder="All statuses" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Statuses</SelectItem>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="accepted">Accepted</SelectItem>
                        <SelectItem value="rejected">Rejected</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-sm">Job</Label>
                    <Select value={jobFilter} onValueChange={setJobFilter}>
                      <SelectTrigger className="h-9 sm:h-10">
                        <SelectValue placeholder="All jobs" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Jobs</SelectItem>
                        {jobs.map(job => (
                          <SelectItem key={job.id} value={job.id}>
                            {job.title}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-sm">Actions</Label>
                    <Button 
                      variant="outline" 
                      className="w-full h-9 sm:h-10"
                      onClick={() => {
                        setSearchTerm('');
                        setStatusFilter('all');
                        setJobFilter('all');
                      }}
                    >
                      <Filter className="h-4 w-4 mr-2" />
                      Clear Filters
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {appsLoading ? (
              <Card className="p-12 text-center">
                <Users className="h-16 w-16 mx-auto mb-4 text-muted-foreground animate-pulse" />
                <h3 className="text-lg font-semibold mb-2">Loading applications…</h3>
                <p className="text-muted-foreground">Please wait while we fetch the latest applications for your jobs</p>
              </Card>
            ) : filteredApplications.length === 0 ? (
              <Card className="p-12 text-center">
                <Users className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-semibold mb-2">
                  {applications.length === 0 ? 'No applications yet' : 'No applications match your filters'}
                </h3>
                <p className="text-muted-foreground">
                  {applications.length === 0 
                    ? 'Applications will appear here once candidates apply to your jobs'
                    : 'Try adjusting your search criteria'
                  }
                </p>
              </Card>
            ) : (
              <div className="space-y-4">
                {filteredApplications.map((application) => {
                  const job = application.job || jobs.find(j => j.id === getAppJobId(application));
                  const candidate = getCandidateInfo(application);
                  if (!job || !candidate) return null;

                  const prof = candidate.profile || {};
                  const phone = prof.contactNumber || prof.phone || '—';
                  const location = prof.location || '—';
                  const resume = application.resumeUrl || prof.resume;

                  return (
                    <Card key={application.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-4 sm:p-6">
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
                          <div className="flex-1">
                            <div className="flex items-start gap-3 sm:gap-4">
                              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white font-semibold text-sm sm:text-lg">
                                {candidate.name?.[0]?.toUpperCase()}
                              </div>
                              <div className="flex-1">
                                <h3 className="text-base sm:text-lg font-semibold mb-1">{candidate.name}</h3>
                                <div className="flex flex-wrap items-center gap-1 sm:gap-2 text-xs sm:text-sm text-muted-foreground mb-2">
                                  <div className="flex items-center gap-1"><Mail className="h-3 w-3" />{candidate.email}</div>
                                  <span>•</span>
                                  <span>Applied for: <strong>{job.title}</strong></span>
                                  <span>•</span>
                                  <span>{new Date(application.appliedAt).toLocaleDateString()}</span>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 sm:gap-2 text-xs sm:text-sm text-muted-foreground mb-2">
                                  <div className="flex items-center gap-1 sm:gap-2"><MapPin className="h-3 w-3 sm:h-4 sm:w-4" /> {location}</div>
                                  <div className="flex items-center gap-1 sm:gap-2"><Phone className="h-3 w-3 sm:h-4 sm:w-4" /> {phone}</div>
                                </div>
                                <Badge className={getStatusColor(application.status)}>
                                  {application.status}
                                </Badge>
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-col sm:flex-row gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-xs sm:text-sm"
                              onClick={() => {
                                setSelectedApplication(application);
                                setShowApplicantModal(true);
                              }}
                            >
                              <Eye className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                              View Details
                            </Button>

                            {application.status === 'pending' && (
                              <>
                                <Button size="sm" className="text-xs sm:text-sm" onClick={() => handleUpdateApplicationStatus(application.id, 'accepted')}>
                                  Accept
                                </Button>
                                <Button variant="destructive" size="sm" className="text-xs sm:text-sm" onClick={() => handleUpdateApplicationStatus(application.id, 'rejected')}>
                                  Reject
                                </Button>
                              </>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        );

      default:
        return <div>Select a section</div>;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50/30">
      <Header />
      
      <div className="flex-1 flex pt-4 lg:pt-0">
        {/* Sidebar Navigation - Fixed/Sticky */}
        <div className={`
          fixed lg:sticky left-0 z-40 w-64 sm:w-72 lg:w-80 bg-white transform transition-transform duration-300 ease-in-out
          top-14 lg:top-16 h-[calc(100vh-3.5rem)] lg:h-[calc(100vh-4rem)] overflow-y-auto
          lg:translate-x-0 lg:border-r
          ${sidebarOpen ? 'translate-x-0 border-r' : '-translate-x-full'}
        `}>
          {/* Sidebar Header */}
          <div className="p-6 border-b">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center text-white font-semibold text-lg">
                {user?.name?.[0]?.toUpperCase()}
              </div>
              <div>
                <p className="font-semibold text-lg">{user?.name}</p>
                <p className="text-sm text-muted-foreground">Recruiter</p>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="p-4 space-y-2">
            {navigationItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveSection(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-3 text-sm rounded-lg transition-colors ${
                    activeSection === item.id
                      ? 'bg-green-50 text-green-700 border border-green-200'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Quick Post Job Button */}
          <div className="p-4 border-t mt-auto">
            <Button 
              onClick={() => {
                navigate('/recruiter/post-job');
                setSidebarOpen(false);
              }}
              className="w-full"
            >
              <Plus className="mr-2 h-4 w-4" />
              Post New Job
            </Button>
          </div>
        </div>

        {/* Overlay for mobile */}
        {sidebarOpen && (
          <div 
            className="fixed inset-0 bg-black bg-opacity-50 z-30 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Main Content - Scrollable */}
        <div className="flex-1 min-h-screen overflow-y-auto">
          <div className="p-3 sm:p-4 lg:p-6">
            {/* Page Header */}
            <div className="mb-4 sm:mb-6 lg:mb-8">
              <div className="flex items-center gap-3 lg:hidden mb-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setSidebarOpen(!sidebarOpen)}
                  className="h-9 w-9 bg-white shadow-sm"
                >
                  {sidebarOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
                </Button>
                <h1 className="text-xl font-bold">
                  {activeSection === 'dashboard' ? 'Recruiter Dashboard' :
                   activeSection === 'jobs' ? 'My Job Postings' :
                   activeSection === 'applications' ? 'Candidate Applications' :
                   'Dashboard'}
                </h1>
              </div>
              <div className="hidden lg:block">
                <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold mb-2">
                  {activeSection === 'dashboard' ? 'Recruiter Dashboard' :
                   activeSection === 'jobs' ? 'My Job Postings' :
                   activeSection === 'applications' ? 'Candidate Applications' :
                   'Dashboard'}
                </h1>
              </div>
              <p className="text-muted-foreground">
                {activeSection === 'dashboard' ? 'Overview of your recruitment activities' :
                 activeSection === 'jobs' ? 'Manage and track your job listings' :
                 activeSection === 'applications' ? 'Review and manage candidate applications' :
                 'Manage your recruitment activities'}
              </p>
            </div>

            {renderContent()}

            {/* Applicant Details Modal */}
            <Dialog open={showApplicantModal} onOpenChange={(o) => { if (!o) { setShowApplicantModal(false); setSelectedApplication(null); } }}>
              <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Applicant Details</DialogTitle>
                  <DialogDescription>
                    Full profile and application info for this candidate
                  </DialogDescription>
                </DialogHeader>

                {selectedApplication && (() => {
                  const app = selectedApplication;
                  const job = app.job || jobs.find(j => j.id === (app.jobId || app.job));
                  const candidate = app.candidate || getCandidateInfo(app);
                  const prof = candidate?.profile || {};
                  const safe = (v: any) => (v === undefined || v === null || v === '' ? '—' : v);
                  const resume = app.resumeUrl || prof.resume;

                  return (
                    <div className="space-y-6">
                      {/* Summary */}
                      <div className="flex flex-col md:flex-row gap-6">
                        <div className="flex-1">
                          <div className="flex items-start gap-4">
                            <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white font-semibold text-xl">
                              {candidate?.name?.[0]?.toUpperCase()}
                            </div>
                            <div className="flex-1">
                              <h3 className="text-xl font-semibold">{candidate?.name}</h3>
                              <div className="text-sm text-muted-foreground">
                                <div className="flex flex-wrap items-center gap-2">
                                  <Mail className="h-4 w-4" /> {safe(candidate?.email)}
                                  <span>•</span>
                                  <span>Applied for <strong>{safe(job?.title)}</strong></span>
                                  <span>•</span>
                                  <span>{new Date(app.appliedAt).toLocaleString()}</span>
                                </div>
                              </div>
                              <div className="mt-2">
                                <Badge className={getStatusColor(app.status)}>{app.status}</Badge>
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="w-full md:w-72 space-y-2 text-sm">
                          <div className="flex items-center gap-2"><MapPin className="h-4 w-4" /> {safe(prof.location)}</div>
                          <div className="flex items-center gap-2"><Phone className="h-4 w-4" /> {safe(prof.contactNumber)}</div>
                          <div className="flex items-center gap-2"><Calendar className="h-4 w-4" /> DOB: {prof.dateOfBirth ? new Date(prof.dateOfBirth).toLocaleDateString() : '—'}</div>
                          <div className="flex items-center gap-2">Gender: {safe(prof.gender)}</div>
                          <div className="flex items-center gap-2">Languages: {Array.isArray(prof.languages) && prof.languages.length ? prof.languages.join(', ') : '—'}</div>
                        </div>
                      </div>

                      {/* Executive Summary & Bio */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <h4 className="font-semibold mb-2">Executive Summary</h4>
                          <p className="text-sm text-muted-foreground whitespace-pre-wrap">{safe(prof.summary)}</p>
                        </div>
                        <div>
                          <h4 className="font-semibold mb-2">Bio</h4>
                          <p className="text-sm text-muted-foreground whitespace-pre-wrap">{safe(prof.bio)}</p>
                        </div>
                      </div>

                      {/* Education */}
                      <div>
                        <h4 className="font-semibold mb-2">Education</h4>
                        {Array.isArray(prof.education) && prof.education.length ? (
                          <div className="space-y-3">
                            {prof.education.map((ed: any, idx: number) => (
                              <div key={idx} className="p-3 rounded-md border">
                                <div className="font-medium">{safe(ed.qualification)} in {safe(ed.course)}</div>
                                <div className="text-sm text-muted-foreground">{safe(ed.institution)}</div>
                                <div className="text-xs text-muted-foreground">{safe(ed.startYear)} - {safe(ed.endYear)}</div>
                                {ed.percentage && <div className="text-xs">Score: {ed.percentage}</div>}
                              </div>
                            ))}
                          </div>
                        ) : <p className="text-sm text-muted-foreground">—</p>}
                      </div>

                      {/* Experience */}
                      <div>
                        <h4 className="font-semibold mb-2">Experience</h4>
                        {Array.isArray(prof.experience) && prof.experience.length ? (
                          <div className="space-y-3">
                            {prof.experience.map((ex: any, idx: number) => (
                              <div key={idx} className="p-3 rounded-md border">
                                <div className="font-medium">{safe(ex.role)} at {safe(ex.company)}</div>
                                <div className="text-xs text-muted-foreground">
                                  {ex.startDate ? new Date(ex.startDate).toLocaleDateString() : '—'} - {ex.endDate ? new Date(ex.endDate).toLocaleDateString() : 'Present'}
                                </div>
                                {ex.description && <div className="text-sm mt-1 whitespace-pre-wrap">{ex.description}</div>}
                                {ex.achievements && <div className="text-sm mt-1 whitespace-pre-wrap">Achievements: {ex.achievements}</div>}
                              </div>
                            ))}
                          </div>
                        ) : <p className="text-sm text-muted-foreground">—</p>}
                      </div>

                      {/* Skills */}
                      <div>
                        <h4 className="font-semibold mb-2">Skills</h4>
                        {Array.isArray(prof.skills) && prof.skills.length ? (
                          <div className="flex flex-wrap gap-2">
                            {prof.skills.map((sk: any, idx: number) => (
                              <Badge key={idx} variant="outline">{sk.name} {sk.proficiency ? `· ${sk.proficiency}` : ''}</Badge>
                            ))}
                          </div>
                        ) : <p className="text-sm text-muted-foreground">—</p>}
                      </div>

                      {/* Projects */}
                      <div>
                        <h4 className="font-semibold mb-2">Projects</h4>
                        {Array.isArray(prof.projects) && prof.projects.length ? (
                          <div className="space-y-3">
                            {prof.projects.map((pr: any, idx: number) => (
                              <div key={idx} className="p-3 rounded-md border">
                                <div className="font-medium">{safe(pr.title)}</div>
                                <div className="text-sm text-muted-foreground">{safe(pr.techStack)}</div>
                                {pr.description && <div className="text-sm mt-1 whitespace-pre-wrap">{pr.description}</div>}
                                {pr.link && (
                                  <a className="text-sm text-blue-600 hover:underline" href={pr.link} target="_blank" rel="noreferrer">View Project</a>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : <p className="text-sm text-muted-foreground">—</p>}
                      </div>

                      {/* Certificates */}
                      <div>
                        <h4 className="font-semibold mb-2">Certificates</h4>
                        {Array.isArray(prof.certificates) && prof.certificates.length ? (
                          <div className="space-y-3">
                            {prof.certificates.map((ce: any, idx: number) => (
                              <div key={idx} className="p-3 rounded-md border">
                                <div className="font-medium">{safe(ce.name)}</div>
                                <div className="text-sm text-muted-foreground">{safe(ce.issuer)}</div>
                                <div className="text-xs text-muted-foreground">{ce.issueDate ? new Date(ce.issueDate).toLocaleDateString() : '—'}</div>
                              </div>
                            ))}
                          </div>
                        ) : <p className="text-sm text-muted-foreground">—</p>}
                      </div>

                      {/* Social Links */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <h4 className="font-semibold mb-2">Social Links</h4>
                          <div className="space-y-1 text-sm">
                            <div>LinkedIn: {prof.linkedin ? <a className="text-blue-600 hover:underline" href={prof.linkedin} target="_blank" rel="noreferrer">{prof.linkedin}</a> : '—'}</div>
                            <div>GitHub: {prof.github ? <a className="text-blue-600 hover:underline" href={prof.github} target="_blank" rel="noreferrer">{prof.github}</a> : '—'}</div>
                            <div>Portfolio: {prof.portfolio ? <a className="text-blue-600 hover:underline" href={prof.portfolio} target="_blank" rel="noreferrer">{prof.portfolio}</a> : '—'}</div>
                            <div>Website: {prof.website ? <a className="text-blue-600 hover:underline" href={prof.website} target="_blank" rel="noreferrer">{prof.website}</a> : '—'}</div>
                          </div>
                        </div>
                        <div>
                          <h4 className="font-semibold mb-2">Documents</h4>
                          <div className="flex items-center gap-2">
                            <span className="text-sm">Resume:</span>
                            {resume ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  try {
                                    openBase64InNewTab(resume);
                                  } catch (e) {
                                    try {
                                      const filename = getFilenameFromBase64(resume, `${candidate?.name}-resume`);
                                      downloadBase64File(resume, filename);
                                    } catch (err) {
                                      toast.error('Unable to open or download resume');
                                    }
                                  }
                                }}
                              >
                                <Download className="h-4 w-4 mr-1" /> View Resume
                              </Button>
                            ) : (
                              <span className="text-sm text-muted-foreground">—</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <DialogFooter className="flex items-center justify-between gap-2">
                        <div className="text-sm text-muted-foreground">Job: {safe(job?.title)} • Company: {safe(job?.company)}</div>
                        <div className="flex gap-2">
                          {app.status !== 'accepted' && (
                            <Button
                              onClick={async () => {
                                await handleUpdateApplicationStatus(app.id, 'accepted');
                                setShowApplicantModal(false);
                                setSelectedApplication(null);
                              }}
                            >
                              Accept
                            </Button>
                          )}
                          {app.status !== 'rejected' && (
                            <Button
                              variant="destructive"
                              onClick={async () => {
                                await handleUpdateApplicationStatus(app.id, 'rejected');
                                setShowApplicantModal(false);
                                setSelectedApplication(null);
                              }}
                            >
                              Reject
                            </Button>
                          )}
                          <Button variant="outline" onClick={() => { setShowApplicantModal(false); setSelectedApplication(null); }}>Close</Button>
                        </div>
                      </DialogFooter>
                    </div>
                  );
                })()}
              </DialogContent>
            </Dialog>
            
            {/* Delete Job Confirmation */}
            <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete this job?</AlertDialogTitle>
                  <AlertDialogDescription>
                    {jobToDelete ? (
                      <>
                        You are about to permanently delete <strong>{jobToDelete.title}</strong> at <strong>{jobToDelete.company}</strong>. This action cannot be undone and will remove all associated data.
                      </>
                    ) : 'This action cannot be undone.'}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel onClick={() => { setDeleteDialogOpen(false); setJobToDelete(null); }}>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    className="bg-red-600 hover:bg-red-700"
                    onClick={async () => {
                      if (jobToDelete) {
                        await handleDeleteJob(jobToDelete.id);
                        setDeleteDialogOpen(false);
                        setJobToDelete(null);
                      }
                    }}
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>

            {/* Job Details Modal */}
            <Dialog open={showJobModal} onOpenChange={(o) => { if (!o) { setShowJobModal(false); setSelectedJob(null); } }}>
              <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Job Details</DialogTitle>
                  <DialogDescription>Full details of this job posting</DialogDescription>
                </DialogHeader>

                {selectedJob && (() => {
                  const j = selectedJob;
                  const safe = (v: any) => (v === undefined || v === null || v === '' ? '—' : v);
                  const cleanBullet = (s: string) => (s || '').replace(/^\s*(?:[•·●*\-–—]+|\d+[.)])\s*/u, '');
                  return (
                    <div className="space-y-6">
                      {/* Overview */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <h3 className="text-xl font-semibold">{safe(j.title)}</h3>
                          <Badge className={j.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}>
                            {j.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </div>
                        <div className="text-sm text-muted-foreground flex flex-wrap items-center gap-3">
                          <span>{safe(j.company)}</span>
                          <span>•</span>
                          <span className="flex items-center gap-1"><MapPin className="h-4 w-4" /> {safe(j.location)}</span>
                          <span>•</span>
                          <span>{safe(j.type)}</span>
                          <span>•</span>
                          <span>{safe(j.workMode)}</span>
                        </div>
                      </div>

                      {/* Meta */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                        <div className="p-3 border rounded-md">
                          <div className="text-muted-foreground">Category</div>
                          <div className="font-medium">{safe(j.category)}</div>
                        </div>
                        <div className="p-3 border rounded-md">
                          <div className="text-muted-foreground">Openings</div>
                          <div className="font-medium">{safe(j.numberOfOpenings)}</div>
                        </div>
                        <div className="p-3 border rounded-md">
                          <div className="text-muted-foreground">Salary</div>
                          <div className="font-medium">{j.salary !== undefined ? `₹${Number(j.salary).toLocaleString()}` : '—'}</div>
                        </div>
                        <div className="p-3 border rounded-md">
                          <div className="text-muted-foreground">Employment Level</div>
                          <div className="font-medium">{safe(j.employmentLevel)}</div>
                        </div>
                        <div className="p-3 border rounded-md">
                          <div className="text-muted-foreground">Posted</div>
                          <div className="font-medium">{j.createdAt ? new Date(j.createdAt).toLocaleDateString() : '—'}</div>
                        </div>
                        <div className="p-3 border rounded-md">
                          <div className="text-muted-foreground">Deadline</div>
                          <div className="font-medium">{j.deadline ? new Date(j.deadline).toLocaleDateString() : '—'}</div>
                        </div>
                      </div>

                      {/* Description */}
                      <div>
                        <h4 className="font-semibold mb-1">Job Description</h4>
                        <p className="text-sm text-muted-foreground whitespace-pre-wrap">{safe(j.description)}</p>
                      </div>

                      {/* Responsibilities */}
                      <div>
                        <h4 className="font-semibold mb-1">Responsibilities</h4>
                        {Array.isArray(j.responsibilities) ? (
                          j.responsibilities.length ? (
                            <ul className="list-disc pl-5 text-sm space-y-1">
                              {j.responsibilities.map((r: string, idx: number) => (
                                <li key={idx}>{cleanBullet(r)}</li>
                              ))}
                            </ul>
                          ) : <p className="text-sm text-muted-foreground">—</p>
                        ) : (
                          <p className="text-sm text-muted-foreground whitespace-pre-wrap">{safe(j.responsibilities)}</p>
                        )}
                      </div>

                      {/* Requirements / Skills */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <h4 className="font-semibold mb-1">Requirements</h4>
                          {Array.isArray(j.requirements) ? (
                            j.requirements.length ? (
                              <ul className="list-disc pl-5 text-sm space-y-1">
                                {j.requirements.map((r: string, idx: number) => (
                                  <li key={idx}>{cleanBullet(r)}</li>
                                ))}
                              </ul>
                            ) : <p className="text-sm text-muted-foreground">—</p>
                          ) : (
                            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{safe(j.requirements)}</p>
                          )}
                        </div>
                        <div>
                          <h4 className="font-semibold mb-1">Skills</h4>
                          <div className="flex flex-wrap gap-2">
                            {Array.isArray(j.requiredSkills) && j.requiredSkills.length ? (
                              j.requiredSkills.map((s: string, idx: number) => (
                                <Badge key={idx} variant="secondary">{s}</Badge>
                              ))
                            ) : <span className="text-sm text-muted-foreground">—</span>}
                          </div>
                          {Array.isArray(j.preferredSkills) && j.preferredSkills.length ? (
                            <div className="mt-2 flex flex-wrap gap-2">
                              {j.preferredSkills.map((s: string, idx: number) => (
                                <Badge key={idx} variant="outline">{s}</Badge>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      </div>

                      {/* Tags */}
                      {Array.isArray(j.tags) && j.tags.length ? (
                        <div>
                          <h4 className="font-semibold mb-1">Tags</h4>
                          <div className="flex flex-wrap gap-2">
                            {j.tags.map((t: string, idx: number) => (
                              <Badge key={idx} variant="outline">{t}</Badge>
                            ))}
                          </div>
                        </div>
                      ) : null}

                      <DialogFooter>
                        <Button variant="outline" onClick={() => { setShowJobModal(false); setSelectedJob(null); }}>Close</Button>
                      </DialogFooter>
                    </div>
                  );
                })()}
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>

    </div>
  );
}
