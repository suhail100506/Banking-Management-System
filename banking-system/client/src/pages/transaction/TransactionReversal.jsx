import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../../services/api';
import { formatCurrency } from '../../utils/formatCurrency';
import toast from 'react-hot-toast';
import { ArrowLeft, RefreshCw, AlertTriangle } from 'lucide-react';

export const TransactionReversal = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [txn, setTxn] = useState(null);
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchTransaction = async () => {
      try {
        const res = await API.get(`/transactions/${id}`);
        setTxn(res.data.transaction);
      } catch (err) {
        toast.error('Failed to load transaction details');
      } finally {
        setLoading(false);
      }
    };
    fetchTransaction();
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      toast.error('Please specify a reason for the reversal');
      return;
    }

    setSubmitting(true);
    try {
      await API.post(`/transactions/${id}/reversal`, { reason });
      toast.success('Transaction reversed successfully. Balances restored.');
      navigate('/transactions/history');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Reversal request failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center p-12">
        <div className="w-8 h-8 border-4 border-secondary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!txn) return <p className="text-center text-gray-500">Transaction not found.</p>;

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
          <div className="p-2.5 bg-red-100 text-danger rounded-xl animate-pulse">
            <RefreshCw className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-primary dark:text-white">Reverse Transaction</h2>
            <p className="text-xs text-gray-500">Reverse cash posting or transfers, restoring source balance.</p>
          </div>
        </div>

        {/* Warnings */}
        <div className="p-3 bg-red-50 text-danger text-xs rounded-lg flex gap-2 mb-6">
          <AlertTriangle className="w-5 h-5 flex-shrink-0" />
          <p><strong>Warning:</strong> This will create a new REVERSAL entry referencing transaction {txn.transactionId}. This does NOT edit or overwrite the original entry, adhering to append-only rules.</p>
        </div>

        {/* Original Details */}
        <div className="bg-gray-50 dark:bg-gray-750/30 p-4 rounded-xl text-xs space-y-2 mb-6 border">
          <p className="font-semibold text-gray-800 dark:text-white mb-2">Original Transaction Details:</p>
          <div className="flex justify-between">
            <span>Transaction ID:</span>
            <span className="font-mono font-semibold">{txn.transactionId}</span>
          </div>
          <div className="flex justify-between">
            <span>Type:</span>
            <span className="font-semibold">{txn.transactionType}</span>
          </div>
          <div className="flex justify-between">
            <span>Amount:</span>
            <span className="font-semibold">{formatCurrency(txn.amount)}</span>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Reason for Reversal (Required)</label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Counter deposit input keying mistake, duplicate entry, etc."
              className="w-full px-3 py-2 text-sm border border-gray-250 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 bg-danger hover:bg-red-700 text-white font-semibold rounded-lg shadow-md transition-colors"
          >
            {submitting ? 'Reversing...' : 'Submit Reversal Entry'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default TransactionReversal;
