import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../../services/api';
import { formatCurrency } from '../../utils/formatCurrency';
import Badge from '../../components/Badge';
import { CreditCard, Landmark, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';

export const CustomerAccounts = () => {
  const navigate = useNavigate();
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAccounts = async () => {
      try {
        const res = await API.get('/accounts/my');
        setAccounts(res.data.accounts || []);
      } catch (err) {
        toast.error('Failed to load accounts');
      } finally {
        setLoading(false);
      }
    };
    fetchAccounts();
  }, []);

  const maskAccountNumber = (accNo) => {
    if (!accNo) return '';
    return `•••• •••• ${accNo.substring(accNo.length - 4)}`;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-primary dark:text-white">My Accounts</h1>
        <p className="text-sm text-gray-500">Overview of all your active accounts and balances.</p>
      </div>

      {loading ? (
        <div className="flex justify-center p-12">
          <div className="w-8 h-8 border-4 border-secondary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {accounts.map((acc) => (
            <div
              key={acc._id}
              onClick={() => navigate(`/accounts/${acc._id}`)}
              className="p-6 bg-white dark:bg-gray-800 rounded-2xl border border-gray-150 dark:border-gray-700 shadow-md hover:shadow-lg transition-all duration-300 transform hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between h-44"
            >
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-secondary/10 dark:bg-secondary/20 rounded-xl text-secondary">
                    <Landmark className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 dark:text-white text-base">{acc.accountType} Account</h3>
                    <p className="text-xs font-mono text-gray-400 mt-0.5">{maskAccountNumber(acc.accountNumber)}</p>
                  </div>
                </div>
                <Badge status={acc.status} />
              </div>

              <div className="flex justify-between items-end border-t border-gray-100 dark:border-gray-700 pt-4">
                <div>
                  <span className="text-[10px] text-gray-400 uppercase font-semibold block">Available Balance</span>
                  <span className="text-2xl font-extrabold text-primary dark:text-secondary-light">{formatCurrency(acc.balance)}</span>
                </div>
                <span className="text-xs font-semibold text-secondary flex items-center gap-1 hover:underline">
                  Manage Account
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CustomerAccounts;
