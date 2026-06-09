import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../../services/api';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDateOnly } from '../../utils/formatDate';
import Badge from '../../components/Badge';
import toast from 'react-hot-toast';
import { ArrowLeft, User, CreditCard, Coins, CheckCircle, ShieldAlert } from 'lucide-react';

export const CustomerDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [customer, setCustomer] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCustomerProfile = async () => {
      try {
        const res = await API.get(`/users/${id}/accounts`);
        setCustomer(res.data.customer);
        setAccounts(res.data.accounts || []);
        setLoans(res.data.loans || []);
      } catch (err) {
        toast.error('Failed to load customer profile details');
      } finally {
        setLoading(false);
      }
    };
    fetchCustomerProfile();
  }, [id]);

  const handleVerifyKYC = () => {
    navigate(`/admin/users/${id}/kyc`);
  };

  if (loading) {
    return (
      <div className="flex justify-center p-12">
        <div className="w-8 h-8 border-4 border-secondary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!customer) return <p className="text-center text-gray-500">Customer not found.</p>;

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

      {/* Profile summary card */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-150 dark:border-gray-700 shadow-md p-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-gray-100 dark:border-gray-700 pb-5">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-secondary/10 dark:bg-secondary/20 rounded-xl text-secondary">
              <User className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-primary dark:text-white flex items-center gap-2">
                {customer.fullName}
                <Badge status={customer.kycStatus}>{`KYC: ${customer.kycStatus}`}</Badge>
              </h2>
              <p className="text-xs text-gray-400 mt-0.5">{customer.email} • {customer.phone}</p>
            </div>
          </div>
          
          {customer.kycStatus === 'PENDING' && (
            <button
              onClick={handleVerifyKYC}
              className="px-4 py-2 bg-secondary hover:bg-secondary-dark text-white rounded-lg text-xs font-semibold shadow-sm transition-colors"
            >
              Verify KYC Proofs
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pt-5 text-sm">
          <div>
            <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">Login Access</span>
            <p className="mt-1 font-semibold flex items-center gap-1">
              <span className={`w-2 h-2 rounded-full ${customer.isActive ? 'bg-success' : 'bg-danger'}`} />
              {customer.isActive ? 'Active' : 'Suspended'}
            </p>
          </div>
          <div>
            <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">Verified Accounts</span>
            <p className="mt-1 font-semibold text-gray-850 dark:text-white">{accounts.length} Accounts</p>
          </div>
          <div>
            <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">Total Deposit Volume</span>
            <p className="mt-1 font-bold text-primary dark:text-secondary-light">
              {formatCurrency(accounts.reduce((sum, a) => sum + a.balance, 0))}
            </p>
          </div>
        </div>
      </div>

      {/* Linked Accounts */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-150 dark:border-gray-700 shadow-sm p-6 space-y-4">
        <h3 className="text-sm font-semibold text-gray-800 dark:text-white flex items-center gap-2">
          <CreditCard className="w-4.5 h-4.5 text-secondary" />
          Active Customer Bank Accounts
        </h3>
        
        {accounts.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {accounts.map(acc => (
              <div 
                key={acc._id}
                onClick={() => navigate(`/accounts/${acc._id}`)}
                className="p-4 bg-gray-50 dark:bg-gray-750/30 border rounded-xl hover:border-secondary transition-colors cursor-pointer flex justify-between items-center"
              >
                <div>
                  <h4 className="text-xs font-bold text-gray-800 dark:text-white">{acc.accountType}</h4>
                  <p className="text-[10px] font-mono text-gray-400 mt-0.5">{acc.accountNumber}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-primary dark:text-secondary-light">{formatCurrency(acc.balance)}</p>
                  <span className="text-[9px]"><Badge status={acc.status} /></span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-gray-400">No active bank accounts found for this customer.</p>
        )}
      </div>

      {/* Loans */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-150 dark:border-gray-700 shadow-sm p-6 space-y-4">
        <h3 className="text-sm font-semibold text-gray-800 dark:text-white flex items-center gap-2">
          <Coins className="w-4.5 h-4.5 text-secondary" />
          Customer Credit Portfolio (Loans)
        </h3>

        {loans.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {loans.map(loan => (
              <div 
                key={loan._id}
                onClick={() => navigate(`/loans/${loan._id}/status`)}
                className="p-4 bg-gray-50 dark:bg-gray-750/30 border rounded-xl hover:border-secondary transition-colors cursor-pointer flex justify-between items-center"
              >
                <div>
                  <h4 className="text-xs font-bold text-gray-800 dark:text-white">{loan.loanType}</h4>
                  <p className="text-[10px] font-mono text-gray-450 mt-0.5">Loan ID: {loan.loanId}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-gray-750 dark:text-white">{formatCurrency(loan.principalAmount)}</p>
                  <span className="text-[9px]"><Badge status={loan.status} /></span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-gray-400">No active loans found for this customer.</p>
        )}
      </div>
    </div>
  );
};

export default CustomerDetails;
