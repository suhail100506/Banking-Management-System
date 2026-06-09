import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import Table from '../../components/Table';
import Badge from '../../components/Badge';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';
import toast from 'react-hot-toast';
import { Search, Eye, RefreshCw } from 'lucide-react';

export const TransactionHistory = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [txns, setTxns] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const isCustomer = user.role === 'CUSTOMER';
      const endpoint = isCustomer ? '/transactions/my' : '/transactions';
      
      const res = await API.get(endpoint, {
        params: {
          type: typeFilter || undefined,
          status: statusFilter || undefined,
          minAmount: minAmount || undefined,
          maxAmount: maxAmount || undefined,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
          page
        }
      });
      setTxns(res.data.transactions || []);
      setTotalPages(res.data.totalPages || 1);
    } catch (err) {
      toast.error('Failed to load transaction history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [typeFilter, statusFilter, page]);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchTransactions();
  };

  const handleExportCSV = () => {
    let csvContent = 'data:text/csv;charset=utf-8,';
    csvContent += 'Transaction ID,Type,Amount,Currency,Status,Description,Date\n';

    txns.forEach((t) => {
      csvContent += `"${t.transactionId}","${t.transactionType}",${t.amount},"${t.currency}","${t.status}","${t.description || ''}","${new Date(t.createdAt).toLocaleString()}"\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Transactions_History_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const isStaff = ['SUPER_ADMIN', 'BANK_ADMIN', 'TELLER'].includes(user.role);

  const columns = [
    { key: 'transactionId', label: 'Txn ID', sortable: true },
    { key: 'transactionType', label: 'Type', sortable: true },
    { 
      key: 'amount', 
      label: 'Amount', 
      sortable: true,
      render: (val) => <span className="font-semibold">{formatCurrency(val)}</span>
    },
    { key: 'status', label: 'Status', sortable: true, render: (val) => <Badge status={val} /> },
    { key: 'description', label: 'Description', sortable: false },
    { key: 'createdAt', label: 'Date & Time', sortable: true, render: (val) => formatDate(val) },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      render: (_, row) => (
        <div className="flex gap-2">
          <button
            onClick={() => navigate(`/transactions/${row._id}/receipt`)}
            className="p-1 text-gray-500 hover:text-secondary rounded-lg hover:bg-gray-100"
            title="Receipt"
          >
            <Eye className="w-4.5 h-4.5" />
          </button>
          {isStaff && row.transactionType !== 'REVERSAL' && row.status !== 'REVERSED' && (
            <button
              onClick={() => navigate(`/admin/transactions/${row._id}/reversal`)}
              className="p-1 text-gray-400 hover:text-danger rounded-lg hover:bg-gray-100"
              title="Reverse Transaction"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-primary dark:text-white">Transaction Logs</h1>
        <p className="text-sm text-gray-500">Chronological list of all debits and credits on your accounts.</p>
      </div>

      {/* Filter Options */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-150 dark:border-gray-700 shadow-sm p-5">
        <form onSubmit={handleFilterSubmit} className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-4 items-end">
          {/* Start Date */}
          <div>
            <label className="block text-[10px] font-bold text-gray-455 mb-1">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs border border-gray-200 dark:border-gray-650 rounded-lg bg-gray-50 dark:bg-gray-700 dark:text-white focus:outline-none"
            />
          </div>

          {/* End Date */}
          <div>
            <label className="block text-[10px] font-bold text-gray-455 mb-1">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs border border-gray-200 dark:border-gray-650 rounded-lg bg-gray-50 dark:bg-gray-700 dark:text-white focus:outline-none"
            />
          </div>

          {/* Min Amount */}
          <div>
            <label className="block text-[10px] font-bold text-gray-455 mb-1">Min Amount</label>
            <input
              type="number"
              value={minAmount}
              onChange={(e) => setMinAmount(e.target.value)}
              placeholder="Min ₹"
              className="w-full px-2.5 py-1.5 text-xs border border-gray-200 dark:border-gray-650 rounded-lg bg-gray-50 dark:bg-gray-700 dark:text-white focus:outline-none"
            />
          </div>

          {/* Max Amount */}
          <div>
            <label className="block text-[10px] font-bold text-gray-455 mb-1">Max Amount</label>
            <input
              type="number"
              value={maxAmount}
              onChange={(e) => setMaxAmount(e.target.value)}
              placeholder="Max ₹"
              className="w-full px-2.5 py-1.5 text-xs border border-gray-200 dark:border-gray-650 rounded-lg bg-gray-50 dark:bg-gray-700 dark:text-white focus:outline-none"
            />
          </div>

          {/* Type */}
          <div>
            <label className="block text-[10px] font-bold text-gray-455 mb-1">Type</label>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full px-2 py-1.5 text-xs border border-gray-200 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 dark:text-white focus:outline-none"
            >
              <option value="">All Types</option>
              <option value="DEPOSIT">DEPOSIT</option>
              <option value="WITHDRAWAL">WITHDRAWAL</option>
              <option value="TRANSFER">TRANSFER</option>
              <option value="FEE">FEE</option>
              <option value="REVERSAL">REVERSAL</option>
            </select>
          </div>

          {/* Actions */}
          <div className="flex gap-2">
            <button
              type="submit"
              className="w-full py-2 bg-secondary hover:bg-secondary-dark text-white rounded-lg text-xs font-semibold shadow-sm"
            >
              Apply
            </button>
          </div>
        </form>
      </div>

      {/* Table grid */}
      <Table
        columns={columns}
        data={txns}
        pagination={false}
        filters={false}
        onExport={handleExportCSV}
      />

      {/* Custom Pager */}
      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 mt-4">
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-3 py-1.5 text-xs border border-gray-200 rounded-lg disabled:opacity-40"
          >
            Prev
          </button>
          <span className="text-xs text-gray-500">Page {page} of {totalPages}</span>
          <button
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="px-3 py-1.5 text-xs border border-gray-200 rounded-lg disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default TransactionHistory;
