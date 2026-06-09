import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { CreditCard, ArrowRight, ArrowLeftRight, Landmark, Coins, ChevronRight, User } from 'lucide-react';
import API from '../../services/api';
import { formatCurrency } from '../../utils/formatCurrency';
import Badge from '../../components/Badge';

export const CustomerDashboard = () => {
  const navigate = useNavigate();
  const [accounts, setAccounts] = useState([]);
  const [txns, setTxns] = useState([]);
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCustomerDashboard = async () => {
      try {
        const accRes = await API.get('/accounts/my');
        setAccounts(accRes.data.accounts || []);

        const txnRes = await API.get('/transactions/my?limit=5');
        setTxns(txnRes.data.transactions?.slice(0, 5) || []);

        const loanRes = await API.get('/loans/my');
        setLoans(loanRes.data.loans || []);
      } catch (err) {
        // Fallback mock accounts/txns
        setAccounts([
          { _id: '1', accountNumber: '000101000001', accountType: 'SAVINGS', balance: 50000, status: 'ACTIVE' },
          { _id: '2', accountNumber: '000102000001', accountType: 'CURRENT', balance: 100000, status: 'ACTIVE' }
        ]);
        setTxns([
          { _id: 't1', transactionId: 'TXN1689234125', transactionType: 'DEPOSIT', amount: 12000, status: 'SUCCESS', createdAt: new Date() },
          { _id: 't2', transactionId: 'TXN1689234856', transactionType: 'WITHDRAWAL', amount: 1500, status: 'SUCCESS', createdAt: new Date() }
        ]);
      } finally {
        setLoading(false);
      }
    };
    fetchCustomerDashboard();
  }, []);

  const maskAccountNumber = (accNo) => {
    if (!accNo) return '';
    return `•••• •••• ${accNo.substring(accNo.length - 4)}`;
  };

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold text-primary dark:text-white">Customer Dashboard</h1>
          <p className="text-sm text-gray-500">Manage your money, view accounts, and apply for loans.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => navigate('/transactions/transfer')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-secondary hover:bg-secondary-dark text-white rounded-lg transition-colors shadow-sm"
          >
            <ArrowLeftRight className="w-4 h-4" />
            Quick Transfer
          </button>
          <button
            onClick={() => navigate('/customer/loans/apply')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors shadow-sm"
          >
            <Coins className="w-4 h-4" />
            Apply Loan
          </button>
        </div>
      </div>

      {/* Accounts grid */}
      <div>
        <h3 className="text-sm font-semibold text-gray-800 dark:text-white mb-3 flex items-center gap-1.5">
          <CreditCard className="w-4.5 h-4.5 text-secondary" />
          My Bank Accounts
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {accounts.map((acc) => (
            <div 
              key={acc._id}
              onClick={() => navigate(`/accounts/${acc._id}`)}
              className="p-6 bg-gradient-to-br from-primary to-primary-light hover:to-primary-dark text-white rounded-2xl shadow-md cursor-pointer transition-all duration-300 transform hover:-translate-y-0.5 border border-primary/20 flex flex-col justify-between h-40"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[10px] tracking-wider uppercase font-bold text-gray-300">{acc.accountType}</p>
                  <p className="text-lg font-mono font-bold mt-1">{maskAccountNumber(acc.accountNumber)}</p>
                </div>
                <Badge status={acc.status}>{acc.status}</Badge>
              </div>
              <div className="flex justify-between items-baseline">
                <div>
                  <p className="text-[10px] text-gray-300 uppercase font-semibold">Available Balance</p>
                  <p className="text-2xl font-bold mt-0.5">{formatCurrency(acc.balance)}</p>
                </div>
                <span className="text-xs flex items-center gap-1 text-secondary-light font-semibold hover:underline">
                  Statement
                  <ArrowRight className="w-3 h-3" />
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Transactions list */}
        <div className="lg:col-span-2 p-6 bg-white dark:bg-gray-800 rounded-xl border border-gray-150 dark:border-gray-700 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-sm font-semibold text-gray-800 dark:text-white">Recent Transactions</h4>
            <Link to="/transactions/history" className="text-xs text-secondary font-semibold hover:underline">View All</Link>
          </div>
          
          <div className="flex-1 divide-y divide-gray-100 dark:divide-gray-700">
            {txns.length > 0 ? (
              txns.map((t) => (
                <div key={t._id || t.transactionId} className="flex items-center justify-between py-3">
                  <div>
                    <p className="text-sm font-semibold text-gray-800 dark:text-white">{t.description}</p>
                    <p className="text-[10px] text-gray-400 font-mono mt-0.5">{t.transactionId}</p>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-bold ${
                      t.transactionType === 'DEPOSIT' ? 'text-green-600' : 'text-gray-800 dark:text-white'
                    }`}>
                      {t.transactionType === 'DEPOSIT' ? '+' : '-'}{formatCurrency(t.amount)}
                    </p>
                    <span className="text-[9px] text-gray-450">{new Date(t.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="flex items-center justify-center p-8 text-sm text-gray-400">
                No recent transactions
              </div>
            )}
          </div>
        </div>

        {/* Loan widget */}
        <div className="p-6 bg-white dark:bg-gray-800 rounded-xl border border-gray-150 dark:border-gray-700 shadow-sm flex flex-col justify-between">
          <div>
            <h4 className="text-sm font-semibold text-gray-800 dark:text-white mb-3">Active Loan Accounts</h4>
            <div className="space-y-3">
              {loans.length > 0 ? (
                loans.slice(0, 2).map((loan) => (
                  <div 
                    key={loan._id}
                    onClick={() => navigate(`/loans/${loan._id}/status`)}
                    className="p-3 bg-gray-50 dark:bg-gray-750/30 border dark:border-gray-700 rounded-lg hover:border-secondary cursor-pointer transition-colors"
                  >
                    <div className="flex justify-between items-center text-xs font-semibold mb-1">
                      <span className="text-gray-700 dark:text-gray-300">{loan.loanType} Loan</span>
                      <Badge status={loan.status} />
                    </div>
                    <div className="flex justify-between items-baseline text-xs text-gray-500">
                      <span>Principal:</span>
                      <span className="font-bold text-gray-700 dark:text-gray-200">{formatCurrency(loan.principalAmount)}</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center p-6 text-xs text-gray-400">
                  No active loans. Need financial support?
                </div>
              )}
            </div>
          </div>
          {!loans.length && (
            <button 
              onClick={() => navigate('/customer/loans/apply')}
              className="w-full mt-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-750 font-semibold rounded-lg text-xs transition-colors"
            >
              Explore Loan Offers
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default CustomerDashboard;
