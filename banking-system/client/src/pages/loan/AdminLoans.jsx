import React, { useState, useEffect } from 'react';
import API from '../../services/api';
import Table from '../../components/Table';
import Badge from '../../components/Badge';
import Modal from '../../components/Modal';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDateOnly } from '../../utils/formatDate';
import toast from 'react-hot-toast';
import { Check, X, Eye, FileSpreadsheet } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const AdminLoans = () => {
  const navigate = useNavigate();
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  // Modals
  const [selectedLoan, setSelectedLoan] = useState(null);
  const [approveModal, setApproveModal] = useState(false);
  const [rejectModal, setRejectModal] = useState(false);
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchLoans = async () => {
    setLoading(true);
    try {
      const res = await API.get('/loans', {
        params: {
          status: statusFilter || undefined,
          type: typeFilter || undefined
        }
      });
      setLoans(res.data.loans || []);
    } catch (err) {
      toast.error('Failed to load loan applications');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLoans();
  }, [statusFilter, typeFilter]);

  const handleApprove = async () => {
    setSubmitting(true);
    try {
      await API.patch(`/loans/${selectedLoan._id}/approve`, { remarks });
      toast.success('Loan approved! Principal disbursed to customer account.');
      setApproveModal(false);
      setSelectedLoan(null);
      setRemarks('');
      fetchLoans();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Approve request failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async () => {
    setSubmitting(true);
    try {
      await API.patch(`/loans/${selectedLoan._id}/reject`, { remarks });
      toast.success('Loan application rejected.');
      setRejectModal(false);
      setSelectedLoan(null);
      setRemarks('');
      fetchLoans();
    } catch (err) {
      toast.error('Failed to reject loan application');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportCSV = () => {
    let csvContent = 'data:text/csv;charset=utf-8,';
    csvContent += 'Loan ID,Customer Name,Type,Principal Amount,EMI,Status,Applied Date\n';

    loans.forEach((l) => {
      csvContent += `"${l.loanId}","${l.customerId?.fullName || 'N/A'}","${l.loanType}",${l.principalAmount},${l.emiAmount},"${l.status}","${new Date(l.appliedAt).toLocaleDateString()}"\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Loan_Applications_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const columns = [
    { key: 'loanId', label: 'Loan ID', sortable: true },
    { 
      key: 'customerName', 
      label: 'Customer',
      render: (_, row) => (
        <div>
          <p className="font-semibold text-gray-800 dark:text-white">{row.customerId?.fullName || 'N/A'}</p>
          <p className="text-[10px] text-gray-400">{row.customerId?.phone}</p>
        </div>
      )
    },
    { key: 'loanType', label: 'Type', sortable: true },
    { 
      key: 'principalAmount', 
      label: 'Principal', 
      sortable: true,
      render: (val) => <span className="font-semibold">{formatCurrency(val)}</span>
    },
    { 
      key: 'emiAmount', 
      label: 'EMI', 
      render: (val) => <span className="font-semibold">{formatCurrency(val)}/mo</span>
    },
    { key: 'status', label: 'Status', render: (val) => <Badge status={val} /> },
    { key: 'appliedAt', label: 'Applied Date', render: (val) => formatDateOnly(val) },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      render: (_, row) => (
        <div className="flex gap-1.5">
          <button
            onClick={() => navigate(`/loans/${row._id}/status`)}
            className="p-1 text-gray-500 hover:text-secondary rounded-lg hover:bg-gray-100"
            title="View Details"
          >
            <Eye className="w-4 h-4" />
          </button>
          {['APPLIED', 'UNDER_REVIEW'].includes(row.status) && (
            <>
              <button
                onClick={() => { setSelectedLoan(row); setApproveModal(true); }}
                className="p-1 text-green-600 hover:bg-green-50 rounded-lg"
                title="Approve & Disburse"
              >
                <Check className="w-4 h-4" />
              </button>
              <button
                onClick={() => { setSelectedLoan(row); setRejectModal(true); }}
                className="p-1 text-red-600 hover:bg-red-50 rounded-lg"
                title="Reject Application"
              >
                <X className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-primary dark:text-white">Loan Credit Management</h1>
          <p className="text-sm text-gray-500">Review and approve loan requests or monitor disbursed portfolios.</p>
        </div>
        <button
          onClick={() => navigate('/admin/loans/report')}
          className="inline-flex items-center gap-1.5 px-4 py-2 border rounded-lg hover:bg-gray-50 text-sm font-semibold text-primary dark:text-white"
        >
          <FileSpreadsheet className="w-4 h-4" />
          Loans Analytics
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-150 dark:border-gray-700 shadow-sm p-4 flex gap-4">
        {/* Status */}
        <div className="w-44">
          <label className="block text-[10px] font-bold text-gray-450 mb-1">Status</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-2 py-1.5 text-xs border rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-850 dark:text-white"
          >
            <option value="">All Statuses</option>
            <option value="APPLIED">APPLIED</option>
            <option value="UNDER_REVIEW">UNDER REVIEW</option>
            <option value="APPROVED">APPROVED</option>
            <option value="DISBURSED">DISBURSED</option>
            <option value="CLOSED">CLOSED</option>
            <option value="REJECTED">REJECTED</option>
          </select>
        </div>

        {/* Type */}
        <div className="w-44">
          <label className="block text-[10px] font-bold text-gray-455 mb-1">Loan Type</label>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-full px-2 py-1.5 text-xs border rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-850 dark:text-white"
          >
            <option value="">All Types</option>
            <option value="PERSONAL">PERSONAL</option>
            <option value="HOME">HOME</option>
            <option value="VEHICLE">VEHICLE</option>
            <option value="EDUCATION">EDUCATION</option>
            <option value="GOLD">GOLD</option>
          </select>
        </div>
      </div>

      {/* Main Table */}
      <Table
        columns={columns}
        data={loans}
        pagination={true}
        filters={true}
        onExport={handleExportCSV}
      />

      {/* Approve Modal */}
      <Modal isOpen={approveModal} onClose={() => setApproveModal(false)} title="Approve & Disburse Loan">
        <div className="space-y-4">
          <p className="text-sm text-gray-650">Confirming approval will immediately disburse <strong>{selectedLoan && formatCurrency(selectedLoan.principalAmount)}</strong> to the customer's linked account.</p>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">Approval remarks</label>
            <input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Collateral verified, income checks passed."
              className="w-full px-3 py-2 text-sm border rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-850 dark:text-white"
            />
          </div>
          <div className="flex gap-2 justify-end pt-2">
            <button onClick={() => setApproveModal(false)} className="px-4 py-2 border rounded-lg text-xs">Cancel</button>
            <button onClick={handleApprove} disabled={submitting} className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-xs font-semibold">
              {submitting ? 'Disbursing...' : 'Approve & Disburse'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Reject Modal */}
      <Modal isOpen={rejectModal} onClose={() => setRejectModal(false)} title="Reject Loan Application">
        <div className="space-y-4">
          <p className="text-sm text-gray-650 font-medium text-danger">Are you sure you want to reject this application?</p>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">Rejection Remarks (Reason)</label>
            <input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Insufficient credit history, high DTI ratio."
              className="w-full px-3 py-2 text-sm border rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-850 dark:text-white"
            />
          </div>
          <div className="flex gap-2 justify-end pt-2">
            <button onClick={() => setRejectModal(false)} className="px-4 py-2 border rounded-lg text-xs">Cancel</button>
            <button onClick={handleReject} disabled={submitting} className="px-4 py-2 bg-danger hover:bg-red-750 text-white rounded-lg text-xs font-semibold">
              {submitting ? 'Rejecting...' : 'Reject Application'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default AdminLoans;
