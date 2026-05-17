import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../../services/api';

const AuthContext = createContext();

const TOKEN_KEY = 'token';
const USER_CACHE_KEY = 'auth_user_cache';

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const clearAuthState = useCallback(() => {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_CACHE_KEY);
        sessionStorage.clear();
        setUser(null);
    }, []);

    useEffect(() => {
        const checkAuth = async () => {
            const token = localStorage.getItem(TOKEN_KEY);
            if (!token) {
                clearAuthState();
                setLoading(false);
                return;
            }
            try {
                const res = await api.get('/auth/me');
                setUser(res.data.data);
                localStorage.setItem(USER_CACHE_KEY, JSON.stringify(res.data.data));
            } catch (error) {
                // Token invalid/expired or backend unreachable with 401 — drop state.
                if (!error.response || error.response.status === 401) {
                    clearAuthState();
                }
            } finally {
                setLoading(false);
            }
        };
        checkAuth();

        // React to global 401s dispatched from the axios interceptor.
        const handleForcedLogout = () => clearAuthState();
        window.addEventListener('auth:logout', handleForcedLogout);
        return () => window.removeEventListener('auth:logout', handleForcedLogout);
    }, [clearAuthState]);

    const login = (userData, token) => {
        localStorage.setItem(TOKEN_KEY, token);
        localStorage.setItem(USER_CACHE_KEY, JSON.stringify(userData));
        setUser(userData);
    };

    const logout = () => {
        clearAuthState();
        // Hard-replace history so the back button can't return to a protected page
        // with a stale in-memory state from another tab.
        window.location.replace('/');
    };

    // Re-pull the canonical user from /auth/me. Use after profile edits so the
    // header avatar / name updates without forcing a page reload.
    const refreshUser = useCallback(async () => {
        try {
            const res = await api.get('/auth/me');
            setUser(res.data.data);
            localStorage.setItem(USER_CACHE_KEY, JSON.stringify(res.data.data));
            return res.data.data;
        } catch (err) {
            return null;
        }
    }, []);

    return (
        <AuthContext.Provider value={{ user, login, logout, loading, refreshUser }}>
            {!loading && children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
