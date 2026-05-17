import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";
import LandingPage from "./components/LandingPage";
import CitizenLogin from "./components/CitizenLogin";
import CitizenRegister from "./components/CitizenRegister";
import CitizenDashboard from "./components/CitizenDashboard";
import MyComplaints from "./components/MyComplaints";
import RaiseGrievance from "./components/RaiseGrievance";
import ComplaintSuccess from "./components/ComplaintSuccess";
import TrackComplaint from "./components/TrackComplaint";
import FeedbackPage from "./components/FeedbackPage";
import OfficerLogin from "./components/OfficerLogin";
import OfficerDashboard from "./components/OfficerDashboard";
import GrievanceDetails from "./components/GrievanceDetails";
import ResolutionSubmission from "./components/ResolutionSubmission";
import AppellateDashboard from "./components/AppellateDashboard";
import FinalAppealReview from "./components/FinalAppealReview";
import ProfilePage from "./components/ProfilePage";
import SettingsPage from "./components/SettingsPage";
import NotificationsPage from "./components/NotificationsPage";
import HelpPage from "./components/HelpPage";
import { TermsPage, PrivacyPage } from "./components/LegalPages";
import { AuthProvider } from "./contexts/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster richColors position="top-right" closeButton />
        <Routes>
        {/* Citizen Pages */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/citizen/login" element={<CitizenLogin />} />
        <Route path="/citizen/register" element={<CitizenRegister />} />
        <Route path="/citizen/dashboard" element={<ProtectedRoute allowedRoles={['citizen']}><CitizenDashboard /></ProtectedRoute>} />
        <Route path="/citizen/my-complaints" element={<ProtectedRoute allowedRoles={['citizen']}><MyComplaints /></ProtectedRoute>} />
        <Route path="/citizen/raise-grievance" element={<ProtectedRoute allowedRoles={['citizen']}><RaiseGrievance /></ProtectedRoute>} />
        <Route
          path="/citizen/complaint-success/:id"
          element={<ProtectedRoute allowedRoles={['citizen']}><ComplaintSuccess /></ProtectedRoute>}
        />
        <Route path="/citizen/track-complaint" element={<ProtectedRoute allowedRoles={['citizen']}><TrackComplaint /></ProtectedRoute>} />
        <Route path="/citizen/feedback/:id" element={<ProtectedRoute allowedRoles={['citizen']}><FeedbackPage /></ProtectedRoute>} />

        {/* Officer Pages */}
        <Route path="/officer/login" element={<OfficerLogin />} />
        <Route path="/officer/dashboard" element={<ProtectedRoute allowedRoles={['officer']}><OfficerDashboard /></ProtectedRoute>} />
        <Route path="/officer/grievance/:id" element={<ProtectedRoute allowedRoles={['officer', 'appellate']}><GrievanceDetails /></ProtectedRoute>} />
        <Route
          path="/officer/resolution/:id"
          element={<ProtectedRoute allowedRoles={['officer']}><ResolutionSubmission /></ProtectedRoute>}
        />

        {/* Common Protected Pages */}
        <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
        <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
        <Route path="/help" element={<ProtectedRoute><HelpPage /></ProtectedRoute>} />

        {/* Appellate Authority Pages */}
        <Route path="/appellate/login" element={<OfficerLogin />} />
        <Route path="/appellate/dashboard" element={<ProtectedRoute allowedRoles={['appellate']}><AppellateDashboard /></ProtectedRoute>} />
        <Route path="/appellate/review/:id" element={<ProtectedRoute allowedRoles={['appellate']}><FinalAppealReview /></ProtectedRoute>} />

        {/* Admin shares the officer login form for now; admin dashboard not yet implemented. */}
        <Route path="/admin/login" element={<OfficerLogin />} />

        {/* Anything else: bounce back to landing. */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
    </AuthProvider>
  );
}
