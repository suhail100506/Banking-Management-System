import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import toast from 'react-hot-toast';
import API from '../../services/api';
import { Landmark, Mail, ArrowLeft } from 'lucide-react';

const forgotSchema = z.object({
  email: z.string().email('Please enter a valid email address')
});

export const ForgotPassword = () => {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(forgotSchema)
  });

  const onSubmit = async (data) => {
    setIsSubmitting(true);
    try {
      const res = await API.post('/auth/forgot-password', data);
      toast.success(res.data.message || 'OTP code sent successfully!');
      navigate('/verify-otp', { state: { email: data.email, userId: res.data.userId, purpose: 'PASSWORD_RESET' } });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit recovery request');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-4 bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100">
      <div className="w-full max-w-md p-8 bg-white dark:bg-gray-800 rounded-2xl border border-gray-150 dark:border-gray-700 shadow-xl">
        <div className="flex flex-col items-center mb-8">
          <div className="p-3 bg-secondary/10 dark:bg-secondary/20 rounded-2xl text-secondary mb-3">
            <Landmark className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-primary dark:text-white font-sans">Recover Password</h2>
          <p className="text-sm text-gray-500 mt-1 text-center">We will send you a 6-digit OTP code to verify ownership.</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {/* Email */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Email Address</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-gray-400">
                <Mail className="w-4 h-4" />
              </span>
              <input
                type="email"
                {...register('email')}
                className="w-full pl-9 pr-4 py-2.5 text-sm border border-gray-250 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
                placeholder="you@bank.com"
              />
            </div>
            {errors.email && <p className="mt-1 text-xs text-danger">{errors.email.message}</p>}
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 bg-secondary hover:bg-secondary-dark text-white font-semibold rounded-lg shadow-lg hover:shadow-secondary/20 transition-all duration-200 disabled:opacity-50"
          >
            {isSubmitting ? 'Requesting OTP...' : 'Send Recovery OTP'}
          </button>
        </form>

        <div className="mt-6 flex justify-center">
          <Link to="/login" className="inline-flex items-center gap-2 text-sm font-semibold text-secondary hover:text-secondary-dark transition-colors">
            <ArrowLeft className="w-4 h-4" />
            Back to login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
