import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { apiUrl } from '@/lib/config';
import { toast } from 'sonner';
import { 
  Briefcase, 
  Users, 
  TrendingUp, 
  Search,
  MapPin,
  Clock,
  ArrowRight,
  Star,
  Play,
  CheckCircle,
  Target,
  Award,
  Zap
} from 'lucide-react';
import { Job } from '@/data/mockData';
import { useState, useEffect } from 'react';

export default function Index() {
  const [featuredJobs, setFeaturedJobs] = useState<Job[]>([]);
  const navigate = useNavigate();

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
            createdAt: job.createdAt,
            isActive: job.isActive
          }));

          // Filter active jobs and sort by createdAt in descending order (most recent first)
          const activeJobs = jobsData.filter((job: Job) => job.isActive);
          const sortedJobs = activeJobs.sort((a: Job, b: Job) => 
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
          setFeaturedJobs(sortedJobs.slice(0, 6));
        } else {
          throw new Error('API fetch failed');
        }
      } catch (error) {
        console.warn('API fetch failed, falling back to localStorage:', error);
        // Fallback to localStorage
        const jobs = JSON.parse(localStorage.getItem('mockJobs') || '[]');
        const activeJobs = jobs.filter((job: Job) => job.isActive);
        const sortedJobs = activeJobs.sort((a: Job, b: Job) => 
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        setFeaturedJobs(sortedJobs.slice(0, 6));
      }
    };

    fetchJobs();
  }, []);

  const stats = [
    { label: 'Active Jobs', value: '500+', icon: Briefcase },
    { label: 'Companies', value: '120+', icon: Users },
    { label: 'Success Rate', value: '94%', icon: TrendingUp },
  ];

  const features = [
    {
      icon: Target,
      title: 'Smart Matching',
      description: 'AI-powered job matching based on your skills and preferences'
    },
    {
      icon: Zap,
      title: 'Quick Apply',
      description: 'One-click application to multiple jobs with saved profile'
    },
    {
      icon: Award,
      title: 'Career Growth',
      description: 'Discover opportunities that align with your career path'
    },
    {
      icon: CheckCircle,
      title: 'Verified Companies',
      description: 'All employers are thoroughly vetted for authenticity'
    }
  ];

  const testimonials = [
    {
      name: 'Sarah Chen',
      role: 'Software Engineer',
      company: 'TechCorp',
      content: 'Found my dream job in just 2 weeks! The platform made it so easy to connect with the right companies.',
      avatar: '/avatars/sarah.jpg'
    },
    {
      name: 'Marcus Johnson',
      role: 'Product Manager',
      company: 'InnovateInc',
      content: 'As a recruiter, the quality of candidates here is outstanding. Best part? It\'s completely FREE to post jobs! Saved us so much time and money in hiring.',
      avatar: '/avatars/marcus.jpg'
    }
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-blue-50 via-white to-indigo-50">
        <div className="absolute top-0 left-0 w-72 h-72 bg-blue-200 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob"></div>
        <div className="absolute top-0 right-0 w-72 h-72 bg-indigo-200 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-2000"></div>
        <div className="absolute -bottom-8 left-20 w-72 h-72 bg-purple-200 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-4000"></div>
        
        <div className="container relative py-10 md:py-24 lg:py-32">
          <div className="max-w-3xl mx-auto text-center space-y-6">
            <div className="space-y-4">
              <Badge variant="secondary" className="px-3 py-1.5 text-xs sm:text-sm font-semibold">
                🚀 Trusted by 10,000+ professionals
              </Badge>
              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight">
                Your Next Career{' '}
                <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                  Adventure
                </span>{' '}
                Starts Here
              </h1>
              <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                Discover opportunities that match your skills, values, and ambitions. 
                Join thousands who found their perfect role with us.
              </p>
              
              {/* FREE JOB POSTING HIGHLIGHT */}
              <div className="bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-200 rounded-xl p-3 sm:p-6 max-w-2xl mx-auto mt-4 sm:mt-6">
                <div className="flex items-center justify-center gap-2 sm:gap-3 mb-2 sm:mb-3">
                  <div className="bg-green-500 text-white p-1.5 sm:p-2 rounded-full">
                    <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <h3 className="text-base sm:text-xl font-bold text-green-800">🎉 FREE FOREVER FOR RECRUITERS!</h3>
                </div>
                <p className="text-green-700 text-center font-medium text-sm sm:text-base">
                  Post unlimited jobs with ZERO fees • No verified email required • Anyone can hire instantly
                </p>
              </div>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
              <Button size="lg" asChild className="gap-2 text-sm sm:text-lg px-5 sm:px-8 py-2 sm:py-3 h-auto">
                <Link to="/register/candidate">
                  Start Your Journey
                  <ArrowRight className="h-4 w-4 sm:h-5 sm:w-5" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="gap-2 text-sm sm:text-lg px-5 sm:px-8 py-2 sm:py-3 h-auto"
                onClick={() => {
                  toast.info('Register as candidate to view jobs');
                  navigate('/login');
                }}
              >
                <Play className="h-4 w-4 sm:h-5 sm:w-5" />
                Explore Jobs
              </Button>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-3 gap-4 sm:gap-8 max-w-md mx-auto pt-8 sm:pt-12">
              {stats.map((stat, index) => (
                <div key={index} className="text-center">
                  <div className="text-xl sm:text-2xl font-bold text-foreground">{stat.value}</div>
                  <div className="text-xs text-muted-foreground uppercase tracking-wide mt-1">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-10 md:py-24 bg-background">
        <div className="container">
          <div className="text-center space-y-4 mb-8 md:mb-16">
            <Badge variant="outline" className="px-3 py-1 text-xs sm:text-sm">
              Why Choose Us
            </Badge>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight">
              Designed for Career Success
            </h2>
            <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto">
              Everything you need to find your perfect role and grow professionally
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 md:gap-8">
            {features.map((feature, index) => (
              <Card key={index} className="group border-0 shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-2 bg-card/50 backdrop-blur-sm">
                <CardContent className="p-4 sm:p-6 text-center">
                  <div className="w-10 h-10 mx-auto mb-3 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                    <feature.icon className="h-5 w-5 text-white" />
                  </div>
                  <h3 className="font-semibold text-base sm:text-lg mb-2 group-hover:text-primary transition-colors">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {feature.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-10 md:py-24 bg-muted/30">
        <div className="container">
          <div className="text-center space-y-4 mb-8 md:mb-16">
            <Badge variant="outline" className="px-3 py-1 text-xs sm:text-sm">
              Simple Process
            </Badge>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight">
              Get Hired in 3 Steps
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-8 max-w-4xl mx-auto">
            <div className="text-center space-y-4">
              <div className="w-12 h-12 mx-auto rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-lg sm:text-xl border-4 border-white shadow-sm">
                1
              </div>
              <h3 className="font-semibold text-base sm:text-lg">Create Profile</h3>
              <p className="text-muted-foreground text-sm">
                Build your professional profile with skills, experience, and preferences
              </p>
            </div>
            
            <div className="text-center space-y-4">
              <div className="w-12 h-12 mx-auto rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-lg sm:text-xl border-4 border-white shadow-sm">
                2
              </div>
              <h3 className="font-semibold text-base sm:text-lg">Discover Jobs</h3>
              <p className="text-muted-foreground text-sm">
                Get matched with relevant opportunities based on your profile
              </p>
            </div>
            
            <div className="text-center space-y-4">
              <div className="w-12 h-12 mx-auto rounded-full bg-green-100 flex items-center justify-center text-green-600 font-bold text-lg sm:text-xl border-4 border-white shadow-sm">
                3
              </div>
              <h3 className="font-semibold text-base sm:text-lg">Apply & Connect</h3>
              <p className="text-muted-foreground text-sm">
                Apply with one click and connect directly with employers
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-10 md:py-24 bg-background">
        <div className="container">
          <div className="text-center space-y-4 mb-8 md:mb-16">
            <Badge variant="outline" className="px-3 py-1 text-xs sm:text-sm">
              Success Stories
            </Badge>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight">
              Loved by Job Seekers & Employers
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 max-w-4xl mx-auto">
            {testimonials.map((testimonial, index) => (
              <Card key={index} className="border-0 shadow-sm bg-card/50 backdrop-blur-sm">
                <CardContent className="p-4 sm:p-6">
                  <div className="flex items-center gap-2 mb-4">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    ))}
                  </div>
                  <p className="text-sm text-muted-foreground mb-4 italic">
                    "{testimonial.content}"
                  </p>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 flex items-center justify-center text-white font-semibold text-sm">
                      {testimonial.name.split(' ').map(n => n[0]).join('')}
                    </div>
                    <div>
                      <div className="font-semibold text-sm">{testimonial.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {testimonial.role} at {testimonial.company}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-12 md:py-24 bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-700 text-white">
        <div className="container">
          <div className="max-w-4xl mx-auto text-center space-y-6">
            <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight">
              Ready to Transform Your Career?
            </h2>
            <p className="text-base sm:text-lg text-blue-100 max-w-2xl mx-auto leading-relaxed">
              Join our community of professionals and discover opportunities that align with your goals and values.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center pt-6">
              <Button size="lg" variant="secondary" asChild className="gap-2 text-sm sm:text-lg px-5 sm:px-8 py-2 sm:py-3 h-auto font-semibold">
                <Link to="/register/candidate">
                  Start as Candidate
                  <ArrowRight className="h-4 w-4 sm:h-5 sm:w-5" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                asChild
                className="gap-2 text-sm sm:text-lg px-5 sm:px-8 py-2 sm:py-3 h-auto font-semibold bg-white text-indigo-700 hover:bg-white/90 hover:text-indigo-700 shadow-md border-transparent focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-white/60"
              >
                <Link to="/register/recruiter" aria-label="Register as recruiter">
                  Hire Talent
                </Link>
              </Button>
            </div>
            
            <p className="text-xs sm:text-sm text-blue-200 pt-3 sm:pt-4">
              🎯 Free forever for candidates • 💰 <strong>100% FREE job posting for recruiters - no payment ever!</strong>
            </p>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
