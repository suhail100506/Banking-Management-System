import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../../services/api';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate, formatDateOnly } from '../../utils/formatDate';
import { useAuth } from '../../hooks/useAuth';
import Badge from '../../components/Badge';
import Modal from '../../components/Modal';
import Table from '../../components/Table';
import toast from 'react-hot-toast';
import { Landmark, ArrowLeft, ShieldAlert, FileText, Edit, Power, RefreshCw } from 'lucide-react';

export const AccountDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [account, setAccount] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('transactions');

  // Modal States
  const [nomineeModal, setNomineeModal] = useState(false);
  const [closeModal, setCloseModal] = useState(false);

  // Form Nominee Fields
  const [nomineeName, setNomineeName] = useState('');
  const [nomineeRelation, setNomineeRelation] = useState('');
  const [nomineePhone, setNomineePhone] = useState('');

  const fetchAccount = async () => {
    try {
      const accRes = await API.get(`/accounts/${id}`);
      setAccount(accRes.data.account);
      
      setNomineeName(accRes.data.account.nominee?.name || '');
      setNomineeRelation(accRes.data.account.nominee?.relation || '');
      setNomineePhone(accRes.data.account.nominee?.phone || '');

      // Load transactions involving this account
      const txnRes = await API.get('/transactions', {
        params: {
          limit: 10
        }
      });
      // Filter for this account
      const filtered = txnRes.data.transactions?.filter(
        t => t.fromAccountId?._id === id || t.toAccountId?._id === id
      ) || [];
      setTransactions(filtered);
    } catch (err) {
      toast.error('Failed to load account details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAccount();
  }, [id]);

  const handleUpdateNominee = async (e) => {
    e.preventDefault();
    if (!nomineeName || !nomineeRelation || nomineePhone.length !== 10) {
      toast.error('Please enter valid nominee details. Phone must be 10 digits.');
      return;
    }

    try {
      const res = await API.patch(`/accounts/${id}`, {
        nominee: { name: nomineeName, relation: nomineeRelation, phone: nomineePhone }
      });
      setAccount(res.data.account);
      toast.success('Nominee details updated successfully');
      setNomineeModal(false);
    } catch (err) {
      toast.error('Failed to update nominee');
    }
  };

  const handleCloseAccount = async () => {
    if (account.balance > 0) {
      toast.error(`Cannot close account. Active balance of ${formatCurrency(account.balance)} must be withdrawn first.`);
      return;
    }

    try {
      await API.delete(`/accounts/${id}`);
      toast.success('Account closed successfully (soft-deleted)');
      setCloseModal(false);
      navigate(user.role === 'CUSTOMER' ? '/customer/accounts' : '/admin/accounts');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to close account');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center p-12">
        <div className="w-8 h-8 border-4 border-secondary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!account) return <p className="text-center text-gray-500">Account not found.</p>;

  // Check role authorization details
  const isCustomer = user.role === 'CUSTOMER';
  const isBankAdmin = user.role === 'BANK_ADMIN';
  const isTeller = user.role === 'TELLER';

  const columns = [
    { key: 'transactionId', label: 'Txn ID', sortable: true },
    { key: 'transactionType', label: 'Type', sortable: true },
    { 
      key: 'amount', 
      label: 'Amount',
      render: (val, row) => (
        <span className={row.toAccountId?._id === id ? 'text-green-600 font-semibold' : 'text-gray-800 font-semibold'}>
          {row.toAccountId?._id === id ? '+' : '-'}{formatCurrency(val)}
        </span>
      )
    },
    { 
      key: 'balanceAfter', 
      label: 'Balance After',
      render: (val) => <span className="font-semibold text-gray-500">{formatCurrency(val)}</span>
    },
    { 
      key: 'status', 
      label: 'Status',
      render: (val) => <Badge status={val} />
    },
    { 
      key: 'createdAt', 
      label: 'Date', 
      render: (val) => formatDate(val)
    }
  ];

  return (
    <div className="space-y-6">
      {/* Back button */}
      <div>
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-800 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
      </div>

      {/* Account Info Card */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-150 dark:border-gray-700 shadow-md p-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-gray-100 dark:border-gray-700 pb-5">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-secondary/10 dark:bg-secondary/20 rounded-xl text-secondary">
              <Landmark className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-primary dark:text-white flex items-center gap-2">
                {account.accountType} Account
                <Badge status={account.status} />
              </h2>
              <p className="text-sm font-mono text-gray-400 mt-0.5">{account.accountNumber}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {(isCustomer || isTeller) && (
              <button
                onClick={() => setNomineeModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-gray-150 hover:bg-gray-200 text-gray-700 dark:text-white dark:bg-gray-700 rounded-lg transition-colors"
              >
                <Edit className="w-4 h-4" />
                Nominee details
              </button>
            )}
            {isBankAdmin && account.status !== 'CLOSED' && (
              <button
                onClick={() => setCloseModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-red-100 hover:bg-red-200 text-danger rounded-lg transition-colors"
              >
                <Power className="w-4 h-4" />
                Close Account
              </button>
            )}
          </div>
        </div>

        {/* Detailed Fields grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 pt-5">
          <div>
            <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">Account Balance</span>
            <p className="text-xl font-extrabold text-primary dark:text-secondary-light mt-0.5">{formatCurrency(account.balance)}</p>
          </div>
          <div>
            <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">Nominee Name</span>
            <p className="text-sm font-semibold text-gray-800 dark:text-white mt-1">{account.nominee?.name || 'N/A'}</p>
          </div>
          <div>
            <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">Branch Code</span>
            <p className="text-sm font-semibold text-gray-800 dark:text-white mt-1">{account.branchId?.branchName} ({account.branchId?.branchCode})</p>
          </div>
          <div>
            <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">Opened On</span>
            <p className="text-sm font-semibold text-gray-800 dark:text-white mt-1">{formatDateOnly(account.openedAt)}</p>
          </div>
        </div>
      </div>

      {/* Tabs list */}
      <div className="border-b border-gray-200 dark:border-gray-750 flex gap-6">
        <button
          onClick={() => setActiveTab('transactions')}
          className={`pb-3 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === 'transactions' ? 'border-secondary text-secondary font-bold' : 'border-transparent text-gray-400 hover:text-gray-600'
          }`}
        >
          Transaction History
        </button>
        <button
          onClick={() => setActiveTab('documents')}
          className={`pb-3 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === 'documents' ? 'border-secondary text-secondary font-bold' : 'border-transparent text-gray-400 hover:text-gray-600'
          }`}
        >
          e-Statements
        </button>
      </div>

      {/* Tab Contents */}
      {activeTab === 'transactions' ? (
        <div className="space-y-4">
          <Table
            columns={columns}
            data={transactions}
            pagination={false}
            filters={false}
          />
        </div>
      ) : (
        <div className="p-6 bg-white dark:bg-gray-800 border border-gray-150 dark:border-gray-700 rounded-xl flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-red-100 text-danger rounded-lg">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-gray-850 dark:text-white">Request Official Statement</h4>
              <p className="text-xs text-gray-500">Specify dates to fetch transaction reports and export PDF statements.</p>
            </div>
          </div>
          <button
            onClick={() => navigate(`/accounts/${id}/statement`)}
            className="px-4 py-2 bg-secondary hover:bg-secondary-dark text-white rounded-lg text-xs font-semibold transition-colors"
          >
            Open Statement Module
          </button>
        </div>
      )}

      {/* Edit Nominee Modal */}
      <Modal isOpen={nomineeModal} onClose={() => setNomineeModal(false)} title="Update Nominee details">
        <form onSubmit={handleUpdateNominee} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Nominee Name</label>
            <input
              type="text"
              value={nomineeName}
              onChange={(e) => setNomineeName(e.target.value)}
              className="w-full px-3 py-2 text-sm border rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Relationship</label>
            <input
              type="text"
              value={nomineeRelation}
              onChange={(e) => setNomineeRelation(e.target.value)}
              className="w-full px-3 py-2 text-sm border rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Contact Phone</label>
            <input
              type="text"
              maxLength={10}
              value={nomineePhone}
              onChange={(e) => setNomineePhone(e.target.value.replace(/\D/g, ''))}
              className="w-full px-3 py-2 text-sm border rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 bg-secondary hover:bg-secondary-dark text-white rounded-lg font-semibold text-sm transition-colors"
          >
            Save Details
          </button>
        </form>
      </Modal>

      {/* Close Account Modal */}
      <Modal isOpen={closeModal} onClose={() => setCloseModal(false)} title="Confirm Account Closure">
        <div className="space-y-4">
          <div className="p-3 bg-red-50 text-danger text-xs rounded-lg flex gap-2">
            <ShieldAlert className="w-5 h-5 flex-shrink-0" />
            <p><strong>Warning:</strong> This action is permanent. This account will be marked as CLOSED and soft-deleted. The account number cannot be reused.</p>
          </div>
          
          <p className="text-sm text-gray-650">Are you sure you want to close account <strong>{account.accountNumber}</strong>?</p>
          <div className="flex justify-between items-baseline bg-gray-50 p-3 rounded-lg text-xs">
            <span>Outstanding Balance:</span>
            <span className="font-bold text-gray-850">{formatCurrency(account.balance)}</span>
          </div>

          <div className="flex gap-2 justify-end pt-2">
            <button
              onClick={() => setCloseModal(false)}
              className="px-4 py-2 border rounded-lg text-xs"
            >
              Cancel
            </button>
            <button
              onClick={handleCloseAccount}
              className="px-4 py-2 bg-danger hover:bg-red-700 text-white rounded-lg text-xs font-semibold"
            >
              Confirm Closure
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default AccountDetails;
