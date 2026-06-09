import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import API from '../../services/api';
import { Landmark, ArrowLeft, RefreshCw } from 'lucide-react';

export const VerifyOTP = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { verifyOTPLogin } = useAuth();
  
  const state = location.state || {};
  const { userId, email, purpose } = state;

  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [countdown, setCountdown] = useState(60);
  const [isVerifying, setIsVerifying] = useState(false);
  const inputRefs = useRef([]);

  // Verify route security
  useEffect(() => {
    if (!purpose) {
      toast.error('Session expired or invalid navigation');
      navigate('/login');
    }
  }, [purpose, navigate]);

  // Countdown timer
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  // Auto-focus first input box
  useEffect(() => {
    if (inputRefs.current[0]) {
      inputRefs.current[0].focus();
    }
  }, []);

  const handleChange = (value, idx) => {
    if (isNaN(value)) return; // numbers only
    const newOtp = [...otp];
    newOtp[idx] = value.substring(value.length - 1);
    setOtp(newOtp);

    // Auto-focus next box
    if (value && idx < 5 && inputRefs.current[idx + 1]) {
      inputRefs.current[idx + 1].focus();
    }

    // Auto-submit if 6 digits are complete
    const combined = newOtp.join('');
    if (combined.length === 6) {
      submitOTP(combined);
    }
  };

  const handleKeyDown = (e, idx) => {
    if (e.key === 'Backspace' && !otp[idx] && idx > 0 && inputRefs.current[idx - 1]) {
      // Auto-focus previous box
      const newOtp = [...otp];
      newOtp[idx - 1] = '';
      setOtp(newOtp);
      inputRefs.current[idx - 1].focus();
    }
  };

  const submitOTP = async (combinedOtp) => {
    setIsVerifying(true);
    try {
      if (purpose === 'PASSWORD_RESET') {
        // Just verify, let reset-password handle final submit
        const res = await API.post('/auth/verify-otp', { userId, otp: combinedOtp, purpose });
        toast.success('OTP verified! Please set your new password.');
        navigate('/reset-password', { state: { userId, resetToken: res.data.token } });
      } else {
        // Complete login / verification
        const res = await verifyOTPLogin(userId, combinedOtp, purpose);
        toast.success('Verification successful!');
        const role = res.user.role;
        if (role === 'SUPER_ADMIN' || role === 'BANK_ADMIN') {
          navigate('/admin/dashboard');
        } else if (role === 'TELLER') {
          navigate('/teller/dashboard');
        } else if (role === 'AUDITOR') {
          navigate('/auditor/dashboard');
        } else {
          navigate('/customer/dashboard');
        }
      }
    } catch (err) {
      toast.error(err.message || err || 'OTP Verification failed');
      setOtp(['', '', '', '', '', '']);
      if (inputRefs.current[0]) inputRefs.current[0].focus();
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    setCountdown(60);
    try {
      if (purpose === 'PASSWORD_RESET') {
        await API.post('/auth/forgot-password', { email });
      } else if (purpose === 'EMAIL_VERIFY') {
        // resend register verification
        toast.success('Registration code resent!');
      } else if (purpose === 'LOGIN_2FA') {
        await API.post('/auth/login', { email, resend2fa: true });
      }
      toast.success('A new OTP has been dispatched to your email.');
    } catch (e) {
      toast.error('Resend failed. Please try again.');
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-4 bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100">
      <div className="w-full max-w-md p-8 bg-white dark:bg-gray-800 rounded-2xl border border-gray-150 dark:border-gray-700 shadow-xl">
        <div className="flex flex-col items-center mb-8">
          <div className="p-3 bg-secondary/10 dark:bg-secondary/20 rounded-2xl text-secondary mb-3">
            <Landmark className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-primary dark:text-white">Verify Code</h2>
          <p className="text-sm text-gray-500 mt-1 text-center">
            Enter the 6-digit OTP code sent to your registered email address.
          </p>
        </div>

        <div className="space-y-6">
          {/* Digit segmented inputs */}
          <div className="flex justify-between gap-2">
            {otp.map((digit, idx) => (
              <input
                key={idx}
                type="text"
                maxLength={1}
                value={digit}
                ref={(el) => (inputRefs.current[idx] = el)}
                onChange={(e) => handleChange(e.target.value, idx)}
                onKeyDown={(e) => handleKeyDown(e, idx)}
                className="w-12 h-12 text-center text-xl font-bold border border-gray-250 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-750 text-gray-800 dark:text-white focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary focus:bg-white"
              />
            ))}
          </div>

          {/* Verification Status */}
          {isVerifying && (
            <p className="text-center text-xs text-gray-400 animate-pulse">Verifying code...</p>
          )}

          {/* Resend actions */}
          <div className="flex flex-col items-center gap-3 mt-6">
            {countdown > 0 ? (
              <p className="text-xs text-gray-500">
                Resend code in <span className="font-semibold text-secondary">{countdown}s</span>
              </p>
            ) : (
              <button
                onClick={handleResend}
                className="inline-flex items-center gap-1 text-xs font-semibold text-secondary hover:text-secondary-dark transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Resend OTP Code
              </button>
            )}
            
            <button
              onClick={() => navigate('/login')}
              className="inline-flex items-center gap-2 text-xs font-semibold text-gray-400 hover:text-gray-600 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Cancel and back
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VerifyOTP;
