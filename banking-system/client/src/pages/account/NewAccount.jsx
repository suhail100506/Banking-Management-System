import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import toast from 'react-hot-toast';
import API from '../../services/api';
import { Landmark, Search, User, CreditCard } from 'lucide-react';

const accountSchema = z.object({
  customerId: z.string().min(1, 'Please select a customer'),
  branchId: z.string().min(1, 'Please select a branch'),
  accountType: z.enum(['SAVINGS', 'CURRENT', 'FIXED_DEPOSIT', 'RECURRING_DEPOSIT'], {
    errorMap: () => ({ message: 'Please select an account type' })
  }),
  initialDeposit: z.preprocess(val => parseFloat(val), z.number().min(0, 'Initial deposit must be at least 0')),
  interestRate: z.preprocess(val => parseFloat(val), z.number().min(0, 'Interest rate must be at least 0')),
  nominee: z.object({
    name: z.string().min(1, 'Nominee name is required'),
    relation: z.string().min(1, 'Relation is required'),
    phone: z.string().length(10, 'Nominee phone must be 10 digits')
  })
});

export const NewAccount = () => {
  const navigate = useNavigate();
  const [branches, setBranches] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [customers, setCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm({
    resolver: zodResolver(accountSchema),
    defaultValues: {
      initialDeposit: 1000,
      interestRate: 3.5
    }
  });

  const accountType = watch('accountType');

  // Sync default interest rate based on type
  useEffect(() => {
    if (accountType === 'SAVINGS') {
      setValue('interestRate', 3.5);
    } else if (accountType === 'CURRENT') {
      setValue('interestRate', 0);
    } else if (accountType === 'FIXED_DEPOSIT') {
      setValue('interestRate', 7.0);
    } else if (accountType === 'RECURRING_DEPOSIT') {
      setValue('interestRate', 6.5);
    }
  }, [accountType, setValue]);

  useEffect(() => {
    const fetchBranches = async () => {
      try {
        const res = await API.get('/settings/branches');
        setBranches(res.data.branches || []);
      } catch (err) {
        toast.error('Failed to load branches');
      }
    };
    fetchBranches();
  }, []);

  const handleCustomerSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery) return;
    try {
      const res = await API.get(`/users?role=CUSTOMER&search=${searchQuery}`);
      setCustomers(res.data.users || []);
    } catch (err) {
      toast.error('Customer lookup failed');
    }
  };

  const selectCustomer = (cust) => {
    setSelectedCustomer(cust);
    setValue('customerId', cust._id);
    setCustomers([]);
    setSearchQuery('');
  };

  const onSubmit = async (data) => {
    // Validation KYC checks before submit
    if (['CURRENT', 'FIXED_DEPOSIT'].includes(data.accountType) && selectedCustomer?.kycStatus !== 'VERIFIED') {
      toast.error(`KYC status must be VERIFIED to open a ${data.accountType} account. Current status is: ${selectedCustomer?.kycStatus}`);
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await API.post('/accounts', data);
      toast.success(res.data.message || 'Account opened successfully!');
      navigate('/admin/accounts');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to open account');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-primary dark:text-white">Open New Account</h1>
        <p className="text-sm text-gray-500">Register a customer savings, current, or term deposit account.</p>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-150 dark:border-gray-700 shadow-md p-6">
        {/* Customer Search Section */}
        {!selectedCustomer ? (
          <div className="space-y-4 mb-6">
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500">1. Lookup Customer</label>
            <form onSubmit={handleCustomerSearch} className="flex gap-2">
              <div className="relative flex-1">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-gray-400">
                  <Search className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Enter name, email or phone to search..."
                  className="w-full pl-9 pr-4 py-2 text-sm border border-gray-250 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-850 dark:text-white focus:outline-none"
                />
              </div>
              <button type="submit" className="px-4 py-2 bg-secondary hover:bg-secondary-dark text-white rounded-lg text-sm font-semibold">
                Search
              </button>
            </form>

            {/* List lookup customers */}
            {customers.length > 0 && (
              <div className="border border-gray-150 dark:border-gray-700 rounded-xl divide-y divide-gray-100 dark:divide-gray-700 overflow-hidden bg-gray-50/50 dark:bg-gray-850/20">
                {customers.map(cust => (
                  <div 
                    key={cust._id}
                    onClick={() => selectCustomer(cust)}
                    className="flex justify-between items-center p-3 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700/50"
                  >
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-gray-400" />
                      <span className="text-sm font-semibold text-gray-800 dark:text-white">{cust.fullName}</span>
                      <span className="text-xs text-gray-400">({cust.phone})</span>
                    </div>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                      cust.kycStatus === 'VERIFIED' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-750'
                    }`}>
                      KYC: {cust.kycStatus}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="p-4 bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/30 rounded-xl flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-secondary/15 text-secondary rounded-lg">
                <User className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-gray-850 dark:text-white">{selectedCustomer.fullName}</p>
                <p className="text-xs text-gray-400">{selectedCustomer.email} • {selectedCustomer.phone}</p>
              </div>
            </div>
            <button 
              onClick={() => setSelectedCustomer(null)}
              className="text-xs font-semibold text-secondary hover:underline"
            >
              Change Customer
            </button>
          </div>
        )}

        {/* Form Details */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Account Type */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Account Type</label>
              <select
                {...register('accountType')}
                className="w-full px-3 py-2 text-sm border border-gray-250 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-850 dark:text-white focus:outline-none focus:border-secondary"
              >
                <option value="">Select Account Type</option>
                <option value="SAVINGS">Savings Account</option>
                <option value="CURRENT">Current Account</option>
                <option value="FIXED_DEPOSIT">Fixed Deposit</option>
                <option value="RECURRING_DEPOSIT">Recurring Deposit</option>
              </select>
              {errors.accountType && <p className="mt-1 text-xs text-danger">{errors.accountType.message}</p>}
            </div>

            {/* Branch Selection */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Assigned Branch</label>
              <select
                {...register('branchId')}
                className="w-full px-3 py-2 text-sm border border-gray-250 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-855 dark:text-white focus:outline-none focus:border-secondary"
              >
                <option value="">Choose local branch</option>
                {branches.map(b => (
                  <option key={b._id} value={b._id}>{b.branchName} ({b.branchCode})</option>
                ))}
              </select>
              {errors.branchId && <p className="mt-1 text-xs text-danger">{errors.branchId.message}</p>}
            </div>

            {/* Initial Deposit */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Initial Deposit Amount (INR)</label>
              <input
                type="number"
                {...register('initialDeposit')}
                placeholder="1000"
                className="w-full px-3 py-2 text-sm border border-gray-250 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none focus:border-secondary"
              />
              {errors.initialDeposit && <p className="mt-1 text-xs text-danger">{errors.initialDeposit.message}</p>}
            </div>

            {/* Interest Rate */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Interest Rate (%)</label>
              <input
                type="number"
                step="0.01"
                {...register('interestRate')}
                className="w-full px-3 py-2 text-sm border border-gray-250 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none focus:border-secondary"
              />
              {errors.interestRate && <p className="mt-1 text-xs text-danger">{errors.interestRate.message}</p>}
            </div>
          </div>

          {/* Nominee details */}
          <div className="border-t border-gray-150 dark:border-gray-700 pt-5 space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
              <CreditCard className="w-4 h-4" />
              2. Nominee Registration
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-gray-450 mb-1">Nominee Full Name</label>
                <input
                  type="text"
                  {...register('nominee.name')}
                  placeholder="Nominee name"
                  className="w-full px-3 py-1.5 text-xs border border-gray-200 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none focus:border-secondary"
                />
                {errors.nominee?.name && <p className="mt-1 text-[10px] text-danger">{errors.nominee.name.message}</p>}
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-450 mb-1">Relationship</label>
                <input
                  type="text"
                  {...register('nominee.relation')}
                  placeholder="Spouse, Child, Parent"
                  className="w-full px-3 py-1.5 text-xs border border-gray-200 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none focus:border-secondary"
                />
                {errors.nominee?.relation && <p className="mt-1 text-[10px] text-danger">{errors.nominee.relation.message}</p>}
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-450 mb-1">Contact Phone</label>
                <input
                  type="text"
                  {...register('nominee.phone')}
                  placeholder="10-digit mobile"
                  className="w-full px-3 py-1.5 text-xs border border-gray-200 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none focus:border-secondary"
                />
                {errors.nominee?.phone && <p className="mt-1 text-[10px] text-danger">{errors.nominee.phone.message}</p>}
              </div>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isSubmitting || !selectedCustomer}
            className="w-full py-3 bg-secondary hover:bg-secondary-dark text-white font-semibold rounded-lg shadow-md disabled:opacity-50 transition-colors"
          >
            {isSubmitting ? 'Opening Account...' : 'Open Account'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default NewAccount;
