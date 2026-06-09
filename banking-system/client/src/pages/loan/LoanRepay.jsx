import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import toast from 'react-hot-toast';
import API from '../../services/api';
import { formatCurrency } from '../../utils/formatCurrency';
import { Landmark, ArrowLeft, Coins } from 'lucide-react';

const repaySchema = z.object({
  amount: z.preprocess(val => parseFloat(val), z.number().min(1, 'Payment amount must be at least ₹1'))
});

export const LoanRepay = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loan, setLoan] = useState(null);
  const [account, setAccount] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register, handleSubmit, setValue, formState: { errors } } = useForm({
    resolver: zodResolver(repaySchema)
  });

  useEffect(() => {
    const fetchLoanData = async () => {
      try {
        const loanRes = await API.get(`/loans/${id}`);
        setLoan(loanRes.data.loan);
        setValue('amount', loanRes.data.loan.emiAmount);

        // Fetch linked account balance
        const accRes = await API.get(`/accounts/${loanRes.data.loan.accountId._id}`);
        setAccount(accRes.data.account);
      } catch (err) {
        toast.error('Failed to load loan payment data');
      }
    };
    fetchLoanData();
  }, [id, setValue]);

  const onSubmit = async (data) => {
    if (account && account.balance < data.amount) {
      toast.error('Insufficient funds in the linked account to complete this repayment');
      return;
    }

    setIsSubmitting(true);
    try {
      await API.post(`/loans/${id}/repay`, { amount: data.amount });
      toast.success('Repayment processed successfully!');
      navigate(`/loans/${id}/status`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Repayment failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!loan) {
    return (
      <div className="flex justify-center p-12">
        <div className="w-8 h-8 border-4 border-secondary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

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

      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-150 dark:border-gray-700 shadow-md p-6">
        <div className="flex items-center gap-3 border-b border-gray-100 dark:border-gray-700 pb-4 mb-6">
          <div className="p-2.5 bg-green-50 dark:bg-green-955/20 text-success rounded-xl">
            <Coins className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-primary dark:text-white">Pay Loan EMI</h2>
            <p className="text-xs text-gray-500">Pay monthly installments for loan ID: {loan.loanId}.</p>
          </div>
        </div>

        {/* Ledger account */}
        {account && (
          <div className="p-4 bg-gray-50 dark:bg-gray-750/30 rounded-xl mb-6 text-xs flex justify-between items-center border">
            <div>
              <p className="font-semibold text-gray-800 dark:text-white">Linked Payment Account</p>
              <p className="text-gray-400 font-mono mt-0.5">{account.accountNumber} ({account.accountType})</p>
            </div>
            <div className="text-right">
              <p className="text-gray-450">Available balance:</p>
              <p className="font-bold text-gray-850 dark:text-secondary-light">{formatCurrency(account.balance)}</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {/* Amount */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Payment Amount (INR)</label>
            <input
              type="number"
              step="0.01"
              {...register('amount')}
              className="w-full px-3 py-2.5 text-sm border border-gray-250 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none focus:border-secondary"
            />
            {errors.amount && <p className="mt-1 text-xs text-danger">{errors.amount.message}</p>}
            <p className="text-[10px] text-gray-400 mt-1.5">Defaults to your monthly EMI installment size: {formatCurrency(loan.emiAmount)}</p>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 bg-secondary hover:bg-secondary-dark text-white font-semibold rounded-lg shadow-md transition-colors"
          >
            {isSubmitting ? 'Processing payment...' : 'Confirm Repayment'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default LoanRepay;
