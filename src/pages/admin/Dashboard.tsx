import { useState, useEffect } from 'react';
import { apiUrl } from '@/lib/config';
import { useNavigate } from 'react-router-dom';
import { Header } from '@/components/layout/Header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import { Check, X, Users, Briefcase, FileText, AlertCircle, LogOut, UserPlus, Menu, Home, UserCheck, Settings, Building, Trash2, Eye, Power, MessageSquare } from 'lucide-react';

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  isApproved?: boolean;
}

interface Job {
  id: string;
  title: string;
  company: string;
  location: string;
  type: 'full-time' | 'part-time' | 'internship' | 'contract';
  category: string;
  workMode: 'on-site' | 'hybrid' | 'remote';
  numberOfOpenings: number;
  salary: number;
  description: string;
  requirements: string[];
  responsibilities: string[];
  requiredSkills: string[];
  preferredSkills: string[];
  experienceRequired: string;
  educationRequirement: string;
  employmentLevel: 'entry' | 'mid' | 'senior' | 'manager';
  tags: string[];
  deadline: string;
  postedBy: string; // recruiter id
  createdAt: string;
  isActive: boolean;
}

interface Application {
  id: string;
  jobId: string;
  candidateId: string;
  status: 'pending' | 'shortlisted' | 'rejected' | 'accepted';
  appliedAt: string;
  resumeUrl: string;
}

interface ContactQuery {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  submittedAt: string;
  status: 'unread' | 'read' | 'responded';
  adminResponse?: string;
  respondedAt?: string;
  respondedBy?: any;
}

interface RecruiterDetails {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar?: string;
  isApproved: boolean;
  contactNumber: string;
  designation: string;
  company: {
    name: string;
    website: string;
    industry: string;
    size: string;
    location: string;
  };
  hiringPreferences: {
    departments: string[];
    jobTypes: string[];
    hiringFrequency: string;
  };
  socialMedia: {
    linkedin: string;
    twitter: string;
    facebook: string;
    instagram: string;
  };
  createdAt: string;
}

type ActiveTab = 'dashboard' | 'approvals' | 'users' | 'jobs' | 'queries';

