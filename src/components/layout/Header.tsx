import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Briefcase, User, LogOut, UserCheck, Building2 } from 'lucide-react';

interface HeaderProps {
  hideAuthButtons?: boolean;
}

export const Header: React.FC<HeaderProps> = ({ hideAuthButtons = false }) => {
  const { user, logout } = useAuth();
  // Theme toggle removed per request
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 sm:h-16 items-center justify-between px-3 sm:px-6">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 sm:gap-3">
          <div className="bg-gradient-to-br from-blue-500 to-indigo-600 text-white p-1.5 sm:p-2 rounded-lg">
            <Briefcase className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <span className="font-bold text-lg sm:text-xl bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
            jobs et al
          </span>
        </Link>

        <nav className="flex items-center gap-1.5 sm:gap-4">
          {/* Theme toggle removed */}

          {user ? (
            /* User Dropdown */
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-8 w-8 sm:h-10 sm:w-10 rounded-full">
                  <Avatar className="h-6 w-6 sm:h-8 sm:w-8">
                    <AvatarImage src={user.avatar} alt={user.name} />
                    <AvatarFallback className="text-sm">
                      {user.name?.[0]?.toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52 sm:w-56">
                <DropdownMenuLabel>
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium truncate">{user.name}</p>
                    <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                    <p className="text-xs text-primary capitalize">{user.role}</p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate(`/${user.role}/profile`)}>
                  <User className="mr-2 h-4 w-4" />
                  Profile
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            !hideAuthButtons && (
              /* Auth Buttons */
              <div className="flex items-center gap-1.5 sm:gap-2">
                {/* Login Dropdown */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm" className="h-8 px-2 text-xs sm:h-9 sm:px-3 sm:text-sm">
                      Login
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-44 sm:w-48">
                    <DropdownMenuItem asChild className="p-0">
                      <Link 
                        to="/login" 
                        className="flex items-center w-full px-2 py-2 text-xs sm:px-3 sm:text-sm hover:bg-accent rounded-md transition-colors"
                      >
                        <UserCheck className="mr-3 h-4 w-4" />
                        Candidate Login
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild className="p-0">
                      <Link 
                        to="/recruiter/login" 
                        className="flex items-center w-full px-2 py-2 text-xs sm:px-3 sm:text-sm hover:bg-accent rounded-md transition-colors"
                      >
                        <Building2 className="mr-3 h-4 w-4" />
                        Recruiter Login
                      </Link>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                {/* Register Dropdown */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button size="sm" className="h-8 px-2 text-xs sm:h-9 sm:px-3 sm:text-sm bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700">
                      Get Started
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-44 sm:w-48">
                    <DropdownMenuItem asChild className="p-0">
                      <Link 
                        to="/register/candidate" 
                        className="flex items-center w-full px-2 py-2 text-xs sm:px-3 sm:text-sm hover:bg-accent rounded-md transition-colors"
                      >
                        <UserCheck className="mr-3 h-4 w-4" />
                        Candidate Signup
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild className="p-0">
                      <Link 
                        to="/register/recruiter" 
                        className="flex items-center w-full px-2 py-2 text-xs sm:px-3 sm:text-sm hover:bg-accent rounded-md transition-colors"
                      >
                        <Building2 className="mr-3 h-4 w-4" />
                        Recruiter Signup
                      </Link>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            )
          )}
        </nav>
      </div>
    </header>
  );
};
