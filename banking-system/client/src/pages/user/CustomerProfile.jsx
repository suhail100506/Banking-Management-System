import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import API from '../../services/api';
import toast from 'react-hot-toast';
import { User, Phone, Lock, Shield, Eye, EyeOff } from 'lucide-react';

export const CustomerProfile = () => {
  const navigate = useNavigate();
  const { user, updateProfileState } = useAuth();

  // Profile Form States
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  
  // Password Form States
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submittingProfile, setSubmittingProfile] = useState(false);
  const [submittingPassword, setSubmittingPassword] = useState(false);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    if (!fullName || !phone) {
      toast.error('All fields are required');
      return;
    }

    setSubmittingProfile(true);
    try {
      const res = await API.patch(`/users/${user.userId}`, { fullName, phone });
      updateProfileState(res.data.user);
      toast.success('Profile details updated successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save changes');
    } finally {
      setSubmittingProfile(false);
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    setSubmittingPassword(true);
    try {
      await API.patch(`/users/${user.userId}`, { password });
      toast.success('Password changed successfully!');
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Password update failed');
    } finally {
      setSubmittingPassword(false);
    }
  };

  const handleToggle2FA = () => {
    if (user?.twoFactorEnabled) {
      toast.info('Please contact compliance support to deactivate 2FA tokens.');
    } else {
      navigate('/setup-2fa');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-primary dark:text-white">Profile & Security Settings</h1>
        <p className="text-sm text-gray-500">Manage your contact information, security credentials, and two-factor setups.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Profile Details Panel */}
        <div className="md:col-span-2 bg-white dark:bg-gray-800 rounded-2xl border border-gray-150 dark:border-gray-700 shadow-sm p-6 space-y-6">
          <h3 className="text-sm font-semibold text-gray-850 dark:text-white flex items-center gap-2 border-b border-gray-100 dark:border-gray-700 pb-3">
            <User className="w-5 h-5 text-secondary" />
            Personal Profile details
          </h3>

          <form onSubmit={handleUpdateProfile} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-250 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none focus:border-secondary"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Registered Email</label>
              <input
                type="email"
                value={user?.email}
                disabled
                className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-650 rounded-lg bg-gray-100 dark:bg-gray-750 text-gray-400 focus:outline-none cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Contact Phone</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-250 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none focus:border-secondary"
              />
            </div>

            <button
              type="submit"
              disabled={submittingProfile}
              className="px-5 py-2.5 bg-secondary hover:bg-secondary-dark text-white font-semibold rounded-lg text-sm transition-colors shadow-sm"
            >
              {submittingProfile ? 'Saving...' : 'Save Profile Changes'}
            </button>
          </form>
        </div>

        {/* 2FA and Security sidebar panel */}
        <div className="space-y-6">
          {/* Two Factor Authentication Card */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-150 dark:border-gray-700 shadow-sm p-6 space-y-4">
            <h4 className="text-sm font-semibold text-gray-850 dark:text-white flex items-center gap-2 border-b border-gray-100 dark:border-gray-700 pb-2">
              <Shield className="w-5 h-5 text-secondary" />
              Security Shields
            </h4>
            <div className="flex justify-between items-center text-xs leading-normal">
              <div>
                <p className="font-semibold text-gray-800 dark:text-white">Authenticator 2FA</p>
                <p className="text-gray-400 mt-0.5">{user?.twoFactorEnabled ? 'Securely active' : 'Inactive / unprotected'}</p>
              </div>
              <button
                onClick={handleToggle2FA}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase transition-colors ${
                  user?.twoFactorEnabled 
                    ? 'bg-green-150 text-green-700 hover:bg-green-200' 
                    : 'bg-red-100 text-red-700 hover:bg-red-200 animate-pulse'
                }`}
              >
                {user?.twoFactorEnabled ? 'Enabled' : 'Setup'}
              </button>
            </div>
          </div>

          {/* Change Password Card */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-150 dark:border-gray-700 shadow-sm p-6 space-y-4">
            <h4 className="text-sm font-semibold text-gray-850 dark:text-white flex items-center gap-2 border-b border-gray-100 dark:border-gray-700 pb-2">
              <Lock className="w-5 h-5 text-secondary" />
              Update Password
            </h4>

            <form onSubmit={handleUpdatePassword} className="space-y-3">
              <div>
                <label className="block text-[10px] font-bold text-gray-450 mb-1">New Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs border rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-650"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-455 mb-1">Confirm New Password</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white"
                />
              </div>

              <button
                type="submit"
                disabled={submittingPassword}
                className="w-full py-2 bg-secondary hover:bg-secondary-dark text-white rounded-lg text-xs font-semibold"
              >
                {submittingPassword ? 'Saving...' : 'Update Password'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomerProfile;
