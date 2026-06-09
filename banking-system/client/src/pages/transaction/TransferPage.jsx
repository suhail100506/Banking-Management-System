import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import toast from 'react-hot-toast';
import API from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { Landmark, ArrowLeft, ArrowLeftRight, CheckCircle, Printer } from 'lucide-react';
import { formatCurrency } from '../../utils/formatCurrency';

const transferSchema = z.object({
  fromAccountNumber: z.string().length(12, 'Source account number must be 12 digits'),
  toAccountNumber: z.string().length(12, 'Destination account number must be 12 digits'),
  amount: z.preprocess(val => parseFloat(val), z.number().min(1, 'Transfer amount must be at least ₹1')),
  description: z.string().optional()
}).refine(data => data.fromAccountNumber !== data.toAccountNumber, {
  message: "Source and destination accounts cannot be the same",
  path: ["toAccountNumber"]
});

export const TransferPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [ownAccounts, setOwnAccounts] = useState([]);
  const [fee, setFee] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [receipt, setReceipt] = useState(null);

  const { register, handleSubmit, setValue, watch, formState: { errors }, reset } = useForm({
    resolver: zodResolver(transferSchema)
  });

  const fromAccNumber = watch('fromAccountNumber');
  const transferAmt = watch('amount') || 0;

  // Load data
  useEffect(() => {
    const fetchTransferData = async () => {
      try {
        // Fetch fee config
        const feeRes = await API.get('/settings/fees');
        const transferFee = feeRes.data.fees?.find(f => f.feeType === 'TRANSFER_FEE')?.amount || 0;
        setFee(transferFee);

        if (user.role === 'CUSTOMER') {
          const accRes = await API.get('/accounts/my');
          setOwnAccounts(accRes.data.accounts || []);
          if (accRes.data.accounts?.length > 0) {
            setValue('fromAccountNumber', accRes.data.accounts[0].accountNumber);
          }
        }
      } catch (err) {
        // ignore
      }
    };
    fetchTransferData();
  }, [user, setValue]);

  // Find balance of selected source account (for live check)
  const sourceAccountObj = ownAccounts.find(a => a.accountNumber === fromAccNumber);
  const availableBal = sourceAccountObj ? sourceAccountObj.balance : 0;
  const isOverdrawn = user.role === 'CUSTOMER' && (parseFloat(transferAmt) + fee) > availableBal;

  const onSubmit = async (data) => {
    if (isOverdrawn) {
      toast.error('Overdraft rejected: Insufficient funds in this account to cover the transfer and fee.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await API.post('/transactions/transfer', data);
      toast.success('Funds transferred successfully!');
      setReceipt(res.data.debitTransaction);
      reset();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Transfer failed');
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
            <div className="p-2.5 bg-blue-50 dark:bg-blue-955/20 text-secondary rounded-xl">
              <ArrowLeftRight className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-primary dark:text-white">Fund Transfer</h2>
              <p className="text-xs text-gray-500">Instantly transfer money to another account.</p>
            </div>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* From Account */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Source (From) Account</label>
              {user.role === 'CUSTOMER' ? (
                <select
                  {...register('fromAccountNumber')}
                  className="w-full px-3 py-2.5 text-sm border border-gray-250 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-850 dark:text-white focus:outline-none"
                >
                  {ownAccounts.map(a => (
                    <option key={a._id} value={a.accountNumber}>
                      {a.accountType} - {a.accountNumber} (Bal: {formatCurrency(a.balance)})
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  {...register('fromAccountNumber')}
                  placeholder="Enter 12-digit source account number"
                  className="w-full px-3 py-2.5 text-sm border border-gray-250 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none"
                />
              )}
              {errors.fromAccountNumber && <p className="mt-1 text-xs text-danger">{errors.fromAccountNumber.message}</p>}
            </div>

            {/* To Account */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Destination (To) Account Number</label>
              <input
                type="text"
                {...register('toAccountNumber')}
                placeholder="Enter 12-digit beneficiary account number"
                className="w-full px-3 py-2.5 text-sm border border-gray-250 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none"
              />
              {errors.toAccountNumber && <p className="mt-1 text-xs text-danger">{errors.toAccountNumber.message}</p>}
            </div>

            {/* Amount */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Transfer Amount (INR)</label>
              <input
                type="number"
                {...register('amount')}
                placeholder="1000"
                className="w-full px-3 py-2.5 text-sm border border-gray-250 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none"
              />
              {errors.amount && <p className="mt-1 text-xs text-danger">{errors.amount.message}</p>}

              {/* Fee notice */}
              <div className="mt-3 flex justify-between p-3 bg-gray-50 dark:bg-gray-750/30 rounded-lg text-xs leading-normal">
                <div className="space-y-1 text-gray-500">
                  <p>Processing Fee:</p>
                  <p>Total Debit:</p>
                </div>
                <div className="space-y-1 text-right text-gray-750 dark:text-gray-200 font-semibold">
                  <p>{formatCurrency(fee)}</p>
                  <p>{formatCurrency(parseFloat(transferAmt || 0) + fee)}</p>
                </div>
              </div>
              
              {isOverdrawn && (
                <p className="mt-2 text-xs text-danger font-semibold">Insufficient funds (exceeds balance + fee)</p>
              )}
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Remarks / Description</label>
              <input
                type="text"
                {...register('description')}
                placeholder="Family support / business bill payment"
                className="w-full px-3 py-2.5 text-sm border border-gray-250 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting || isOverdrawn}
              className="w-full py-3 bg-secondary hover:bg-secondary-dark text-white font-semibold rounded-lg shadow-md transition-colors"
            >
              {isSubmitting ? 'Transferring funds...' : 'Initiate Transfer'}
            </button>
          </form>
        </div>
      ) : (
        /* Printable Receipt Card */
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-150 dark:border-gray-700 shadow-md p-6 space-y-6">
          <div className="flex flex-col items-center border-b border-gray-100 dark:border-gray-700 pb-5">
            <CheckCircle className="w-12 h-12 text-success mb-2" />
            <h3 className="text-lg font-bold text-primary dark:text-white font-sans">Transfer Sent</h3>
            <p className="text-xs text-gray-500 mt-1">Receipt for Fund Transfer</p>
          </div>

          <div className="space-y-3.5 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-400">Transaction ID:</span>
              <span className="font-mono font-semibold text-gray-800 dark:text-white">{receipt.transactionId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Amount Sent:</span>
              <span className="font-bold text-gray-800 dark:text-white">{formatCurrency(receipt.amount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Status:</span>
              <span className="font-semibold text-success">{receipt.status}</span>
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

export default TransferPage;
