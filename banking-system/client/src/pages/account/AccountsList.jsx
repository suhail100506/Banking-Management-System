import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../../services/api';
import Table from '../../components/Table';
import Badge from '../../components/Badge';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDateOnly } from '../../utils/formatDate';
import toast from 'react-hot-toast';
import { Search, Eye, Power } from 'lucide-react';

export const AccountsList = () => {
  const navigate = useNavigate();
  const [accounts, setAccounts] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filter States
  const [branchFilter, setBranchFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchAccounts = async () => {
    setLoading(true);
    try {
      const res = await API.get('/accounts', {
        params: {
          branch: branchFilter || undefined,
          type: typeFilter || undefined,
          status: statusFilter || undefined,
          search: search || undefined,
          page
        }
      });
      setAccounts(res.data.accounts || []);
      setTotalPages(res.data.totalPages || 1);
    } catch (err) {
      toast.error('Failed to load accounts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, [branchFilter, typeFilter, statusFilter, page]);

  useEffect(() => {
    const fetchBranches = async () => {
      try {
        const res = await API.get('/settings/branches');
        setBranches(res.data.branches || []);
      } catch (err) {
        // ignore
      }
    };
    fetchBranches();
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchAccounts();
  };

  const handleExportCSV = () => {
    let csvContent = 'data:text/csv;charset=utf-8,';
    csvContent += 'Account Number,Customer Name,Email,Account Type,Balance,Status,Opened Date\n';
    
    accounts.forEach((acc) => {
      const customerName = acc.customerId?.fullName || 'N/A';
      const email = acc.customerId?.email || 'N/A';
      csvContent += `"${acc.accountNumber}","${customerName}","${email}","${acc.accountType}",${acc.balance},"${acc.status}","${new Date(acc.openedAt).toLocaleDateString()}"\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Accounts_List_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const columns = [
    { key: 'accountNumber', label: 'Account No', sortable: true },
    { 
      key: 'customerName', 
      label: 'Customer', 
      sortable: false,
      render: (_, row) => (
        <div>
          <p className="font-semibold text-gray-800 dark:text-white">{row.customerId?.fullName || 'N/A'}</p>
          <p className="text-[10px] text-gray-400">{row.customerId?.phone}</p>
        </div>
      )
    },
    { key: 'accountType', label: 'Type', sortable: true },
    { 
      key: 'balance', 
      label: 'Balance', 
      sortable: true,
      render: (val) => <span className="font-semibold">{formatCurrency(val)}</span>
    },
    { 
      key: 'status', 
      label: 'Status', 
      sortable: true,
      render: (val) => <Badge status={val} />
    },
    { 
      key: 'openedAt', 
      label: 'Opened Date', 
      sortable: true,
      render: (val) => formatDateOnly(val)
    },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      render: (_, row) => (
        <div className="flex gap-2">
          <button
            onClick={() => navigate(`/accounts/${row._id}`)}
            className="p-1 text-gray-500 hover:text-secondary rounded-lg hover:bg-gray-100 transition-colors"
            title="View Details"
          >
            <Eye className="w-4.5 h-4.5" />
          </button>
        </div>
      )
    }
  ];

  // Helper row format for custom rendering
  const mappedData = accounts.map(a => ({
    ...a,
    customerName: a.customerId?.fullName
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-primary dark:text-white">Customer Accounts Management</h1>
          <p className="text-sm text-gray-500">View and update customer savings, current and term accounts.</p>
        </div>
        <button
          onClick={() => navigate('/admin/accounts/new')}
          className="px-4 py-2 bg-secondary hover:bg-secondary-dark text-white rounded-lg text-sm font-semibold transition-colors shadow-sm"
        >
          Open New Account
        </button>
      </div>

      {/* Filters Form */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-150 dark:border-gray-700 shadow-sm p-4 flex flex-wrap gap-4 items-end">
        {/* Search */}
        <form onSubmit={handleSearchSubmit} className="flex-1 min-w-[240px] flex gap-2">
          <div className="relative flex-1">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-gray-400">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by customer name/phone..."
              className="w-full pl-9 pr-4 py-1.5 text-xs border border-gray-250 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none focus:border-secondary"
            />
          </div>
          <button type="submit" className="px-3 py-1.5 bg-secondary hover:bg-secondary-dark text-white rounded-lg text-xs font-semibold">
            Search
          </button>
        </form>

        {/* Branch */}
        <div className="w-44">
          <label className="block text-[10px] font-bold text-gray-450 mb-1">Branch</label>
          <select
            value={branchFilter}
            onChange={(e) => { setBranchFilter(e.target.value); setPage(1); }}
            className="w-full px-2 py-1.5 text-xs border border-gray-200 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-850 dark:text-white focus:outline-none"
          >
            <option value="">All Branches</option>
            {branches.map(b => (
              <option key={b._id} value={b._id}>{b.branchName}</option>
            ))}
          </select>
        </div>

        {/* Type */}
        <div className="w-36">
          <label className="block text-[10px] font-bold text-gray-450 mb-1">Account Type</label>
          <select
            value={typeFilter}
            onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}
            className="w-full px-2 py-1.5 text-xs border border-gray-200 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-850 dark:text-white focus:outline-none"
          >
            <option value="">All Types</option>
            <option value="SAVINGS">SAVINGS</option>
            <option value="CURRENT">CURRENT</option>
            <option value="FIXED_DEPOSIT">FIXED DEPOSIT</option>
            <option value="RECURRING_DEPOSIT">RECURRING DEPOSIT</option>
          </select>
        </div>

        {/* Status */}
        <div className="w-36">
          <label className="block text-[10px] font-bold text-gray-450 mb-1">Status</label>
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="w-full px-2 py-1.5 text-xs border border-gray-200 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-850 dark:text-white focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="DORMANT">DORMANT</option>
            <option value="FROZEN">FROZEN</option>
            <option value="CLOSED">CLOSED</option>
          </select>
        </div>
      </div>

      {/* Table grid */}
      <Table
        columns={columns}
        data={mappedData}
        pagination={false} // Custom paging used
        filters={false}
        onExport={handleExportCSV}
      />

      {/* Custom Pagination Footer (as we are querying server directly) */}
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

export default AccountsList;
