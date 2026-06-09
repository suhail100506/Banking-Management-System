import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import API from '../../services/api';
import { Shield, Key, CheckCircle, Smartphone } from 'lucide-react';

export const Setup2FA = () => {
  const navigate = useNavigate();
  const { user, updateProfileState } = useAuth();
  const [qrCode, setQrCode] = useState('');
  const [secret, setSecret] = useState('');
  const [code, setCode] = useState('');
  const [isSettingUp, setIsSettingUp] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);

  useEffect(() => {
    if (user?.twoFactorEnabled) {
      toast.info('Two-Factor Authentication is already active on your account');
      navigate('/customer/profile');
    } else {
      initiate2FA();
    }
  }, [user]);

  const initiate2FA = async () => {
    setIsSettingUp(true);
    try {
      const res = await API.post('/auth/setup-2fa', {});
      setQrCode(res.data.qrCode);
      setSecret(res.data.secret);
    } catch (err) {
      toast.error('Failed to generate 2FA key. Try again later.');
    } finally {
      setIsSettingUp(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    if (!code || code.length !== 6) {
      toast.error('Please enter a valid 6-digit code');
      return;
    }

    setIsVerifying(true);
    try {
      await API.post('/auth/verify-2fa', { code });
      toast.success('Two-factor authentication enabled successfully!');
      updateProfileState({ twoFactorEnabled: true });
      navigate('/customer/profile');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid 2FA token');
    } finally {
      setIsVerifying(false);
    }
  };

  if (isSettingUp) {
    return (
      <div className="flex items-center justify-center p-12 bg-white dark:bg-gray-800 rounded-2xl shadow-md border dark:border-gray-700">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-secondary border-t-transparent rounded-full animate-spin" />
          <span className="text-sm text-gray-500">Initiating Two-Factor Auth...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto bg-white dark:bg-gray-800 rounded-2xl border border-gray-150 dark:border-gray-700 shadow-md overflow-hidden">
      <div className="p-6 border-b border-gray-150 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 flex items-center gap-3">
        <div className="p-2 bg-secondary/15 rounded-lg text-secondary">
          <Shield className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-primary dark:text-white">Enable Two-Factor Authentication</h2>
          <p className="text-xs text-gray-500">Protect your banking transactions with an extra layer of security.</p>
        </div>
      </div>

      <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Scan section */}
        <div className="space-y-4">
          <div className="flex gap-3">
            <span className="flex items-center justify-center w-6 h-6 bg-secondary text-white font-bold text-xs rounded-full flex-shrink-0">1</span>
            <div className="text-sm text-gray-600 dark:text-gray-300 leading-normal">
              <p className="font-semibold text-gray-800 dark:text-white">Scan QR Code</p>
              <p className="mt-1">Scan this barcode using Google Authenticator, Authy, or your password manager.</p>
            </div>
          </div>

          <div className="flex justify-center p-4 bg-gray-50 dark:bg-gray-750/30 rounded-xl border border-dashed border-gray-200">
            {qrCode ? (
              <img src={qrCode} alt="2FA QR Code" className="w-44 h-44 object-contain" />
            ) : (
              <div className="w-44 h-44 flex items-center justify-center text-gray-300">
                Generating QR...
              </div>
            )}
          </div>

          <div className="p-3 bg-blue-50 dark:bg-blue-900/10 rounded-lg text-xs leading-relaxed text-gray-600 dark:text-gray-300 flex items-start gap-2">
            <Key className="w-4 h-4 text-secondary flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-primary dark:text-secondary-light">Backup Secret Key:</p>
              <code className="block mt-1 font-mono text-gray-800 dark:text-gray-200 select-all tracking-wider font-semibold">{secret}</code>
            </div>
          </div>
        </div>

        {/* Verify Section */}
        <div className="space-y-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex gap-3">
              <span className="flex items-center justify-center w-6 h-6 bg-secondary text-white font-bold text-xs rounded-full flex-shrink-0">2</span>
              <div className="text-sm text-gray-650 dark:text-gray-350 leading-normal">
                <p className="font-semibold text-gray-800 dark:text-white">Verify Setup</p>
                <p className="mt-1">Enter the 6-digit confirmation code generated by your Authenticator app.</p>
              </div>
            </div>

            <form onSubmit={handleVerify} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">Verification Code</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-gray-400">
                    <Smartphone className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    maxLength={6}
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="000000"
                    className="w-full pl-9 pr-4 py-2 text-sm border border-gray-250 dark:border-gray-650 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary tracking-widest font-mono text-center text-lg font-bold"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isVerifying}
                className="w-full py-2.5 bg-secondary hover:bg-secondary-dark text-white font-semibold rounded-lg shadow-md hover:shadow-secondary/20 transition-all duration-200 disabled:opacity-50"
              >
                {isVerifying ? 'Enabling...' : 'Verify & Enable 2FA'}
              </button>
            </form>
          </div>

          <div className="p-3 bg-gray-50 dark:bg-gray-750/30 rounded-lg text-xs leading-normal text-gray-400 space-y-1.5 border border-gray-150">
            <p className="font-semibold text-gray-500">Important Notices:</p>
            <p>1. Store your backup secret key in a password safe.</p>
            <p>2. If you lose access to your authenticator, you will have to request support to reset your 2FA profile.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Setup2FA;
