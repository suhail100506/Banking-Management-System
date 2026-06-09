import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import API from '../../services/api';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Shield, Lock, Eye, EyeOff, Smartphone, Trash2 } from 'lucide-react';

export const SecuritySettings = () => {
  const navigate = useNavigate();
  const { user, updateProfileState } = useAuth();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submittingPassword, setSubmittingPassword] = useState(false);

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    if (!password || password !== confirmPassword) {
      toast.error('Passwords must match and cannot be empty');
      return;
    }

    setSubmittingPassword(true);
    try {
      await API.patch(`/users/${user.userId}`, { password });
      toast.success('Password updated successfully!');
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      toast.error('Failed to update password');
    } finally {
      setSubmittingPassword(false);
    }
  };

  const handleToggle2FA = () => {
    if (user?.twoFactorEnabled) {
      toast.info('Two-Factor authentication is already active on this profile.');
    } else {
      navigate('/setup-2fa');
    }
  };

  const sessions = [
    { id: '1', device: 'Chrome Browser (Windows 11)', ip: '192.168.1.10', location: 'Mumbai, India', status: 'Active Session' },
    { id: '2', device: 'Safari Browser (Apple iPhone)', ip: '192.168.1.102', location: 'Mumbai, India', status: 'Active Session' }
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Back */}
      <div>
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-850 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
      </div>

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-primary dark:text-white flex items-center gap-2">
          <Shield className="w-6 h-6 text-secondary" />
          Security Credentials Console
        </h1>
        <p className="text-sm text-gray-500">Manage encryption keys, active sessions, and multi-factor authorizations.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Passwords / Toggles */}
        <div className="md:col-span-2 space-y-6">
          {/* Password Card */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-150 dark:border-gray-700 shadow-sm p-6 space-y-4">
            <h3 className="text-sm font-semibold text-gray-805 dark:text-white flex items-center gap-2 border-b pb-2">
              <Lock className="w-5 h-5 text-secondary" />
              Update Account Password
            </h3>

            <form onSubmit={handleUpdatePassword} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">New Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-250 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-650"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">Confirm New Password</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-250 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submittingPassword}
                className="px-5 py-2 bg-secondary hover:bg-secondary-dark text-white font-semibold rounded-lg text-xs transition-colors shadow-sm"
              >
                {submittingPassword ? 'Saving...' : 'Update Password'}
              </button>
            </form>
          </div>

          {/* Active Sessions List */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-150 dark:border-gray-700 shadow-sm p-6 space-y-4">
            <h3 className="text-sm font-semibold text-gray-805 dark:text-white flex items-center gap-2 border-b pb-2">
              <Smartphone className="w-5 h-5 text-secondary" />
              Active Login Sessions
            </h3>

            <div className="divide-y divide-gray-100 dark:divide-gray-700 text-xs">
              {sessions.map((sess) => (
                <div key={sess.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="font-semibold text-gray-800 dark:text-white">{sess.device}</p>
                    <p className="text-gray-400 mt-0.5">{sess.ip} • {sess.location}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-success font-semibold">{sess.status}</span>
                    <button onClick={() => toast.success('Terminated other login session')} className="p-1.5 text-gray-400 hover:text-danger rounded-lg hover:bg-gray-50">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 2FA Sidebar Info */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-150 dark:border-gray-700 shadow-sm p-6 space-y-4 h-fit">
          <h4 className="text-sm font-semibold text-gray-805 dark:text-white border-b pb-2">Authenticator 2FA</h4>
          <p className="text-xs text-gray-500 leading-relaxed">Two-Factor Authentication adds an extra layer of protection by requiring a 6-digit verification code to log in or authorize wire transfers.</p>
          <div className="pt-2">
            <button
              onClick={handleToggle2FA}
              className={`w-full py-2.5 rounded-lg text-xs font-semibold uppercase transition-colors text-center ${
                user?.twoFactorEnabled 
                  ? 'bg-green-150 text-green-700 border border-green-200 cursor-default' 
                  : 'bg-secondary text-white hover:bg-secondary-dark shadow-md hover:shadow-secondary/20'
              }`}
            >
              {user?.twoFactorEnabled ? '2FA Protection Enabled' : 'Enable Authenticator 2FA'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SecuritySettings;
