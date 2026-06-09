import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../../services/api';
import Table from '../../components/Table';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';
import Badge from '../../components/Badge';
import toast from 'react-hot-toast';
import { ArrowLeft, Download, FileText, Calendar } from 'lucide-react';

export const AccountStatement = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [account, setAccount] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchAccount = async () => {
      try {
        const res = await API.get(`/accounts/${id}`);
        setAccount(res.data.account);
      } catch (err) {
        toast.error('Failed to load account profile');
      }
    };
    fetchAccount();
  }, [id]);

  const handleFetchStatement = async (e) => {
    e.preventDefault();
    if (!startDate || !endDate) {
      toast.error('Please specify both starting and ending dates');
      return;
    }

    setLoading(true);
    try {
      const res = await API.get('/transactions', {
        params: {
          startDate,
          endDate
        }
      });
      // Filter for this account
      const filtered = res.data.transactions?.filter(
        t => t.fromAccountId?._id === id || t.toAccountId?._id === id
      ) || [];
      setTransactions(filtered);
    } catch (err) {
      toast.error('Failed to compile transactions statement');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = () => {
    if (!startDate || !endDate) {
      toast.error('Please query dates before downloading a statement');
      return;
    }
    // Redirect directly to the API endpoint which writes the PDF back to the response stream
    const url = `http://localhost:5000/api/accounts/${id}/statement?startDate=${startDate}&endDate=${endDate}`;
    window.open(url, '_blank');
    toast.success('Downloading PDF statement...');
  };

  const columns = [
    { key: 'transactionId', label: 'Transaction ID', sortable: true },
    { key: 'transactionType', label: 'Type', sortable: true },
    { 
      key: 'amount', 
      label: 'Amount',
      render: (val, row) => (
        <span className={row.toAccountId?._id === id ? 'text-green-600 font-semibold' : 'text-gray-805 font-semibold'}>
          {row.toAccountId?._id === id ? '+' : '-'}{formatCurrency(val)}
        </span>
      )
    },
    { 
      key: 'balanceAfter', 
      label: 'Balance Snapshot',
      render: (val) => <span className="text-gray-500 font-semibold">{formatCurrency(val)}</span>
    },
    { key: 'status', label: 'Status', render: (val) => <Badge status={val} /> },
    { key: 'createdAt', label: 'Timestamp', render: (val) => formatDate(val) }
  ];

  return (
    <div className="space-y-6">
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

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-primary dark:text-white flex items-center gap-2">
          <FileText className="w-6 h-6 text-secondary" />
          Account Statement Module
        </h1>
        <p className="text-sm text-gray-500">Generate and print transaction history records.</p>
      </div>

      {/* Date selector panel */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-150 dark:border-gray-700 shadow-sm p-5">
        <form onSubmit={handleFetchStatement} className="flex flex-wrap gap-4 items-end">
          <div>
            <label className="block text-[10px] font-bold text-gray-450 mb-1 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="px-3 py-2 text-xs border border-gray-200 dark:border-gray-650 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-gray-450 mb-1 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              End Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="px-3 py-2 text-xs border border-gray-200 dark:border-gray-650 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-secondary hover:bg-secondary-dark text-white rounded-lg text-xs font-semibold transition-colors shadow-sm"
            >
              {loading ? 'Querying...' : 'Filter Records'}
            </button>
            
            {transactions.length > 0 && (
              <button
                type="button"
                onClick={handleDownloadPDF}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-sm"
              >
                <Download className="w-4 h-4" />
                Download PDF Statement
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Results */}
      {transactions.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-gray-800 dark:text-white">Filtered Transactions ({transactions.length})</h3>
          <Table
            columns={columns}
            data={transactions}
            pagination={true}
            filters={false}
          />
        </div>
      )}
    </div>
  );
};

export default AccountStatement;
