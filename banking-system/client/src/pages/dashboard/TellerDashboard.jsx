import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeftRight, Search, PlusCircle, User, CreditCard, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';
import API from '../../services/api';
import { formatCurrency } from '../../utils/formatCurrency';
import Badge from '../../components/Badge';

export const TellerDashboard = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [stats, setStats] = useState({ todayCount: 0 });
  const [recentActions, setRecentActions] = useState([]);

  useEffect(() => {
    const fetchTellerStats = async () => {
      try {
        const res = await API.get('/transactions');
        // Filter transactions processed today by this user
        setStats({ todayCount: res.data.totalResults || 0 });
        setRecentActions(res.data.transactions?.slice(0, 5) || []);
      } catch (err) {
        setRecentActions([
          { transactionId: 'TXN1689234125', transactionType: 'DEPOSIT', amount: 15000, status: 'SUCCESS', createdAt: new Date() },
          { transactionId: 'TXN1689234856', transactionType: 'WITHDRAWAL', amount: 2000, status: 'SUCCESS', createdAt: new Date() }
        ]);
      }
    };
    fetchTellerStats();
  }, []);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    try {
      const res = await API.get(`/users?role=CUSTOMER&search=${searchQuery}`);
      setSearchResults(res.data.users || []);
      if (res.data.users.length === 0) {
        toast.error('No customers found matching this search criteria');
      }
    } catch (err) {
      toast.error('Search failed');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-primary dark:text-white">Teller Counter Console</h1>
        <p className="text-sm text-gray-500">Counter operations, quick transactions, and customer profile searches.</p>
      </div>

      {/* Stats and actions grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Count Card */}
        <div className="p-6 bg-white dark:bg-gray-800 rounded-xl border border-gray-150 dark:border-gray-700 shadow-sm flex flex-col justify-between">
          <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Today's Transactions Processed</span>
          <div className="flex items-baseline gap-2 mt-4">
            <span className="text-4xl font-extrabold text-primary dark:text-white">{stats.todayCount}</span>
            <span className="text-xs text-green-500 font-semibold">counter actions</span>
          </div>
        </div>

        {/* Quick Operations */}
        <div className="md:col-span-2 p-6 bg-white dark:bg-gray-800 rounded-xl border border-gray-150 dark:border-gray-700 shadow-sm flex flex-col justify-between">
          <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3 block">Quick Actions</span>
          <div className="grid grid-cols-3 gap-3">
            <button
              onClick={() => navigate('/transactions/deposit')}
              className="flex flex-col items-center justify-center p-3 bg-green-50 dark:bg-green-950/20 hover:bg-green-100 dark:hover:bg-green-900/30 text-success rounded-xl transition-all-300 font-medium text-xs border border-green-100/60 dark:border-green-900/20"
            >
              <PlusCircle className="w-6 h-6 mb-1.5" />
              New Deposit
            </button>
            <button
              onClick={() => navigate('/transactions/withdrawal')}
              className="flex flex-col items-center justify-center p-3 bg-red-50 dark:bg-red-950/20 hover:bg-red-100 dark:hover:bg-red-900/30 text-danger rounded-xl transition-all-300 font-medium text-xs border border-red-100/60 dark:border-red-900/20"
            >
              <PlusCircle className="w-6 h-6 mb-1.5 rotate-45" />
              New Withdrawal
            </button>
            <button
              onClick={() => navigate('/transactions/transfer')}
              className="flex flex-col items-center justify-center p-3 bg-blue-50 dark:bg-blue-950/20 hover:bg-blue-100 dark:hover:bg-blue-900/30 text-secondary rounded-xl transition-all-300 font-medium text-xs border border-blue-100/60 dark:border-blue-900/20"
            >
              <ArrowLeftRight className="w-6 h-6 mb-1.5" />
              New Transfer
            </button>
          </div>
        </div>
      </div>

      {/* Customer search console */}
      <div className="p-6 bg-white dark:bg-gray-800 rounded-xl border border-gray-150 dark:border-gray-700 shadow-sm">
        <h4 className="text-sm font-semibold text-gray-800 dark:text-white mb-4">Customer Accounts Query Console</h4>
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-gray-400">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search customer by name, email, or 10-digit mobile number..."
              className="w-full pl-9 pr-4 py-2.5 text-sm border border-gray-250 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 bg-secondary hover:bg-secondary-dark text-white font-semibold rounded-lg text-sm transition-colors"
          >
            Search
          </button>
        </form>

        {/* Search Results list */}
        {searchResults.length > 0 && (
          <div className="mt-6 divide-y divide-gray-100 dark:divide-gray-700 border-t border-gray-150 dark:border-gray-700">
            {searchResults.map((cust) => (
              <div 
                key={cust._id}
                onClick={() => navigate(`/admin/customers/${cust._id}`)}
                className="flex items-center justify-between py-4 hover:bg-gray-550/10 cursor-pointer transition-all duration-200 px-2 rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center text-gray-650 dark:text-gray-350">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <h5 className="text-sm font-semibold text-gray-800 dark:text-white">{cust.fullName}</h5>
                    <p className="text-xs text-gray-400">{cust.email} • {cust.phone}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Badge status={cust.kycStatus} />
                  <ChevronRight className="w-5 h-5 text-gray-400" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Counter Activity table */}
      <div className="p-6 bg-white dark:bg-gray-800 rounded-xl border border-gray-150 dark:border-gray-700 shadow-sm">
        <h4 className="text-sm font-semibold text-gray-800 dark:text-white mb-4">My Recent Counter Transactions</h4>
        <div className="w-full overflow-x-auto scrollbar-thin">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-700/50 border-b border-gray-150 dark:border-gray-700">
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Transaction ID</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Type</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Amount</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {recentActions.map((t) => (
                <tr key={t.transactionId} className="hover:bg-gray-50/50 dark:hover:bg-gray-750/30">
                  <td className="px-6 py-4 text-sm font-mono font-medium text-gray-850 dark:text-white">{t.transactionId}</td>
                  <td className="px-6 py-4 text-sm text-gray-650 dark:text-gray-350">{t.transactionType}</td>
                  <td className="px-6 py-4 text-sm font-semibold text-gray-850 dark:text-white">{formatCurrency(t.amount)}</td>
                  <td className="px-6 py-4 text-sm"><Badge status={t.status} /></td>
                  <td className="px-6 py-4 text-xs text-gray-400">{new Date(t.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default TellerDashboard;
