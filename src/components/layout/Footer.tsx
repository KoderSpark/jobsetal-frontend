import { Link } from 'react-router-dom';
import { Briefcase } from 'lucide-react';

export const Footer = () => {
  return (
    <footer className="border-t bg-muted/50 mt-auto">
      <div className="container py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div>
            <Link to="/" className="flex items-center gap-2 font-bold text-xl mb-4">
              <div className="bg-gradient-to-br from-blue-500 to-indigo-600 text-white p-2 rounded-lg">
                <Briefcase className="h-5 w-5" />
              </div>
              <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                jobs et al
              </span>
            </Link>
            <p className="text-sm text-muted-foreground">
              Connecting talent with opportunity. <span className="font-semibold text-green-600">🎉 100% FREE job posting forever!</span>
            </p>
          </div>

          <div>
            <h3 className="font-semibold mb-4">For Candidates</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link to="/login" className="hover:text-foreground transition-colors">Browse Jobs</Link></li>
              <li><Link to="/register/candidate" className="hover:text-foreground transition-colors">Sign Up</Link></li>
              <li><Link to="/candidate/" className="hover:text-foreground transition-colors">Dashboard</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold mb-4">For Recruiters</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link to="/register/recruiter" className="hover:text-foreground transition-colors">Register</Link></li>
              <li><Link to="/recruiter/" className="hover:text-foreground transition-colors">Dashboard</Link></li>
              <li><Link to="/recruiter/post-job" className="hover:text-foreground transition-colors">Post a Job</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold mb-4">Support</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link to="/login" className="hover:text-foreground transition-colors">Login</Link></li>
              <li><Link to="/help" className="hover:text-foreground transition-colors">Help & Support</Link></li>
            </ul>
          </div>
        </div>

        <div className="border-t mt-8 pt-8 text-center text-sm text-muted-foreground">
          <p>&copy; 2025 jobs et al. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};