export default function AdminDashboard() {
  const [users, setUsers] = useState<User[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [contactQueries, setContactQueries] = useState<ContactQuery[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRecruiter, setSelectedRecruiter] = useState<RecruiterDetails | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const navigate = useNavigate();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [jobToDelete, setJobToDelete] = useState<Job | null>(null);
  const [deleteUserDialogOpen, setDeleteUserDialogOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [toggleDialogOpen, setToggleDialogOpen] = useState(false);
  const [jobToToggle, setJobToToggle] = useState<Job | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const adminToken = localStorage.getItem('adminToken');

  useEffect(() => {
    if (!adminToken) {
      navigate('/admin/login');
      return;
    }
    fetchData();
  }, [adminToken, navigate]);

  const fetchData = async () => {
    try {
      // Try to fetch jobs from backend API first
      const token = localStorage.getItem('adminToken') || localStorage.getItem('token');
      if (token) {
        try {
          const jobsResponse = await fetch(apiUrl('/api/jobs'), {
            headers: { 'Authorization': `Bearer ${token}` }
          });

          if (jobsResponse.ok) {
            const jobsData = await jobsResponse.json();
            // Convert backend format to frontend format
            const convertedJobs = jobsData.jobs.map((job: any) => ({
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
              postedBy: job.postedBy?.id || job.postedBy,
              createdAt: job.createdAt,
              isActive: job.isActive
            }));

            // Sort jobs by createdAt in descending order (most recent first)
            const sortedJobs = convertedJobs.sort((a: Job, b: Job) => 
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
            );

            setJobs(sortedJobs);
          } else {
            throw new Error('API fetch failed');
          }
        } catch (apiError) {
          console.warn('API fetch failed, falling back to localStorage:', apiError);
          // Fallback to localStorage
          const storedJobs = localStorage.getItem('mockJobs');
          if (storedJobs) {
            let jobsData = JSON.parse(storedJobs);
            
            // Migrate old job format (salaryMin/salaryMax) to new format (salary)
            jobsData = jobsData.map((job: any) => {
              if (job.salaryMin && job.salaryMax && !job.salary) {
                // Calculate average salary from min/max
                job.salary = Math.round((job.salaryMin + job.salaryMax) / 2);
                delete job.salaryMin;
                delete job.salaryMax;
              }
              return job;
            });
            
            // Save migrated data back to localStorage
            localStorage.setItem('mockJobs', JSON.stringify(jobsData));
            
            // Sort jobs by createdAt in descending order (most recent first)
            const sortedJobs = jobsData.sort((a: Job, b: Job) => 
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
            );
            
            setJobs(sortedJobs);
          } else {
            setJobs([]);
          }
        }
      } else {
        // Fallback to localStorage if no token
        const storedJobs = localStorage.getItem('mockJobs');
        if (storedJobs) {
          let jobsData = JSON.parse(storedJobs);
          
          // Migrate old job format (salaryMin/salaryMax) to new format (salary)
          jobsData = jobsData.map((job: any) => {
            if (job.salaryMin && job.salaryMax && !job.salary) {
              // Calculate average salary from min/max
              job.salary = Math.round((job.salaryMin + job.salaryMax) / 2);
              delete job.salaryMin;
              delete job.salaryMax;
            }
            return job;
          });
          
          // Save migrated data back to localStorage
          localStorage.setItem('mockJobs', JSON.stringify(jobsData));
          
          // Sort jobs by createdAt in descending order (most recent first)
          const sortedJobs = jobsData.sort((a: Job, b: Job) => 
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
          
          setJobs(sortedJobs);
        } else {
          setJobs([]);
        }
      }

      // Try to fetch users and applications from API, fallback to localStorage if needed
      const [usersRes, appsRes] = await Promise.all([
        fetch(apiUrl('/api/admin/users'), {
          headers: { Authorization: `Bearer ${adminToken}` }
        }).catch(() => null), // Ignore API errors
        fetch(apiUrl('/api/admin/applications'), {
          headers: { Authorization: `Bearer ${adminToken}` }
        }).catch(() => null) // Ignore API errors
      ]);

      if (usersRes && usersRes.ok) {
        const usersData = await usersRes.json();
        setUsers(usersData);
      } else {
        // Fallback to localStorage users
        const storedUsers = localStorage.getItem('mockUsers');
        if (storedUsers) {
          const usersData = JSON.parse(storedUsers);
          setUsers(usersData);
        }
      }

      if (appsRes && appsRes.ok) {
        const appsData = await appsRes.json();
        setApplications(appsData);
      } else {
        // Fallback to localStorage applications
        const storedApplications = localStorage.getItem('mockApplications');
        if (storedApplications) {
          const appsData = JSON.parse(storedApplications);
          setApplications(appsData);
        } else {
          setApplications([]);
        }
      }

      // Load contact queries from API
      try {
        const queriesResponse = await fetch(apiUrl('/api/queries'), {
          headers: { Authorization: `Bearer ${adminToken}` }
        });

        if (queriesResponse.ok) {
          const queriesData = await queriesResponse.json();
          setContactQueries(queriesData.data.queries || []);
        } else {
          setContactQueries([]);
        }
      } catch (error) {
        console.warn('Failed to fetch contact queries:', error);
        setContactQueries([]);
      }
    } catch (error) {
      toast.error('Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateQueryStatus = async (queryId: string, status: 'unread' | 'read' | 'responded') => {
    try {
      const response = await fetch(apiUrl(`/api/queries/${queryId}/status`), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ status }),
      });

      const data = await response.json();

      if (data.success) {
        // Update local state
        const updatedQueries = contactQueries.map(query =>
          query.id === queryId ? { ...query, status } : query
        );
        setContactQueries(updatedQueries);
        toast.success(`Query marked as ${status}`);
      } else {
        throw new Error(data.message || 'Failed to update query status');
      }
    } catch (error) {
      console.error('Error updating query status:', error);
      toast.error('Failed to update query status');
    }
  };

  const handleViewApplication = async (userId: string) => {
    try {
      const response = await fetch(apiUrl(`/api/admin/users/${userId}`), {
        headers: { Authorization: `Bearer ${adminToken}` }
      });

      if (response.ok) {
        const recruiterData = await response.json();
        setSelectedRecruiter(recruiterData);
        setDialogOpen(true);
      } else {
        toast.error('Failed to fetch recruiter details');
      }
    } catch (error) {
      toast.error('Error fetching recruiter details');
    }
  };

  const handleApproveRecruiter = async (userId: string) => {
    try {
      const response = await fetch(apiUrl(`/api/admin/users/${userId}/approve`), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`
        },
        body: JSON.stringify({ isApproved: true })
      });

      if (response.ok) {
        toast.success('Recruiter approved');
        fetchData(); // Refresh data
      } else {
        toast.error('Failed to approve recruiter');
      }
    } catch (error) {
      toast.error('Error approving recruiter');
    }
  };

  const handleRejectRecruiter = async (userId: string) => {
    try {
      const response = await fetch(apiUrl(`/api/admin/users/${userId}/approve`), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`
        },
        body: JSON.stringify({ isApproved: false })
      });

      if (response.ok) {
        toast.success('Recruiter rejected');
        fetchData(); // Refresh data
      } else {
        toast.error('Failed to reject recruiter');
      }
    } catch (error) {
      toast.error('Error rejecting recruiter');
    }
  };

  const handleDeleteUser = async (userId: string) => {
    try {
      const response = await fetch(apiUrl(`/api/admin/users/${userId}`), {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` }
      });

      if (response.ok) {
        const roleLabel = userToDelete?.role === 'recruiter' ? 'Recruiter' : 'Candidate';
        const userName = userToDelete?.name || 'User';
        toast.success(`${roleLabel} "${userName}" deleted successfully`);
        setDeleteUserDialogOpen(false);
        setUserToDelete(null);
        fetchData(); // Refresh data
      } else {
        const data = await response.json().catch(() => ({}));
        toast.error(data.message || 'Failed to delete user. Please try again.');
      }
    } catch (error) {
      toast.error('Network error — could not delete user.');
    }
  };

  const handleDeleteJob = async (jobId: string) => {
    try {
      const token = localStorage.getItem('adminToken') || localStorage.getItem('token');
      if (token) {
        // Try to delete from backend API
        const response = await fetch(apiUrl(`/api/jobs/${jobId}`), {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.ok) {
          // Remove from local state and refresh data
          setJobs(jobs.filter(j => j.id !== jobId));
          toast.success('Job deleted successfully');
          fetchData(); // Refresh data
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

  const handleToggleJobStatus = async (jobId: string) => {
    try {
      // Update current state first to avoid duplicating from localStorage
      setJobs((prev) => prev.map(j => j.id === jobId ? { ...j, isActive: !j.isActive } : j));

      // Best-effort sync to localStorage mock if present
      const storedJobs = localStorage.getItem('mockJobs');
      if (storedJobs) {
        const jobsData = JSON.parse(storedJobs);
        const updatedMock = jobsData.map((job: Job) => job.id === jobId ? { ...job, isActive: !job.isActive } : job);
        localStorage.setItem('mockJobs', JSON.stringify(updatedMock));
      }
      toast.success('Job status updated');
    } catch (error) {
      toast.error('Failed to update job status');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('admin');
    localStorage.removeItem('adminToken');
    navigate('/admin/login');
  };

  const pendingRecruiters = users.filter(u => u.role === 'recruiter' && !u.isApproved);
  const totalRecruiters = users.filter(u => u.role === 'recruiter').length;
  const totalCandidates = users.filter(u => u.role === 'candidate').length;

  const stats = {
    totalUsers: users.length,
    totalRecruiters: totalRecruiters,
    pendingApprovals: pendingRecruiters.length,
    totalJobs: jobs.length,
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading admin dashboard...</p>
        </div>
      </div>
    );
  }

  const navigationItems = [
    { id: 'dashboard' as ActiveTab, label: 'Dashboard', icon: Home },
    { id: 'approvals' as ActiveTab, label: 'Pending Approvals', icon: UserCheck, badge: pendingRecruiters.length },
    { id: 'users' as ActiveTab, label: 'User Management', icon: Users },
    { id: 'jobs' as ActiveTab, label: 'Job Management', icon: Briefcase },
    { id: 'queries' as ActiveTab, label: 'Queries', icon: MessageSquare },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header hideAuthButtons={true} />

      <div className="flex flex-1">
        {/* Mobile Menu Overlay */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Sidebar Navigation */}
        <div className={`
          fixed lg:static inset-y-0 left-0 z-50
          w-64 sm:w-72 lg:w-64 bg-card border-r border-border transform transition-transform duration-200 ease-in-out
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}>
          <div className="flex flex-col h-full">
            {/* Sidebar Header */}
            <div className="p-4 sm:p-6 border-b border-border">
              <h1 className="text-lg sm:text-xl font-bold text-card-foreground">Admin Panel</h1>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1">Management Dashboard</p>
            </div>

            {/* Navigation Items */}
            <nav className="flex-1 p-3 sm:p-4 space-y-1 sm:space-y-2">
              {navigationItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setSidebarOpen(false); // Close sidebar on mobile after selection
                    }}
                    className={`
                      w-full flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-2 sm:py-3 rounded-lg text-left transition-all duration-200
                      ${activeTab === item.id 
                        ? 'bg-primary text-primary-foreground shadow-sm' 
                        : 'text-card-foreground hover:bg-accent hover:text-accent-foreground'
                      }
                    `}
                  >
                    <Icon className="h-4 w-4 sm:h-5 sm:w-5 flex-shrink-0" />
                    <span className="font-medium text-sm sm:text-base flex-1">{item.label}</span>
                    {item.badge && item.badge > 0 && (
                      <Badge 
                        variant={activeTab === item.id ? "secondary" : "default"}
                        className="ml-1 sm:ml-2 text-xs"
                      >
                        {item.badge}
                      </Badge>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Sidebar Footer */}
            <div className="p-3 sm:p-4 border-t border-border">
              <Button 
                onClick={handleLogout}
                variant="outline" 
                className="w-full justify-start gap-2 sm:gap-3 text-sm sm:text-base"
              >
                <LogOut className="h-4 w-4 sm:h-5 sm:w-5" />
                Logout
              </Button>
            </div>
          </div>
        </div>

        {/* Overlay for mobile */}
        {sidebarOpen && (
          <div 
            className="fixed inset-0 bg-background/80 backdrop-blur-sm z-40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Bar */}
          <div className="bg-card border-b border-border p-4 lg:p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setSidebarOpen(!sidebarOpen)}
                  className="lg:hidden"
                >
                  <Menu className="h-5 w-5" />
                </Button>
                <div>
                  <h1 className="text-lg sm:text-xl lg:text-2xl font-bold text-card-foreground capitalize">
                    {activeTab === 'dashboard' ? 'Admin Dashboard' : 
                     activeTab === 'approvals' ? 'Pending Approvals' :
                     activeTab === 'users' ? 'User Management' :
                     activeTab === 'jobs' ? 'Job Management' : 'Contact Queries'}
                  </h1>
                  <p className="text-muted-foreground mt-1">
                    {activeTab === 'dashboard' ? 'Overview of platform statistics' :
                     activeTab === 'approvals' ? 'Manage recruiter applications' :
                     activeTab === 'users' ? 'Manage all platform users' :
                     activeTab === 'jobs' ? 'Manage job postings' : 'View and manage contact form submissions'}
                  </p>
                </div>
              </div>
              
              <div className="flex items-center gap-2 sm:gap-3">
                <Button onClick={() => navigate('/admin/register')} variant="outline" size="sm" className="text-xs sm:text-sm">
                  <UserPlus className="mr-1 sm:mr-2 h-3 w-3 sm:h-4 sm:w-4" />
                  <span className="hidden xs:inline sm:inline">Add Admin</span>
                  <span className="xs:hidden sm:hidden">Admin</span>
                </Button>
              </div>
            </div>
          </div>

          {/* Content Area */}
          <div className="flex-1 p-3 sm:p-4 lg:p-6 overflow-auto">
            {activeTab === 'dashboard' && (
              <div className="space-y-4 sm:space-y-6">
                {/* Stats Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
                  <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
                    <CardContent className="p-3 sm:p-4 lg:p-6">
                      <div className="flex items-center gap-3 sm:gap-4">
                        <div className="p-2 sm:p-3 bg-blue-500 rounded-xl">
                          <Users className="h-4 w-4 sm:h-6 sm:w-6 text-white" />
                        </div>
                        <div>
                          <p className="text-lg sm:text-xl lg:text-2xl font-bold text-blue-900">{stats.totalUsers}</p>
                          <p className="text-xs sm:text-sm text-blue-700">Users</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-gradient-to-br from-amber-50 to-amber-100 border-amber-200">
                    <CardContent className="p-3 sm:p-4 lg:p-6">
                      <div className="flex items-center gap-3 sm:gap-4">
                        <div className="p-2 sm:p-3 bg-amber-500 rounded-xl">
                          <Building className="h-4 w-4 sm:h-6 sm:w-6 text-white" />
                        </div>
                        <div>
                          <p className="text-lg sm:text-xl lg:text-2xl font-bold text-amber-900">{stats.totalRecruiters}</p>
                          <p className="text-xs sm:text-sm text-amber-700">Recruiters</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200">
                    <CardContent className="p-3 sm:p-4 lg:p-6">
                      <div className="flex items-center gap-3 sm:gap-4">
                        <div className="p-2 sm:p-3 bg-orange-500 rounded-xl">
                          <AlertCircle className="h-4 w-4 sm:h-6 sm:w-6 text-white" />
                        </div>
                        <div>
                          <p className="text-lg sm:text-xl lg:text-2xl font-bold text-orange-900">{stats.pendingApprovals}</p>
                          <p className="text-xs sm:text-sm text-orange-700">Approvals</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
                    <CardContent className="p-3 sm:p-4 lg:p-6">
                      <div className="flex items-center gap-3 sm:gap-4">
                        <div className="p-2 sm:p-3 bg-green-500 rounded-xl">
                          <Briefcase className="h-4 w-4 sm:h-6 sm:w-6 text-white" />
                        </div>
                        <div>
                          <p className="text-lg sm:text-xl lg:text-2xl font-bold text-green-900">{stats.totalJobs}</p>
                          <p className="text-xs sm:text-sm text-green-700">Jobs</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Quick Stats */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 lg:gap-6">
                  <Card>
                    <CardHeader className="pb-3 sm:pb-4">
                      <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                        <Users className="h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground" />
                        User Distribution
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 sm:space-y-4">
                      <div className="flex justify-between items-center">
                        <span className="text-xs sm:text-sm">Candidates</span>
                        <Badge variant="secondary">{totalCandidates}</Badge>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-xs sm:text-sm">Recruiters</span>
                        <Badge variant="secondary">{totalRecruiters}</Badge>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-xs sm:text-sm">Admins</span>
                        <Badge variant="secondary">{users.filter(u => u.role === 'admin').length}</Badge>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-3 sm:pb-4">
                      <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                        <Briefcase className="h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground" />
                        Job Status
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 sm:space-y-4">
                      <div className="flex justify-between items-center">
                        <span className="text-xs sm:text-sm">Active Jobs</span>
                        <Badge variant="default">{jobs.filter(j => j.isActive).length}</Badge>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-xs sm:text-sm">Inactive Jobs</span>
                        <Badge variant="secondary">{jobs.filter(j => !j.isActive).length}</Badge>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-xs sm:text-sm">Total Applications</span>
                        <Badge variant="outline">{applications.length}</Badge>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-3 sm:pb-4">
                      <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                        <UserCheck className="h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground" />
                        Approval Status
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 sm:space-y-4">
                      <div className="flex justify-between items-center">
                        <span className="text-xs sm:text-sm">Pending Approvals</span>
                        <Badge variant="secondary">{pendingRecruiters.length}</Badge>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-xs sm:text-sm">Approved Recruiters</span>
                        <Badge variant="default">{users.filter(u => u.role === 'recruiter' && u.isApproved).length}</Badge>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            )}

            {activeTab === 'approvals' && (
              <div className="space-y-6">
                {pendingRecruiters.length === 0 ? (
                  <Card className="p-12 text-center">
                    <Check className="h-16 w-16 mx-auto mb-4 text-success" />
                    <h3 className="text-xl font-semibold mb-2">All caught up!</h3>
                    <p className="text-muted-foreground">No pending recruiter approvals</p>
                  </Card>
                ) : (
                  <Card>
                    <CardHeader>
                      <CardTitle>Pending Recruiter Approvals</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Email</TableHead>
                            <TableHead>Company</TableHead>
                            <TableHead>Applied Date</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {pendingRecruiters.map((recruiter) => (
                            <TableRow key={recruiter.id}>
                              <TableCell className="font-medium">{recruiter.name}</TableCell>
                              <TableCell>{recruiter.email}</TableCell>
                              <TableCell>--</TableCell>
                              <TableCell>--</TableCell>
                              <TableCell>
                                <Badge variant="secondary">Pending</Badge>
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="flex justify-end gap-2">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleViewApplication(recruiter.id)}
                                  >
                                    <Eye className="h-4 w-4 mr-1" />
                                    View
                                  </Button>
                                  <Button
                                    size="sm"
                                    onClick={() => handleApproveRecruiter(recruiter.id)}
                                  >
                                    <Check className="h-4 w-4 mr-1" />
                                    Approve
                                  </Button>
                                  <Button
                                    variant="destructive"
                                    size="sm"
                                    onClick={() => handleRejectRecruiter(recruiter.id)}
                                  >
                                    <X className="h-4 w-4 mr-1" />
                                    Reject
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}

            {activeTab === 'users' && (
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>User Management</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Tabs defaultValue="recruiters" className="space-y-4">
                      <TabsList className="grid w-full max-w-sm grid-cols-2">
                        <TabsTrigger value="recruiters">Recruiters ({users.filter(u => u.role === 'recruiter').length})</TabsTrigger>
                        <TabsTrigger value="candidates">Candidates ({users.filter(u => u.role === 'candidate').length})</TabsTrigger>
                      </TabsList>

                      <TabsContent value="recruiters">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Name</TableHead>
                              <TableHead>Email</TableHead>
                              <TableHead>Status</TableHead>
                              <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {users.filter(u => u.role === 'recruiter').length === 0 ? (
                              <TableRow>
                                <TableCell colSpan={4} className="text-center text-muted-foreground">
                                  No recruiters found
                                </TableCell>
                              </TableRow>
                            ) : (
                              users.filter(u => u.role === 'recruiter').map((user) => (
                                <TableRow key={user.id}>
                                  <TableCell className="font-medium">{user.name}</TableCell>
                                  <TableCell>{user.email}</TableCell>
                                  <TableCell>
                                    <Badge className={user.isApproved ? 'bg-success' : 'bg-warning'}>
                                      {user.isApproved ? 'Approved' : 'Pending'}
                                    </Badge>
                                  </TableCell>
                                  <TableCell className="text-right">
                                    <div className="flex flex-col sm:flex-row justify-end gap-1 sm:gap-2">
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => handleViewApplication(user.id)}
                                        className="text-xs sm:text-sm"
                                      >
                                        <Eye className="h-3 w-3 sm:h-4 sm:w-4 sm:mr-1" />
                                        <span className="hidden sm:inline">View</span>
                                      </Button>
                                      <Button
                                        variant="destructive"
                                        size="sm"
                                        onClick={() => { setUserToDelete(user); setDeleteUserDialogOpen(true); }}
                                        className="text-xs sm:text-sm"
                                      >
                                        <Trash2 className="h-3 w-3 sm:h-4 sm:w-4 sm:mr-1" />
                                        <span className="hidden sm:inline">Delete</span>
                                      </Button>
                                    </div>
                                  </TableCell>
                                </TableRow>
                              ))
                            )}
                          </TableBody>
                        </Table>
                      </TabsContent>

                      <TabsContent value="candidates">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Name</TableHead>
                              <TableHead>Email</TableHead>
                              <TableHead>Status</TableHead>
                              <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {users.filter(u => u.role === 'candidate').length === 0 ? (
                              <TableRow>
                                <TableCell colSpan={4} className="text-center text-muted-foreground">
                                  No candidates found
                                </TableCell>
                              </TableRow>
                            ) : (
                              users.filter(u => u.role === 'candidate').map((user) => (
                                <TableRow key={user.id}>
                                  <TableCell className="font-medium">{user.name}</TableCell>
                                  <TableCell>{user.email}</TableCell>
                                  <TableCell>
                                    <Badge variant="outline">Active</Badge>
                                  </TableCell>
                                  <TableCell className="text-right">
                                    {user.role !== 'admin' && (
                                      <Button
                                        variant="destructive"
                                        size="sm"
                                        onClick={() => { setUserToDelete(user); setDeleteUserDialogOpen(true); }}
                                      >
                                        <Trash2 className="h-4 w-4 mr-1" />
                                        Delete
                                      </Button>
                                    )}
                                  </TableCell>
                                </TableRow>
                              ))
                            )}
                          </TableBody>
                        </Table>
                      </TabsContent>
                    </Tabs>
                  </CardContent>
                </Card>
              </div>
            )}

            {activeTab === 'jobs' && (
              <div className="space-y-6">
                {jobs.length === 0 ? (
                  <Card className="p-12 text-center">
                    <Briefcase className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
                    <h3 className="text-xl font-semibold mb-2">No jobs found</h3>
                    <p className="text-muted-foreground">No jobs have been posted yet</p>
                  </Card>
                ) : (
                  <Card>
                    <CardHeader>
                      <CardTitle>Job Management</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Job Title</TableHead>
                            <TableHead>Company</TableHead>
                            <TableHead>Location</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead>Salary</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {jobs.map((job) => (
                            <TableRow key={job.id}>
                              <TableCell className="font-medium">{job.title}</TableCell>
                              <TableCell>{job.company}</TableCell>
                              <TableCell>{job.location}</TableCell>
                              <TableCell>
                                <Badge variant="outline" className="capitalize">
                                  {job.type}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                {job.salary ? `₹${job.salary.toLocaleString()}` : 'Not specified'}
                              </TableCell>
                              <TableCell>
                                <Badge className={job.isActive ? 'bg-success' : 'bg-muted'}>
                                  {job.isActive ? 'Active' : 'Inactive'}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="flex flex-col sm:flex-row justify-end gap-1 sm:gap-2">
                                  <Button
                                    variant={job.isActive ? "outline" : "default"}
                                    size="sm"
                                    onClick={() => { setJobToToggle(job); setToggleDialogOpen(true); }}
                                    className="text-xs sm:text-sm"
                                  >
                                    <Power className="h-3 w-3 sm:h-4 sm:w-4 sm:mr-1" />
                                    <span className="hidden sm:inline">{job.isActive ? 'Deactivate' : 'Activate'}</span>
                                  </Button>
                                  <Button
                                    variant="destructive"
                                    size="sm"
                                    onClick={() => { setJobToDelete(job); setDeleteDialogOpen(true); }}
                                    className="text-xs sm:text-sm"
                                  >
                                    <Trash2 className="h-3 w-3 sm:h-4 sm:w-4 sm:mr-1" />
                                    <span className="hidden sm:inline">Delete</span>
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}

            {activeTab === 'queries' && (
              <div className="space-y-6">
                {contactQueries.length === 0 ? (
                  <Card className="p-12 text-center">
                    <MessageSquare className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
                    <h3 className="text-xl font-semibold mb-2">No queries found</h3>
                    <p className="text-muted-foreground">No contact form submissions have been received yet</p>
                  </Card>
                ) : (
                  <Card>
                    <CardHeader>
                      <CardTitle>Contact Queries</CardTitle>
                      <p className="text-sm text-muted-foreground">
                        Manage contact form submissions from users
                      </p>
                    </CardHeader>
                    <CardContent>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Email</TableHead>
                            <TableHead>Subject</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Submitted</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {contactQueries.map((query) => (
                            <TableRow key={query.id}>
                              <TableCell className="font-medium">{query.name}</TableCell>
                              <TableCell>{query.email}</TableCell>
                              <TableCell className="max-w-xs truncate">{query.subject}</TableCell>
                              <TableCell>
                                <Badge
                                  className={
                                    query.status === 'unread' ? 'bg-red-100 text-red-800' :
                                    query.status === 'read' ? 'bg-blue-100 text-blue-800' :
                                    'bg-green-100 text-green-800'
                                  }
                                >
                                  {query.status}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                {new Date(query.submittedAt).toLocaleDateString()}
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="flex flex-col sm:flex-row justify-end gap-1 sm:gap-2">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleUpdateQueryStatus(query.id, 'read')}
                                    disabled={query.status !== 'unread'}
                                    className="text-xs sm:text-sm"
                                  >
                                    <Eye className="h-3 w-3 sm:h-4 sm:w-4 sm:mr-1" />
                                    <span className="hidden sm:inline">Mark Read</span>
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                      // Show full message in dialog
                                      const messageDialog = document.createElement('div');
                                      messageDialog.innerHTML = `
                                        <div class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                                          <div class="bg-white p-4 sm:p-6 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                                            <h3 class="text-base sm:text-lg font-semibold mb-4">${query.subject}</h3>
                                            <div class="space-y-3 mb-4">
                                              <p class="text-sm"><strong>From:</strong> ${query.name} (${query.email})</p>
                                              <p class="text-sm"><strong>Submitted:</strong> ${new Date(query.submittedAt).toLocaleString()}</p>
                                              <p class="text-sm"><strong>Status:</strong> <span class="capitalize ${query.status === 'unread' ? 'text-red-600' : query.status === 'read' ? 'text-blue-600' : 'text-green-600'}">${query.status}</span></p>
                                            </div>
                                            <div class="bg-gray-50 p-3 sm:p-4 rounded border mb-4">
                                              <h4 class="font-medium mb-2 text-sm sm:text-base">Message:</h4>
                                              <p class="whitespace-pre-wrap text-sm">${query.message}</p>
                                            </div>
                                            ${query.adminResponse ? `
                                              <div class="bg-blue-50 p-4 rounded border">
                                                <h4 class="font-medium mb-2">Admin Response:</h4>
                                                <p class="whitespace-pre-wrap">${query.adminResponse}</p>
                                              </div>
                                            ` : ''}
                                            <div class="flex justify-end gap-2 mt-4">
                                              ${query.status === 'read' ? `<button onclick="window.updateQueryStatus('${query.id}', 'responded')" class="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 mr-2">Mark Responded</button>` : ''}
                                              <button onclick="this.parentElement.parentElement.parentElement.remove()" class="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600">Close</button>
                                            </div>
                                          </div>
                                        </div>
                                      `;
                                      document.body.appendChild(messageDialog);

                                      // Add global function for status update
                                      (window as any).updateQueryStatus = (id: string, status: string) => {
                                        handleUpdateQueryStatus(id, status as 'responded');
                                        messageDialog.remove();
                                      };
                                    }}
                                  >
                                    <FileText className="h-4 w-4 mr-1" />
                                    View Message
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recruiter Application Details Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-4xl w-[95vw] sm:w-full max-h-[90vh] overflow-y-auto p-4 sm:p-6">
          <DialogHeader>
            <DialogTitle className="text-lg sm:text-xl">Recruiter Application Details</DialogTitle>
          </DialogHeader>
          {selectedRecruiter && (
            <div className="space-y-6">
              {/* Personal Details */}
              <div>
                <h3 className="text-base sm:text-lg font-semibold mb-3">Personal Details</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div>
                    <Label className="text-sm font-medium">Full Name</Label>
                    <p className="text-sm text-muted-foreground">{selectedRecruiter.name}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Email</Label>
                    <p className="text-sm text-muted-foreground">{selectedRecruiter.email}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Phone Number</Label>
                    <p className="text-sm text-muted-foreground">{selectedRecruiter.contactNumber}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Job Title</Label>
                    <p className="text-sm text-muted-foreground">{selectedRecruiter.designation}</p>
                  </div>
                </div>
              </div>

              {/* Company Details */}
              <div>
                <h3 className="text-base sm:text-lg font-semibold mb-3">Company Details</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div>
                    <Label className="text-sm font-medium">Company Name</Label>
                    <p className="text-sm text-muted-foreground">{selectedRecruiter.company.name}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Website</Label>
                    <p className="text-sm text-muted-foreground">{selectedRecruiter.company.website}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Industry</Label>
                    <p className="text-sm text-muted-foreground">{selectedRecruiter.company.industry}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Company Size</Label>
                    <p className="text-sm text-muted-foreground">{selectedRecruiter.company.size}</p>
                  </div>
                  <div className="md:col-span-2">
                    <Label className="text-sm font-medium">Location</Label>
                    <p className="text-sm text-muted-foreground">{selectedRecruiter.company.location}</p>
                  </div>
                </div>
              </div>

              {/* Hiring Preferences */}
              <div>
                <h3 className="text-base sm:text-lg font-semibold mb-3">Hiring Preferences</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div>
                    <Label className="text-sm font-medium">Departments</Label>
                    <p className="text-sm text-muted-foreground">{selectedRecruiter.hiringPreferences.departments.join(', ')}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Job Types</Label>
                    <p className="text-sm text-muted-foreground">{selectedRecruiter.hiringPreferences.jobTypes.join(', ')}</p>
                  </div>
                  <div className="md:col-span-2">
                    <Label className="text-sm font-medium">Hiring Frequency</Label>
                    <p className="text-sm text-muted-foreground">{selectedRecruiter.hiringPreferences.hiringFrequency}</p>
                  </div>
                </div>
              </div>

              {/* Social Media */}
              <div>
                <h3 className="text-base sm:text-lg font-semibold mb-3">Social Media</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div>
                    <Label className="text-sm font-medium">LinkedIn</Label>
                    <p className="text-sm text-muted-foreground">{selectedRecruiter.socialMedia.linkedin || 'Not provided'}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Twitter</Label>
                    <p className="text-sm text-muted-foreground">{selectedRecruiter.socialMedia.twitter || 'Not provided'}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Facebook</Label>
                    <p className="text-sm text-muted-foreground">{selectedRecruiter.socialMedia.facebook || 'Not provided'}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Instagram</Label>
                    <p className="text-sm text-muted-foreground">{selectedRecruiter.socialMedia.instagram || 'Not provided'}</p>
                  </div>
                </div>
              </div>

              {/* Application Status */}
              <div>
                <h3 className="text-base sm:text-lg font-semibold mb-3">Application Status</h3>
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <Badge className={selectedRecruiter.isApproved ? 'bg-success' : 'bg-warning'}>
                    {selectedRecruiter.isApproved ? 'Approved' : 'Pending Approval'}
                  </Badge>
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    Applied on {new Date(selectedRecruiter.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              {!selectedRecruiter.isApproved && (
                <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 pt-4 border-t">
                  <Button 
                    onClick={() => {
                      handleApproveRecruiter(selectedRecruiter.id);
                      setDialogOpen(false);
                    }}
                    className="flex-1"
                  >
                    <Check className="mr-2 h-4 w-4" />
                    Approve
                  </Button>
                  <Button 
                    variant="destructive" 
                    onClick={() => {
                      handleRejectRecruiter(selectedRecruiter.id);
                      setDialogOpen(false);
                    }}
                    className="flex-1"
                  >
                    <X className="mr-2 h-4 w-4" />
                    Reject
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
      
      {/* Delete Job Confirmation */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this job?</AlertDialogTitle>
            <AlertDialogDescription>
              {jobToDelete ? (
                <>You are about to permanently delete <strong>{jobToDelete.title}</strong> at <strong>{jobToDelete.company}</strong>. This action cannot be undone.</>
              ) : 'This action cannot be undone.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => { setDeleteDialogOpen(false); setJobToDelete(null); }}>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600 hover:bg-red-700" onClick={async () => {
              if (jobToDelete) {
                await handleDeleteJob(jobToDelete.id);
                setDeleteDialogOpen(false);
                setJobToDelete(null);
              }
            }}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Toggle Job Status Confirmation */}
      <AlertDialog open={toggleDialogOpen} onOpenChange={setToggleDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {jobToToggle?.isActive ? 'Deactivate this job?' : 'Activate this job?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {jobToToggle ? (
                <>You are about to {jobToToggle.isActive ? 'deactivate' : 'activate'} <strong>{jobToToggle.title}</strong> at <strong>{jobToToggle.company}</strong>. You can change this later.</>
              ) : 'Confirm your action.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => { setToggleDialogOpen(false); setJobToToggle(null); }}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={async () => {
              if (jobToToggle) {
                await handleToggleJobStatus(jobToToggle.id);
                setToggleDialogOpen(false);
                setJobToToggle(null);
              }
            }}>
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete User Confirmation */}
      <AlertDialog open={deleteUserDialogOpen} onOpenChange={setDeleteUserDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this user?</AlertDialogTitle>
            <AlertDialogDescription>
              {userToDelete ? (
                <>You are about to permanently delete <strong>{userToDelete.name}</strong> ({userToDelete.email}). This action cannot be undone.</>
              ) : 'This action cannot be undone.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => { setDeleteUserDialogOpen(false); setUserToDelete(null); }}>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600 hover:bg-red-700" onClick={async () => {
              if (userToDelete) {
                await handleDeleteUser(userToDelete.id);
                setDeleteUserDialogOpen(false);
                setUserToDelete(null);
              }
            }}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
