import React, { useState } from 'react';
import { useNavigate as useNav } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import toast from 'react-hot-toast';
import API from '../../services/api';
import { Landmark, ArrowLeft, MinusCircle, CheckCircle, Printer } from 'lucide-react';
import { formatCurrency } from '../../utils/formatCurrency';

const withdrawalSchema = z.object({
  accountNumber: z.string().length(12, 'Account number must be exactly 12 digits'),
  amount: z.preprocess(val => parseFloat(val), z.number().min(1, 'Withdrawal amount must be at least ₹1')),
  description: z.string().optional()
});

export const WithdrawalPage = () => {
  const navigate = useNav();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [receipt, setReceipt] = useState(null);

  const { register, handleSubmit, formState: { errors }, reset } = useForm({
    resolver: zodResolver(withdrawalSchema)
  });

  const onSubmit = async (data) => {
    setIsSubmitting(true);
    try {
      const res = await API.post('/transactions/withdrawal', data);
      toast.success('Withdrawal processed successfully!');
      setReceipt(res.data.transaction);
      reset();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Withdrawal failed. Check balance and constraints.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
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

      {!receipt ? (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-150 dark:border-gray-700 shadow-md p-6">
          <div className="flex items-center gap-3 border-b border-gray-100 dark:border-gray-700 pb-4 mb-6">
            <div className="p-2.5 bg-red-50 dark:bg-red-955/20 text-danger rounded-xl">
              <MinusCircle className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-primary dark:text-white">Counter Cash Withdrawal</h2>
              <p className="text-xs text-gray-500">Post debit withdrawals from any customer account.</p>
            </div>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Account Number */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Source Account Number (12 digits)</label>
              <input
                type="text"
                {...register('accountNumber')}
                placeholder="000101000001"
                className="w-full px-3 py-2.5 text-sm border border-gray-250 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none"
              />
              {errors.accountNumber && <p className="mt-1 text-xs text-danger">{errors.accountNumber.message}</p>}
            </div>

            {/* Amount */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Amount to Withdraw (INR)</label>
              <input
                type="number"
                {...register('amount')}
                placeholder="5000"
                className="w-full px-3 py-2.5 text-sm border border-gray-250 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none"
              />
              {errors.amount && <p className="mt-1 text-xs text-danger">{errors.amount.message}</p>}
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Remarks / Description</label>
              <input
                type="text"
                {...register('description')}
                placeholder="Self cash withdrawal at counter"
                className="w-full px-3 py-2.5 text-sm border border-gray-250 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 bg-secondary hover:bg-secondary-dark text-white font-semibold rounded-lg shadow-md transition-colors"
            >
              {isSubmitting ? 'Posting transaction...' : 'Process Withdrawal'}
            </button>
          </form>
        </div>
      ) : (
        /* Printable Receipt Card */
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-150 dark:border-gray-700 shadow-md p-6 space-y-6">
          <div className="flex flex-col items-center border-b border-gray-100 dark:border-gray-700 pb-5">
            <CheckCircle className="w-12 h-12 text-success mb-2" />
            <h3 className="text-lg font-bold text-primary dark:text-white">Withdrawal Success</h3>
            <p className="text-xs text-gray-500 mt-1">Receipt for Cash Withdrawal</p>
          </div>

          <div className="space-y-3.5 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-400">Transaction ID:</span>
              <span className="font-mono font-semibold text-gray-800 dark:text-white">{receipt.transactionId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Amount:</span>
              <span className="font-bold text-danger">-{formatCurrency(receipt.amount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Balance After:</span>
              <span className="font-semibold">{formatCurrency(receipt.balanceAfter)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Description:</span>
              <span>{receipt.description}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Processed On:</span>
              <span>{new Date(receipt.createdAt).toLocaleString()}</span>
            </div>
          </div>

          <div className="flex gap-2 justify-end border-t border-gray-100 dark:border-gray-700 pt-5">
            <button
              onClick={() => navigate(`/transactions/${receipt._id}/receipt`)}
              className="inline-flex items-center gap-1 px-4 py-2 border rounded-lg text-xs font-semibold text-primary dark:text-white"
            >
              <Printer className="w-4 h-4" />
              Print Receipt
            </button>
            <button
              onClick={() => setReceipt(null)}
              className="px-4 py-2 bg-secondary hover:bg-secondary-dark text-white rounded-lg text-xs font-semibold"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default WithdrawalPage;
