import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import toast from 'react-hot-toast';
import API from '../../services/api';
import { Landmark, Lock, Eye, EyeOff, CheckCircle } from 'lucide-react';
import { passwordRegex, getPasswordStrength } from '../../utils/validators';

const resetSchema = z.object({
  newPassword: z.string().regex(passwordRegex, 'Password does not meet the complexity requirements'),
  confirmPassword: z.string()
}).refine(data => data.newPassword === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"]
});

export const ResetPassword = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [strength, setStrength] = useState(0);

  const state = location.state || {};
  const { userId } = state;

  const { register, handleSubmit, watch, formState: { errors } } = useForm({
    resolver: zodResolver(resetSchema)
  });

  const newPasswordValue = watch('newPassword', '');

  // Calculate password strength dynamically
  React.useEffect(() => {
    setStrength(getPasswordStrength(newPasswordValue));
  }, [newPasswordValue]);

  const onSubmit = async (data) => {
    if (!userId) {
      toast.error('Session expired. Please request a new OTP.');
      navigate('/login');
      return;
    }
    
    setIsSubmitting(true);
    try {
      await API.post('/auth/reset-password', {
        userId,
        newPassword: data.newPassword,
        confirmPassword: data.confirmPassword
      });
      toast.success('Password changed successfully! Please login.');
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reset password');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStrengthLabel = () => {
    switch (strength) {
      case 0: return { label: 'None', color: 'bg-gray-200' };
      case 1: return { label: 'Weak', color: 'bg-red-500' };
      case 2: return { label: 'Fair', color: 'bg-orange-500' };
      case 3: return { label: 'Good', color: 'bg-yellow-500' };
      case 4: return { label: 'Strong', color: 'bg-green-500' };
      case 5: return { label: 'Very Strong', color: 'bg-green-600' };
      default: return { label: 'None', color: 'bg-gray-200' };
    }
  };

  const strDetails = getStrengthLabel();

  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-4 bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100">
      <div className="w-full max-w-md p-8 bg-white dark:bg-gray-800 rounded-2xl border border-gray-150 dark:border-gray-700 shadow-xl">
        <div className="flex flex-col items-center mb-8">
          <div className="p-3 bg-secondary/10 dark:bg-secondary/20 rounded-2xl text-secondary mb-3">
            <Landmark className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-primary dark:text-white">New Password</h2>
          <p className="text-sm text-gray-500 mt-1 text-center">Set your new account password below.</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* New Password */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">New Password</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-gray-400">
                <Lock className="w-4 h-4" />
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                {...register('newPassword')}
                className="w-full pl-9 pr-10 py-2.5 text-sm border border-gray-250 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
                placeholder="New password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            
            {/* Strength meter bar */}
            {newPasswordValue && (
              <div className="mt-2.5">
                <div className="flex justify-between items-center mb-1 text-xs">
                  <span className="text-gray-500">Strength:</span>
                  <span className="font-semibold">{strDetails.label}</span>
                </div>
                <div className="w-full h-1.5 bg-gray-150 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div className={`h-full ${strDetails.color} transition-all duration-300`} style={{ width: `${(strength / 5) * 100}%` }} />
                </div>
              </div>
            )}
            {errors.newPassword && <p className="mt-1.5 text-xs text-danger leading-normal">{errors.newPassword.message}</p>}
          </div>

          {/* Confirm Password */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">Confirm Password</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-gray-400">
                <Lock className="w-4 h-4" />
              </span>
              <input
                type="password"
                {...register('confirmPassword')}
                className="w-full pl-9 pr-4 py-2.5 text-sm border border-gray-250 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
                placeholder="Confirm new password"
              />
            </div>
            {errors.confirmPassword && <p className="mt-1 text-xs text-danger">{errors.confirmPassword.message}</p>}
          </div>

          {/* Guidelines */}
          <div className="p-3 bg-gray-50 dark:bg-gray-750/30 rounded-lg space-y-1.5 text-xs text-gray-500 leading-normal">
            <p className="font-semibold text-gray-700 dark:text-gray-300">Password Requirements:</p>
            <div className="flex items-center gap-1.5">
              <CheckCircle className={`w-3.5 h-3.5 ${newPasswordValue.length >= 8 ? 'text-success' : 'text-gray-300'}`} />
              <span>At least 8 characters long</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle className={`w-3.5 h-3.5 ${/[A-Z]/.test(newPasswordValue) && /[a-z]/.test(newPasswordValue) ? 'text-success' : 'text-gray-300'}`} />
              <span>Uppercase & lowercase letters</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle className={`w-3.5 h-3.5 ${/\d/.test(newPasswordValue) ? 'text-success' : 'text-gray-300'}`} />
              <span>At least one numeric digit</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle className={`w-3.5 h-3.5 ${/[@$!%*?&]/.test(newPasswordValue) ? 'text-success' : 'text-gray-300'}`} />
              <span>At least one special character</span>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 bg-secondary hover:bg-secondary-dark text-white font-semibold rounded-lg shadow-lg hover:shadow-secondary/20 transition-all duration-200 disabled:opacity-50 mt-4"
          >
            {isSubmitting ? 'Resetting Password...' : 'Reset Password'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ResetPassword;
