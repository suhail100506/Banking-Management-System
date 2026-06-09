import React, { createContext, useState, useEffect } from 'react';
import API, { setAccessToken } from '../services/api';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Attempt to refresh session on load
  const verifySession = async () => {
    try {
      const res = await API.post('/auth/refresh-token', {});
      setAccessToken(res.data.token);
      setUser(res.data.user);
    } catch (error) {
      setUser(null);
      setAccessToken(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    verifySession();

    // Listen for custom token refresh failure events from Axios client
    const handleSessionExpired = () => {
      setUser(null);
      setAccessToken(null);
    };

    window.addEventListener('auth-session-expired', handleSessionExpired);
    return () => {
      window.removeEventListener('auth-session-expired', handleSessionExpired);
    };
  }, []);

  const login = async (email, password) => {
    try {
      const res = await API.post('/auth/login', { email, password });
      
      // If 2FA is required, return result to view page
      if (res.data.twoFactorRequired) {
        return res.data;
      }

      setAccessToken(res.data.token);
      setUser(res.data.user);
      return res.data;
    } catch (error) {
      throw error.response?.data?.message || 'Login failed';
    }
  };

  const verifyOTPLogin = async (userId, otp, purpose) => {
    try {
      const res = await API.post('/auth/verify-otp', { userId, otp, purpose });
      setAccessToken(res.data.token);
      setUser(res.data.user);
      return res.data;
    } catch (error) {
      throw error.response?.data?.message || 'Verification failed';
    }
  };

  const logout = async () => {
    try {
      await API.post('/auth/logout', {});
    } catch (e) {
      // ignore logout failures
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  };

  const updateProfileState = (updatedUser) => {
    setUser((prev) => ({
      ...prev,
      ...updatedUser
    }));
  };

  return (
    <AuthContext.Provider value={{
      user,
      isLoading,
      login,
      logout,
      verifyOTPLogin,
      updateProfileState,
      verifySession
    }}>
      {children}
    </AuthContext.Provider>
  );
};
