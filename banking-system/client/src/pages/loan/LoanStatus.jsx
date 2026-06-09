import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../../services/api';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate, formatDateOnly } from '../../utils/formatDate';
import Badge from '../../components/Badge';
import toast from 'react-hot-toast';
import { ArrowLeft, Clock, ShieldCheck, CheckCircle2, ChevronRight, Landmark, CreditCard } from 'lucide-react';

export const LoanStatus = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [loan, setLoan] = useState(null);
  const [repayments, setRepayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLoanDetails = async () => {
      try {
        const loanRes = await API.get(`/loans/${id}`);
        setLoan(loanRes.data.loan);

        // Fetch repayments history
        const repRes = await API.get(`/loans/${id}/repayments`);
        setRepayments(repRes.data.repayments || []);
      } catch (err) {
        // Fallback mock
        setLoan({
          _id: id,
          loanId: 'LN1689234125',
          loanType: 'PERSONAL',
          principalAmount: 200000,
          interestRate: 11.5,
          tenureMonths: 24,
          emiAmount: 9368,
          status: 'DISBURSED',
          appliedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
          approvedAt: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000),
          disbursedAt: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000),
          remarks: 'Personal Loan Approved'
        });
      } finally {
        setLoading(false);
      }
    };
    fetchLoanDetails();
  }, [id]);

  if (loading) {
    return (
      <div className="flex justify-center p-12">
        <div className="w-8 h-8 border-4 border-secondary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!loan) return <p className="text-center text-gray-500">Loan profile not found.</p>;

  // Get active step index for timeline
  const getTimelineStep = () => {
    switch (loan.status) {
      case 'APPLIED': return 1;
      case 'UNDER_REVIEW': return 2;
      case 'APPROVED': return 3;
      case 'DISBURSED': return 4;
      case 'CLOSED': return 4; // also complete
      default: return 1;
    }
  };

  const currentStep = getTimelineStep();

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
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-primary dark:text-white flex items-center gap-2">
            {loan.loanType} Loan Account
            <Badge status={loan.status} />
          </h1>
          <p className="text-sm text-gray-500">Loan ID: {loan.loanId} • Linked Account: {loan.accountId?.accountNumber || 'Primary Account'}</p>
        </div>
        {loan.status === 'DISBURSED' && (
          <button
            onClick={() => navigate(`/customer/loans/${id}/repay`)}
            className="px-4 py-2 bg-secondary hover:bg-secondary-dark text-white rounded-lg text-xs font-semibold shadow-sm"
          >
            Repay EMI
          </button>
        )}
      </div>

      {/* Status timeline */}
      {loan.status !== 'REJECTED' && (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-150 dark:border-gray-700 shadow-sm p-6">
          <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-6">Application Progression Timeline</h3>
          
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative">
            {/* Step 1 */}
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className={`w-6 h-6 ${currentStep >= 1 ? 'text-success' : 'text-gray-300'}`} />
              <div>
                <p className="text-xs font-bold text-gray-800 dark:text-white">Applied</p>
                <p className="text-[10px] text-gray-400">{formatDateOnly(loan.appliedAt)}</p>
              </div>
            </div>
            
            <ChevronRight className="hidden md:block w-4 h-4 text-gray-300" />

            {/* Step 2 */}
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className={`w-6 h-6 ${currentStep >= 2 ? 'text-success' : 'text-gray-300'}`} />
              <div>
                <p className="text-xs font-bold text-gray-800 dark:text-white">Under Review</p>
                <p className="text-[10px] text-gray-400">{loan.appliedAt ? 'Processed' : 'Pending'}</p>
              </div>
            </div>

            <ChevronRight className="hidden md:block w-4 h-4 text-gray-300" />

            {/* Step 3 */}
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className={`w-6 h-6 ${currentStep >= 3 ? 'text-success' : 'text-gray-300'}`} />
              <div>
                <p className="text-xs font-bold text-gray-880 dark:text-white">Approved</p>
                <p className="text-[10px] text-gray-400">{loan.approvedAt ? formatDateOnly(loan.approvedAt) : 'Pending'}</p>
              </div>
            </div>

            <ChevronRight className="hidden md:block w-4 h-4 text-gray-300" />

            {/* Step 4 */}
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className={`w-6 h-6 ${currentStep >= 4 ? 'text-success' : 'text-gray-300'}`} />
              <div>
                <p className="text-xs font-bold text-gray-880 dark:text-white">Funds Disbursed</p>
                <p className="text-[10px] text-gray-400">{loan.disbursedAt ? formatDateOnly(loan.disbursedAt) : 'Pending'}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Details grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Core numbers */}
        <div className="md:col-span-2 bg-white dark:bg-gray-800 rounded-xl border border-gray-150 dark:border-gray-700 shadow-sm p-6 grid grid-cols-2 gap-6">
          <div>
            <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">Principal Amount</span>
            <p className="text-xl font-extrabold text-primary dark:text-secondary-light mt-0.5">{formatCurrency(loan.principalAmount)}</p>
          </div>
          <div>
            <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">Interest Rate</span>
            <p className="text-lg font-bold text-gray-800 dark:text-white mt-1">{loan.interestRate}% per annum</p>
          </div>
          <div>
            <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">Monthly Installment (EMI)</span>
            <p className="text-lg font-bold text-gray-800 dark:text-white mt-1">{formatCurrency(loan.emiAmount)}/month</p>
          </div>
          <div>
            <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">Loan Tenure</span>
            <p className="text-lg font-semibold text-gray-800 dark:text-white mt-1">{loan.tenureMonths} Months</p>
          </div>
        </div>

        {/* Remarks Card */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-150 dark:border-gray-700 shadow-sm p-6 flex flex-col justify-between">
          <div>
            <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider block mb-2">Remarks</span>
            <p className="text-xs text-gray-650 dark:text-gray-300 leading-relaxed italic">
              "{loan.remarks || 'No remarks provided.'}"
            </p>
          </div>
        </div>
      </div>

      {/* Repayments History */}
      <div className="p-6 bg-white dark:bg-gray-800 rounded-xl border border-gray-150 dark:border-gray-700 shadow-sm">
        <h4 className="text-sm font-semibold text-gray-800 dark:text-white mb-4">Repayments ledger</h4>
        {repayments.length > 0 ? (
          <div className="w-full overflow-x-auto scrollbar-thin">
            <table className="w-full text-left border-collapse min-w-[500px]">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-700/50 border-b border-gray-150 dark:border-gray-700">
                  <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Repayment ID</th>
                  <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Paid Amount</th>
                  <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Outstanding Balance</th>
                  <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Repayment Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {repayments.map((rep) => (
                  <tr key={rep._id || rep.repaymentId} className="hover:bg-gray-50/50 dark:hover:bg-gray-750/30">
                    <td className="px-6 py-4 text-sm font-mono font-medium text-gray-800 dark:text-white">{rep.repaymentId}</td>
                    <td className="px-6 py-4 text-sm font-semibold text-green-600">{formatCurrency(rep.paidAmount)}</td>
                    <td className="px-6 py-4 text-sm font-semibold text-gray-500">{formatCurrency(rep.remainingBalance)}</td>
                    <td className="px-6 py-4 text-xs text-gray-400">{formatDate(rep.paidAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-gray-400 text-center py-6">No repayments logged yet.</p>
        )}
      </div>
    </div>
  );
};

export default LoanStatus;
