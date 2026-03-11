import { useState } from 'react';
import { apiUrl } from '@/lib/config';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { Shield, ArrowLeft, Eye, EyeOff, ArrowRight, AlertTriangle } from 'lucide-react';
import { Header } from '@/components/layout/Header';

export default function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch(apiUrl('/api/admin/login'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Login failed');
      }

      const data = await response.json();

      // Store admin data and token
      localStorage.setItem('admin', JSON.stringify({
        id: data.id,
        name: data.name,
        email: data.email,
        avatar: data.avatar,
      }));
      localStorage.setItem('adminToken', data.token);

      toast.success('Admin login successful!');
      navigate('/admin');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      
      {/* Background Design Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 -left-10 w-72 h-72 bg-red-200 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob"></div>
        <div className="absolute top-1/2 -right-10 w-72 h-72 bg-orange-200 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-2000"></div>
        <div className="absolute bottom-1/4 left-1/2 w-72 h-72 bg-amber-200 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-4000"></div>
      </div>

      <div className="flex-1 flex items-center justify-center p-3 sm:p-4 md:p-6 lg:p-8 relative z-10">
        <div className="w-full max-w-md">
          {/* Header Section */}
          <div className="text-center mb-6 md:mb-12">
            <div className="flex justify-center mb-4">
              <div className="bg-gradient-to-br from-red-500 to-orange-600 text-white p-3 md:p-4 rounded-2xl shadow-lg">
                <Shield className="h-6 w-6 sm:h-8 sm:w-8 md:h-10 md:w-10" />
              </div>
            </div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight mb-2 sm:mb-3">
              Admin Portal
            </h1>
            <p className="text-base sm:text-lg text-muted-foreground max-w-sm mx-auto">
              Secure access to platform administration
            </p>
          </div>

          {/* Login Card */}
          <Card className="border-0 shadow-lg hover:shadow-xl transition-all duration-300 bg-card/60 backdrop-blur-sm">
            <CardHeader className="space-y-2 pb-5 sm:pb-6">
              <CardTitle className="text-lg sm:text-xl md:text-2xl font-bold text-center">
                Admin Login
              </CardTitle>
              <CardDescription className="text-center text-sm sm:text-base">
                Access the system administration dashboard
              </CardDescription>
            </CardHeader>
            
            <CardContent className="space-y-5 sm:space-y-6">
              <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
                <div className="space-y-2.5 sm:space-y-3">
                  <Label htmlFor="email" className="text-sm font-medium">
                    Admin Email
                  </Label>
                  <div className="relative">
                    <Input
                      id="email"
                      type="email"
                      placeholder="enter your email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="h-10 sm:h-12 px-3 sm:px-4 py-2 sm:py-3 text-sm sm:text-base border-muted-foreground/20 focus:border-red-500 transition-colors"
                    />
                    <Shield className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground" />
                  </div>
                </div>
                
                <div className="space-y-2.5 sm:space-y-3">
                  <Label htmlFor="password" className="text-sm font-medium">
                    Password
                  </Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="h-10 sm:h-12 px-3 sm:px-4 py-2 sm:py-3 text-sm sm:text-base border-muted-foreground/20 focus:border-red-500 transition-colors pr-10 sm:pr-12"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4 sm:h-5 sm:w-5" />
                      ) : (
                        <Eye className="h-4 w-4 sm:h-5 sm:w-5" />
                      )}
                    </button>
                  </div>
                </div>

                <Button 
                  type="submit" 
                  className="w-full h-10 sm:h-12 text-sm sm:text-base font-semibold bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-700 hover:to-orange-700 transition-all duration-300 shadow-md hover:shadow-lg"
                  disabled={loading}
                >
                  {loading ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Authenticating...
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      Access Admin Dashboard
                      <ArrowRight className="h-4 w-4" />
                    </div>
                  )}
                </Button>
              </form>

              {/* Security Notice */}
              <div className="p-3 sm:p-4 bg-amber-50 border border-amber-200 rounded-lg">
                <div className="flex items-start gap-2 sm:gap-3">
                  <AlertTriangle className="h-4 w-4 sm:h-5 sm:w-5 text-amber-600 mt-0.5 flex-shrink-0" />
                  <div className="space-y-1">
                    <p className="text-xs sm:text-sm font-medium text-amber-800">
                      Restricted Access
                    </p>
                    <p className="text-[10px] sm:text-xs text-amber-700">
                      This portal is for authorized administrators only. All activities are monitored and logged.
                    </p>
                  </div>
                </div>
              </div>

              {/* Demo credentials removed per request */}

              {/* Back to Home Link */}
              <div className="text-center pt-2">
                <Link 
                  to="/" 
                  className="inline-flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-muted-foreground hover:text-primary transition-colors font-medium group"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to Homepage
                </Link>
              </div>
            </CardContent>
          </Card>

          {/* Admin features grid removed per request */}

          {/* Footer Note */}
          <div className="text-center mt-5 md:mt-8">
            <p className="text-xs text-muted-foreground px-2">
              Secure admin portal • All activities are logged and monitored
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
