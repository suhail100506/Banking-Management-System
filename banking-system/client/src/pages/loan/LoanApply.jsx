import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import toast from 'react-hot-toast';
import API from '../../services/api';
import { Landmark, ArrowLeft, Coins, Calculator } from 'lucide-react';
import { formatCurrency } from '../../utils/formatCurrency';

const loanApplySchema = z.object({
  accountId: z.string().min(1, 'Please select a linked account'),
  loanType: z.enum(['PERSONAL', 'HOME', 'VEHICLE', 'EDUCATION', 'GOLD'], {
    errorMap: () => ({ message: 'Please select a loan type' })
  }),
  principalAmount: z.preprocess(val => parseFloat(val), z.number().min(1000, 'Principal amount must be at least ₹1,000')),
  interestRate: z.preprocess(val => parseFloat(val), z.number().min(1, 'Interest rate must be at least 1%')),
  tenureMonths: z.preprocess(val => parseInt(val, 10), z.number().min(3, 'Tenure must be at least 3 months')),
  remarks: z.string().optional()
});

export const LoanApply = () => {
  const navigate = useNavigate();
  const [ownAccounts, setOwnAccounts] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [emiVal, setEmiVal] = useState(0);

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm({
    resolver: zodResolver(loanApplySchema),
    defaultValues: {
      interestRate: 9.5,
      tenureMonths: 12,
      principalAmount: 50000
    }
  });

  const principal = watch('principalAmount');
  const rate = watch('interestRate');
  const tenure = watch('tenureMonths');
  const loanType = watch('loanType');

  // Load account selector
  useEffect(() => {
    const fetchAccounts = async () => {
      try {
        const res = await API.get('/accounts/my');
        setOwnAccounts(res.data.accounts || []);
        if (res.data.accounts?.length > 0) {
          setValue('accountId', res.data.accounts[0]._id);
        }
      } catch (err) {
        // ignore
      }
    };
    fetchAccounts();
  }, [setValue]);

  // Sync default interest rates based on loanType selection
  useEffect(() => {
    if (loanType === 'PERSONAL') setValue('interestRate', 11.5);
    else if (loanType === 'HOME') setValue('interestRate', 8.2);
    else if (loanType === 'VEHICLE') setValue('interestRate', 8.8);
    else if (loanType === 'EDUCATION') setValue('interestRate', 9.0);
    else if (loanType === 'GOLD') setValue('interestRate', 7.5);
  }, [loanType, setValue]);

  // Real-time EMI Calculator
  useEffect(() => {
    const P = parseFloat(principal) || 0;
    const r = (parseFloat(rate) || 0) / 12 / 100;
    const n = parseInt(tenure, 10) || 0;

    if (P > 0 && n > 0) {
      if (r === 0) {
        setEmiVal(P / n);
      } else {
        const emi = (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
        setEmiVal(emi);
      }
    } else {
      setEmiVal(0);
    }
  }, [principal, rate, tenure]);

  const onSubmit = async (data) => {
    setIsSubmitting(true);
    try {
      const res = await API.post('/loans/apply', data);
      toast.success('Loan application submitted successfully!');
      navigate(`/loans/${res.data.loan._id}/status`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Loan application failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Back */}
      <div>
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-800 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form panel */}
        <div className="lg:col-span-2 bg-white dark:bg-gray-800 rounded-2xl border border-gray-150 dark:border-gray-700 shadow-md p-6">
          <div className="flex items-center gap-3 border-b border-gray-100 dark:border-gray-700 pb-4 mb-6">
            <div className="p-2.5 bg-green-50 dark:bg-green-955/20 text-success rounded-xl">
              <Coins className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-primary dark:text-white">Apply for a Loan</h2>
              <p className="text-xs text-gray-500">Submit an application for quick processing.</p>
            </div>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Account Selector */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Disbursement Account</label>
              <select
                {...register('accountId')}
                className="w-full px-3 py-2.5 text-sm border border-gray-250 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-850 dark:text-white focus:outline-none"
              >
                {ownAccounts.map(a => (
                  <option key={a._id} value={a._id}>
                    {a.accountType} - {a.accountNumber}
                  </option>
                ))}
              </select>
              {errors.accountId && <p className="mt-1 text-xs text-danger">{errors.accountId.message}</p>}
            </div>

            {/* Loan Type */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Loan Type</label>
              <select
                {...register('loanType')}
                className="w-full px-3 py-2.5 text-sm border border-gray-250 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-850 dark:text-white focus:outline-none"
              >
                <option value="">Select Loan Type</option>
                <option value="PERSONAL">Personal Loan</option>
                <option value="HOME">Home Loan</option>
                <option value="VEHICLE">Vehicle Loan</option>
                <option value="EDUCATION">Education Loan</option>
                <option value="GOLD">Gold Loan</option>
              </select>
              {errors.loanType && <p className="mt-1 text-xs text-danger">{errors.loanType.message}</p>}
            </div>

            {/* Principal */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Principal Amount (INR)</label>
              <input
                type="number"
                {...register('principalAmount')}
                className="w-full px-3 py-2.5 text-sm border border-gray-250 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none"
              />
              {errors.principalAmount && <p className="mt-1 text-xs text-danger">{errors.principalAmount.message}</p>}
            </div>

            {/* Tenure */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Tenure (Months)</label>
              <input
                type="number"
                {...register('tenureMonths')}
                className="w-full px-3 py-2.5 text-sm border border-gray-250 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none"
              />
              {errors.tenureMonths && <p className="mt-1 text-xs text-danger">{errors.tenureMonths.message}</p>}
            </div>

            {/* Purpose */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Remarks / Purpose</label>
              <input
                type="text"
                {...register('remarks')}
                placeholder="Describe why you need this loan"
                className="w-full px-3 py-2.5 text-sm border border-gray-250 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 bg-secondary hover:bg-secondary-dark text-white font-semibold rounded-lg shadow-md transition-colors"
            >
              {isSubmitting ? 'Submitting Application...' : 'Submit Application'}
            </button>
          </form>
        </div>

        {/* Live Calculator Widget */}
        <div className="p-6 bg-gradient-to-br from-primary to-primary-light text-white rounded-2xl shadow-md h-80 flex flex-col justify-between">
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-secondary-light" />
            <h4 className="font-bold text-sm">Live EMI Calculator</h4>
          </div>

          <div className="my-auto space-y-4">
            <div>
              <span className="text-[10px] text-gray-300 uppercase font-semibold">Monthly EMI</span>
              <p className="text-3xl font-extrabold text-secondary-light mt-0.5">{formatCurrency(emiVal)}</p>
            </div>

            <div className="space-y-1.5 text-xs text-gray-300">
              <div className="flex justify-between">
                <span>Principal:</span>
                <span className="font-semibold text-white">{formatCurrency(parseFloat(principal) || 0)}</span>
              </div>
              <div className="flex justify-between">
                <span>Interest Rate:</span>
                <span className="font-semibold text-white">{rate || 0}% p.a.</span>
              </div>
              <div className="flex justify-between">
                <span>Tenure:</span>
                <span className="font-semibold text-white">{tenure || 0} months</span>
              </div>
            </div>
          </div>

          <p className="text-[9px] text-gray-400 leading-normal">
            * This calculation is simulated. Final interest rates and EMIs are subject to credit score evaluations.
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoanApply;
