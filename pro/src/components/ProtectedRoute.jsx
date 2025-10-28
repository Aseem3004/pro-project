// src/components/ProtectedRoute.jsx
import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children }) => {
    const { user, loading } = useAuth();
    const location = useLocation();

    // Show a minimal loading screen while Firebase checks auth status
    if (loading) {
        return <div className="p-8 text-center text-gray-500">Checking authentication...</div>;
    }

    // If not logged in, redirect to the login page
    if (!user) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    // If logged in, render the protected content
    return children;
};

export default ProtectedRoute;
