import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const loginPathForLocation = (pathname) => {
    if (pathname.startsWith('/officer')) return '/officer/login';
    // Appellate and admin both share the officer login form (they're staff
    // accounts distinguished by role on the User model). If admin gets its
    // own form later, branch here.
    if (pathname.startsWith('/appellate')) return '/officer/login';
    if (pathname.startsWith('/admin')) return '/officer/login';
    return '/citizen/login';
};

const homeForRole = (role) => {
    switch (role) {
        case 'officer':   return '/officer/dashboard';
        case 'appellate': return '/appellate/dashboard';
        case 'admin':     return '/officer/dashboard'; // admin dashboard not built yet; fall back to officer view
        case 'citizen':   return '/citizen/dashboard';
        default:          return '/';
    }
};

const ProtectedRoute = ({ children, allowedRoles }) => {
    const { user, loading } = useAuth();
    const location = useLocation();

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-neutral-50">
                <div className="text-gray-500">Loading…</div>
            </div>
        );
    }

    if (!user) {
        return (
            <Navigate
                to={loginPathForLocation(location.pathname)}
                state={{ from: location }}
                replace
            />
        );
    }

    if (allowedRoles && !allowedRoles.includes(user.role)) {
        // Authenticated but wrong role: send them to their own home rather
        // than dumping them at the public landing page.
        return <Navigate to={homeForRole(user.role)} replace />;
    }

    return children;
};

export default ProtectedRoute;
