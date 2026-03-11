import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { initializeMockData } from "@/data/mockData";
import { useEffect } from "react";

import Index from "./pages/Index";
import Login from "./pages/auth/Login";
import RegisterCandidate from "./pages/auth/RegisterCandidate";
import RegisterRecruiter from "./pages/auth/RegisterRecruiter";
import RecruiterLogin from "./pages/auth/RecruiterLogin";
import AdminLogin from "./pages/auth/AdminLogin";
import AdminRegister from "./pages/auth/AdminRegister";
import CandidateDashboard from "./pages/candidate/Dashboard";
import CandidateProfile from "./pages/candidate/Profile";
import RecruiterDashboard from "./pages/recruiter/Dashboard";
import PostJob from "./pages/recruiter/PostJob";
import AdminDashboard from "./pages/admin/Dashboard";
import JobDetail from "./pages/jobs/JobDetail";
import HelpSupport from "./pages/HelpSupport";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const AppContent = () => {
  useEffect(() => {
    initializeMockData();
  }, []);

  return (
    <Routes>
      <Route path="/" element={<Index />} />
      <Route path="/login" element={<Login />} />
      <Route path="/recruiter/login" element={<RecruiterLogin />} />
      <Route path="/register/candidate" element={<RegisterCandidate />} />
      <Route path="/register/recruiter" element={<RegisterRecruiter />} />
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/admin/register" element={<AdminRegister />} />
      <Route path="/jobs/:id" element={<JobDetail />} />
      <Route path="/help" element={<HelpSupport />} />
      
      <Route
        path="/candidate/*"
        element={
          <ProtectedRoute allowedRoles={['candidate']}>
            <Routes>
              <Route path="/" element={<CandidateDashboard />} />
              <Route path="/profile" element={<CandidateProfile />} />
            </Routes>
          </ProtectedRoute>
        }
      />
      
      <Route
        path="/recruiter/*"
        element={
          <ProtectedRoute allowedRoles={['recruiter']} requireApproval>
            <Routes>
              <Route path="/" element={<RecruiterDashboard />} />
              <Route path="/post-job" element={<PostJob />} />
              <Route path="/edit-job/:id" element={<PostJob />} />
            </Routes>
          </ProtectedRoute>
        }
      />
      
      <Route
        path="/admin/*"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <Routes>
              <Route path="/" element={<AdminDashboard />} />
            </Routes>
          </ProtectedRoute>
        }
      />
      
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <AppContent />
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
