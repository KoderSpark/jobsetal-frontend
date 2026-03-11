import { User } from '@/contexts/AuthContext';

export interface Job {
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

export interface Application {
  id: string;
  jobId: string;
  candidateId: string;
  status: 'pending' | 'shortlisted' | 'rejected' | 'accepted';
  appliedAt: string;
  resumeUrl: string;
}

export const seedMockUsers = () => {
  const existingUsers = localStorage.getItem('mockUsers');
  if (existingUsers) return;

  const users = [
    // Admin
    {
      id: 'admin-1',
      email: 'admin@jobsetal.com',
      password: 'admin123',
      name: 'Admin User',
      role: 'admin',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=admin',
      isApproved: true,
    },
    // Recruiters
    {
      id: 'recruiter-1',
      email: 'recruiter1@techcorp.com',
      password: 'recruiter123',
      name: 'Sarah Johnson',
      role: 'recruiter',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=sarah',
      isApproved: true,
    },
    {
      id: 'recruiter-2',
      email: 'recruiter2@innovate.com',
      password: 'recruiter123',
      name: 'Michael Chen',
      role: 'recruiter',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=michael',
      isApproved: true,
    },
    {
      id: 'recruiter-3',
      email: 'newrecruiter@startup.com',
      password: 'recruiter123',
      name: 'Emily Davis',
      role: 'recruiter',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=emily',
      isApproved: false, // Pending approval
    },
    // Candidates
    {
      id: 'candidate-1',
      email: 'john.dev@email.com',
      password: 'candidate123',
      name: 'John Developer',
      role: 'candidate',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=john',
      isApproved: true,
    },
    {
      id: 'candidate-2',
      email: 'jane.designer@email.com',
      password: 'candidate123',
      name: 'Jane Designer',
      role: 'candidate',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=jane',
      isApproved: true,
    },
    {
      id: 'candidate-3',
      email: 'alex.data@email.com',
      password: 'candidate123',
      name: 'Alex Data',
      role: 'candidate',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=alex',
      isApproved: true,
    },
    {
      id: 'candidate-4',
      email: 'maria.qa@email.com',
      password: 'candidate123',
      name: 'Maria QA',
      role: 'candidate',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=maria',
      isApproved: true,
    },
  ];

  localStorage.setItem('mockUsers', JSON.stringify(users));
};

export const seedMockJobs = () => {
  const existingJobs = localStorage.getItem('mockJobs');
  if (existingJobs) return;

  const jobs: Job[] = [
    {
      id: 'job-1',
      title: 'Senior Frontend Developer',
      company: 'TechCorp',
      location: 'San Francisco, CA',
      type: 'full-time',
      category: 'IT',
      workMode: 'remote',
      numberOfOpenings: 1,
      salary: 140000,
      description: 'We are looking for an experienced Frontend Developer to join our dynamic team...',
      requirements: ['5+ years React experience', 'TypeScript proficiency', 'Modern CSS knowledge'],
      responsibilities: ['Build responsive UIs', 'Collaborate with designers', 'Mentor junior developers'],
      requiredSkills: ['React', 'TypeScript', 'CSS'],
      preferredSkills: ['Tailwind CSS', 'Next.js'],
      experienceRequired: '5+ years',
      educationRequirement: 'Bachelor\'s degree in Computer Science or related field',
      employmentLevel: 'senior',
      tags: ['React', 'TypeScript', 'Tailwind CSS'],
      deadline: '2025-12-31',
      postedBy: 'recruiter-1',
      createdAt: '2025-10-01',
      isActive: true,
    },
    {
      id: 'job-2',
      title: 'UX/UI Designer',
      company: 'InnovateNow',
      location: 'New York, NY',
      type: 'full-time',
      category: 'Design',
      workMode: 'on-site',
      numberOfOpenings: 1,
      salary: 105000,
      description: 'Join our design team to create beautiful and intuitive user experiences...',
      requirements: ['3+ years design experience', 'Figma expertise', 'Portfolio required'],
      responsibilities: ['Design user interfaces', 'Conduct user research', 'Create design systems'],
      requiredSkills: ['Figma', 'UI Design', 'User Research'],
      preferredSkills: ['Adobe XD', 'Sketch'],
      experienceRequired: '3+ years',
      educationRequirement: 'Bachelor\'s degree in Design or related field',
      employmentLevel: 'mid',
      tags: ['Figma', 'UI Design', 'User Research'],
      deadline: '2025-11-30',
      postedBy: 'recruiter-2',
      createdAt: '2025-10-05',
      isActive: true,
    },
    {
      id: 'job-3',
      title: 'Data Science Intern',
      company: 'DataDriven Inc',
      location: 'Remote',
      type: 'internship',
      category: 'Data Science',
      workMode: 'remote',
      numberOfOpenings: 2,
      salary: 30000,
      description: 'Great opportunity for students to learn data science in a real-world environment...',
      requirements: ['Python knowledge', 'Statistics background', 'Currently enrolled student'],
      responsibilities: ['Analyze datasets', 'Build ML models', 'Create visualizations'],
      requiredSkills: ['Python', 'Statistics'],
      preferredSkills: ['Machine Learning', 'Pandas'],
      experienceRequired: '0-1 years',
      educationRequirement: 'Currently enrolled in relevant degree',
      employmentLevel: 'entry',
      tags: ['Python', 'Machine Learning', 'Data Analysis'],
      deadline: '2025-12-15',
      postedBy: 'recruiter-1',
      createdAt: '2025-10-10',
      isActive: true,
    },
    {
      id: 'job-4',
      title: 'DevOps Engineer',
      company: 'CloudScale',
      location: 'Austin, TX',
      type: 'full-time',
      category: 'IT',
      workMode: 'remote',
      numberOfOpenings: 1,
      salary: 130000,
      description: 'Help us build and maintain scalable cloud infrastructure...',
      requirements: ['AWS/GCP experience', 'Docker & Kubernetes', 'CI/CD pipelines'],
      responsibilities: ['Manage infrastructure', 'Automate deployments', 'Monitor systems'],
      requiredSkills: ['AWS', 'Docker', 'Kubernetes'],
      preferredSkills: ['Terraform', 'Jenkins'],
      experienceRequired: '3-5 years',
      educationRequirement: 'Bachelor\'s degree in Computer Science or related',
      employmentLevel: 'senior',
      tags: ['AWS', 'Kubernetes', 'Terraform'],
      deadline: '2025-12-20',
      postedBy: 'recruiter-2',
      createdAt: '2025-10-12',
      isActive: true,
    },
    {
      id: 'job-5',
      title: 'Product Manager',
      company: 'TechCorp',
      location: 'Seattle, WA',
      type: 'full-time',
      category: 'Product',
      workMode: 'on-site',
      numberOfOpenings: 1,
      salary: 150000,
      description: 'Lead product strategy and execution for our flagship products...',
      requirements: ['5+ years PM experience', 'Technical background', 'Strong communication'],
      responsibilities: ['Define roadmap', 'Work with engineering', 'Analyze metrics'],
      requiredSkills: ['Product Management', 'Agile', 'Data Analysis'],
      preferredSkills: ['SQL', 'A/B Testing'],
      experienceRequired: '5+ years',
      educationRequirement: 'Bachelor\'s degree preferred',
      employmentLevel: 'manager',
      tags: ['Product Strategy', 'Agile', 'Data-Driven'],
      deadline: '2026-01-10',
      postedBy: 'recruiter-1',
      createdAt: '2025-10-15',
      isActive: true,
    },
    {
      id: 'job-6',
      title: 'Mobile Developer (iOS)',
      company: 'AppMakers',
      location: 'Los Angeles, CA',
      type: 'contract',
      category: 'IT',
      workMode: 'remote',
      numberOfOpenings: 1,
      salary: 95000,
      description: 'Build beautiful iOS applications for our clients...',
      requirements: ['Swift expertise', 'UIKit/SwiftUI', 'App Store submissions'],
      responsibilities: ['Develop iOS apps', 'Write clean code', 'Code reviews'],
      requiredSkills: ['Swift', 'iOS', 'UIKit'],
      preferredSkills: ['SwiftUI', 'Core Data'],
      experienceRequired: '3-5 years',
      educationRequirement: 'Any',
      employmentLevel: 'mid',
      tags: ['Swift', 'iOS', 'Mobile'],
      deadline: '2025-11-25',
      postedBy: 'recruiter-2',
      createdAt: '2025-10-18',
      isActive: true,
    },
    {
      id: 'job-7',
      title: 'QA Automation Engineer',
      company: 'QualityFirst',
      location: 'Boston, MA',
      type: 'full-time',
      category: 'IT',
      workMode: 'remote',
      numberOfOpenings: 1,
      salary: 100000,
      description: 'Ensure product quality through comprehensive automated testing...',
      requirements: ['Selenium/Cypress', 'Test automation frameworks', 'CI/CD integration'],
      responsibilities: ['Write test scripts', 'Maintain test suites', 'Report bugs'],
      requiredSkills: ['Selenium', 'Cypress', 'JavaScript'],
      preferredSkills: ['Jenkins', 'Docker'],
      experienceRequired: '2-4 years',
      educationRequirement: 'Any',
      employmentLevel: 'mid',
      tags: ['QA', 'Automation', 'Testing'],
      deadline: '2025-12-05',
      postedBy: 'recruiter-1',
      createdAt: '2025-10-20',
      isActive: true,
    },
    {
      id: 'job-8',
      title: 'Full Stack Developer',
      company: 'StartupXYZ',
      location: 'Remote',
      type: 'full-time',
      category: 'IT',
      workMode: 'remote',
      numberOfOpenings: 1,
      salary: 120000,
      description: 'Join our early-stage startup and build products from scratch...',
      requirements: ['Full-stack experience', 'Node.js & React', 'Startup mindset'],
      responsibilities: ['Build features end-to-end', 'Architecture decisions', 'Rapid prototyping'],
      requiredSkills: ['Node.js', 'React', 'JavaScript'],
      preferredSkills: ['MongoDB', 'AWS'],
      experienceRequired: '2-4 years',
      educationRequirement: 'Any',
      employmentLevel: 'mid',
      tags: ['Full Stack', 'Node.js', 'React'],
      deadline: '2026-01-15',
      postedBy: 'recruiter-2',
      createdAt: '2025-10-22',
      isActive: true,
    },
  ];

  localStorage.setItem('mockJobs', JSON.stringify(jobs));
};

export const seedMockApplications = () => {
  const existingApplications = localStorage.getItem('mockApplications');
  if (existingApplications) return;

  const applications: Application[] = [
    {
      id: 'app-1',
      jobId: 'job-1',
      candidateId: 'candidate-1',
      status: 'shortlisted',
      appliedAt: '2025-10-25',
      resumeUrl: '/mock-resume.pdf',
    },
    {
      id: 'app-2',
      jobId: 'job-2',
      candidateId: 'candidate-2',
      status: 'pending',
      appliedAt: '2025-10-26',
      resumeUrl: '/mock-resume.pdf',
    },
    {
      id: 'app-3',
      jobId: 'job-3',
      candidateId: 'candidate-3',
      status: 'pending',
      appliedAt: '2025-10-27',
      resumeUrl: '/mock-resume.pdf',
    },
    {
      id: 'app-4',
      jobId: 'job-1',
      candidateId: 'candidate-4',
      status: 'rejected',
      appliedAt: '2025-10-23',
      resumeUrl: '/mock-resume.pdf',
    },
    {
      id: 'app-5',
      jobId: 'job-4',
      candidateId: 'candidate-1',
      status: 'pending',
      appliedAt: '2025-10-28',
      resumeUrl: '/mock-resume.pdf',
    },
  ];

  localStorage.setItem('mockApplications', JSON.stringify(applications));
};

export const initializeMockData = () => {
  seedMockUsers();
  seedMockJobs();
  seedMockApplications();
};
