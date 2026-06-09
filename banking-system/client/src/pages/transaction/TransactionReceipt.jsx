import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../../services/api';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';
import Badge from '../../components/Badge';
import toast from 'react-hot-toast';
import { ArrowLeft, Printer, Download, CheckCircle, Landmark } from 'lucide-react';

export const TransactionReceipt = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [txn, setTxn] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTransaction = async () => {
      try {
        const res = await API.get(`/transactions/${id}`);
        setTxn(res.data.transaction);
      } catch (err) {
        toast.error('Failed to load transaction receipt');
      } finally {
        setLoading(false);
      }
    };
    fetchTransaction();
  }, [id]);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = () => {
    const url = `http://localhost:5000/api/transactions/${id}/receipt`;
    window.open(url, '_blank');
    toast.success('Downloading PDF receipt...');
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
    <div className="max-w-xl mx-auto space-y-6">
      {/* Back */}
      <div className="print:hidden">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-800 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
      </div>

      {/* Receipt card */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-150 dark:border-gray-700 shadow-md p-8 space-y-6 print:border-none print:shadow-none print:p-0">
        <div className="flex flex-col items-center border-b border-gray-100 dark:border-gray-700 pb-5 text-center">
          <CheckCircle className="w-12 h-12 text-success mb-2" />
          <h2 className="text-xl font-bold text-primary dark:text-white">Apex Global Bank</h2>
          <p className="text-xs text-gray-400 mt-1 uppercase font-semibold tracking-wider">Transaction Receipt</p>
        </div>

        <div className="space-y-4 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-400">Transaction ID:</span>
            <span className="font-mono font-semibold text-gray-800 dark:text-white">{txn.transactionId}</span>
          </div>

          <div className="flex justify-between">
            <span className="text-gray-400">Date & Time:</span>
            <span className="font-semibold">{formatDate(txn.createdAt)}</span>
          </div>

          <div className="flex justify-between">
            <span className="text-gray-400">Transaction Type:</span>
            <span className="font-semibold text-gray-750 dark:text-gray-250">{txn.transactionType}</span>
          </div>

          <div className="flex justify-between">
            <span className="text-gray-400">Amount:</span>
            <span className="font-extrabold text-lg text-primary dark:text-secondary-light">{formatCurrency(txn.amount)}</span>
          </div>

          {txn.balanceAfter !== undefined && (
            <div className="flex justify-between">
              <span className="text-gray-400">Balance Snapshot:</span>
              <span className="font-semibold text-gray-500">{formatCurrency(txn.balanceAfter)}</span>
            </div>
          )}

          <div className="flex justify-between">
            <span className="text-gray-400">Status:</span>
            <Badge status={txn.status} />
          </div>

          <div className="flex justify-between">
            <span className="text-gray-400">Description:</span>
            <span className="text-right max-w-xs">{txn.description || 'N/A'}</span>
          </div>

          {txn.fromAccountId && (
            <div className="flex justify-between border-t border-gray-100 dark:border-gray-700 pt-3">
              <span className="text-gray-400">From Account:</span>
              <span className="font-mono font-medium">{txn.fromAccountId.accountNumber}</span>
            </div>
          )}

          {txn.toAccountId && (
            <div className="flex justify-between">
              <span className="text-gray-400">To Account:</span>
              <span className="font-mono font-medium">{txn.toAccountId.accountNumber}</span>
            </div>
          )}
        </div>

        <div className="pt-6 border-t border-gray-100 dark:border-gray-700 text-center text-xs text-gray-400 print:block hidden">
          This is a computer generated bank receipt. No signature is required.
        </div>

        {/* Action buttons */}
        <div className="flex gap-2 justify-end border-t border-gray-100 dark:border-gray-700 pt-5 print:hidden">
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 border rounded-lg text-xs font-semibold text-primary dark:text-white"
          >
            <Printer className="w-4 h-4" />
            Print Screen
          </button>
          
          <button
            onClick={handleDownloadPDF}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-secondary hover:bg-secondary-dark text-white rounded-lg text-xs font-semibold shadow-sm"
          >
            <Download className="w-4 h-4" />
            Download PDF
          </button>
        </div>
      </div>
    </div>
  );
};

export default TransactionReceipt;
