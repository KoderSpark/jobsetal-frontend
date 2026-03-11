import { useParams, useNavigate, Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { apiUrl } from '@/lib/config';
import { Job, Application } from '@/data/mockData';
import { useAuth } from '@/contexts/AuthContext';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { 
  ArrowLeft, 
  MapPin, 
  IndianRupee, 
  Clock, 
  Briefcase,
  Building2,
  CheckCircle2
} from 'lucide-react';

export default function JobDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [job, setJob] = useState<Job | null>(null);
  const [hasApplied, setHasApplied] = useState(false);
  const [applyDialogOpen, setApplyDialogOpen] = useState(false);

  useEffect(() => {
    const checkApplicationStatus = async () => {
      if (user?.role === 'candidate') {
        try {
          const token = localStorage.getItem('token');
          const response = await fetch(apiUrl('/api/applications/my'), {
            headers: { 'Authorization': `Bearer ${token}` }
          });

          if (response.ok) {
            const applications = await response.json();
            const applied = applications.some((app: any) => app.job === id);
            setHasApplied(applied);
          } else {
            // Fallback to localStorage
            const applications = JSON.parse(localStorage.getItem('mockApplications') || '[]');
            const applied = applications.some(
              (app: Application) => app.jobId === id && app.candidateId === user.id
            );
            setHasApplied(applied);
          }
        } catch (error) {
          console.warn('API check failed, using localStorage:', error);
          // Fallback to localStorage
          const applications = JSON.parse(localStorage.getItem('mockApplications') || '[]');
          const applied = applications.some(
            (app: Application) => app.jobId === id && app.candidateId === user.id
          );
          setHasApplied(applied);
        }
      }
    };

    checkApplicationStatus();
  }, [id, user]);

  const handleApply = async () => {
    if (!user) {
      navigate('/login');
      return;
    }

    if (user.role !== 'candidate') {
      toast.error('Only candidates can apply to jobs');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(apiUrl('/api/applications'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ jobId: id }),
      });

      if (response.ok) {
        const application = await response.json();
        setHasApplied(true);
        setApplyDialogOpen(false);
        toast.success('Application submitted successfully!');
      } else {
        const error = await response.json();
        toast.error(error.message || 'Failed to submit application');
      }
    } catch (error) {
      console.error('Application submission error:', error);
      toast.error('Failed to submit application');
    }
  };

  if (!job) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h2 className="text-2xl font-bold mb-2">Job Not Found</h2>
            <p className="text-muted-foreground mb-4">The job you're looking for doesn't exist.</p>
            <Button asChild>
              <Link to="/">Go Home</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <div className="flex-1 py-12">
        <div className="container max-w-4xl">
          <Button variant="ghost" onClick={() => navigate(-1)} className="mb-6">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>

          <Card className="mb-6">
            <CardHeader>
              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                <div className="flex-1">
                  <CardTitle className="text-3xl mb-2">{job.title}</CardTitle>
                  <div className="flex items-center gap-2 text-lg text-muted-foreground mb-4">
                    <Building2 className="h-5 w-5" />
                    {job.company}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Badge variant="secondary" className="capitalize text-sm">
                      {job.type}
                    </Badge>
                    {job.workMode === 'remote' && <Badge variant="outline">Remote</Badge>}
                    <Badge className="bg-success text-success-foreground">Active</Badge>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  {hasApplied ? (
                    <Button disabled className="bg-success text-success-foreground">
                      <CheckCircle2 className="mr-2 h-4 w-4" />
                      Applied
                    </Button>
                  ) : (
                    <Dialog open={applyDialogOpen} onOpenChange={setApplyDialogOpen}>
                      <DialogTrigger asChild>
                        <Button size="lg">Apply Now</Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Apply for {job.title}</DialogTitle>
                          <DialogDescription>
                            Confirm your application to {job.company}
                          </DialogDescription>
                        </DialogHeader>
                        <div className="py-4">
                          <p className="text-sm text-muted-foreground mb-4">
                            Your profile information and resume will be sent to the recruiter.
                          </p>
                          <div className="flex gap-2 justify-end">
                            <Button variant="outline" onClick={() => setApplyDialogOpen(false)}>
                              Cancel
                            </Button>
                            <Button onClick={handleApply}>Confirm Application</Button>
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>
                  )}
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-muted rounded-lg">
                <div className="flex items-center gap-3">
                  <MapPin className="h-5 w-5 text-primary" />
                  <div>
                    <div className="text-sm text-muted-foreground">Location</div>
                    <div className="font-medium">{job.location}</div>
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  <IndianRupee className="h-5 w-5 text-primary" />
                  <div>
                    <div className="text-sm text-muted-foreground">Salary</div>
                    <div className="font-medium">
                      ₹{job.salary.toLocaleString()}
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  <Clock className="h-5 w-5 text-primary" />
                  <div>
                    <div className="text-sm text-muted-foreground">Deadline</div>
                    <div className="font-medium">{new Date(job.deadline).toLocaleDateString()}</div>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-xl font-semibold mb-3">Job Description</h3>
                <p className="text-muted-foreground leading-relaxed">{job.description}</p>
              </div>

              <div>
                <h3 className="text-xl font-semibold mb-3">Responsibilities</h3>
                <ul className="space-y-2">
                  {job.responsibilities.map((resp, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <CheckCircle2 className="h-5 w-5 text-success mt-0.5 flex-shrink-0" />
                      <span className="text-muted-foreground">{resp}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-xl font-semibold mb-3">Requirements</h3>
                <ul className="space-y-2">
                  {job.requirements.map((req, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                      <span className="text-muted-foreground">{req}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-xl font-semibold mb-3">Skills</h3>
                <div className="flex flex-wrap gap-2">
                  {job.tags.map((tag) => (
                    <Badge key={tag} variant="outline" className="text-sm">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <Footer />
    </div>
  );
}
