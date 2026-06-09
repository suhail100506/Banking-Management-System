import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../../services/api';
import toast from 'react-hot-toast';
import { ArrowLeft, User, ShieldAlert, FileText, Check, X } from 'lucide-react';

export const KYCVerify = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchCustomer = async () => {
      try {
        const res = await API.get(`/users/${id}`);
        setCustomer(res.data.user);
      } catch (err) {
        toast.error('Failed to load customer details');
      } finally {
        setLoading(false);
      }
    };
    fetchCustomer();
  }, [id]);

  const handleUpdateStatus = async (status) => {
    setSubmitting(true);
    try {
      await API.patch(`/users/${id}/kyc`, { kycStatus: status, remarks });
      toast.success(`KYC Verification status set to ${status}`);
      navigate(`/admin/customers/${id}`);
    } catch (err) {
      toast.error('Failed to update KYC verification status');
    } finally {
      setSubmitting(false);
    }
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
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Back */}
      <div>
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-850 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-150 dark:border-gray-700 shadow-md p-6 space-y-6">
        <div className="flex items-center gap-3 border-b border-gray-100 dark:border-gray-700 pb-4">
          <div className="p-2.5 bg-secondary/10 dark:bg-secondary/20 text-secondary rounded-xl">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-primary dark:text-white">KYC Verification Portal</h2>
            <p className="text-xs text-gray-500">Review uploaded identification and verify user status.</p>
          </div>
        </div>

        {/* Customer details info */}
        <div className="p-4 bg-gray-50 dark:bg-gray-750/30 rounded-xl space-y-2.5 border text-sm">
          <p className="font-semibold text-gray-800 dark:text-white">Customer details:</p>
          <div className="flex justify-between">
            <span className="text-gray-400">Name:</span>
            <span className="font-semibold">{customer.fullName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Email:</span>
            <span>{customer.email}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Phone:</span>
            <span>{customer.phone}</span>
          </div>
        </div>

        {/* Dummy files list */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500">Uploaded KYC Documents</h4>
          <div className="p-4 bg-gray-50 dark:bg-gray-750/30 border border-dashed rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs">
              <FileText className="w-5 h-5 text-gray-450" />
              <div>
                <p className="font-semibold text-gray-800 dark:text-white">National_ID_Passport.pdf</p>
                <p className="text-gray-450 mt-0.5">PDF Document • 2.4 MB</p>
              </div>
            </div>
            <a href="#" onClick={(e) => { e.preventDefault(); toast.success('Opening file view...'); }} className="text-xs text-secondary font-semibold hover:underline">View Document</a>
          </div>
          <div className="p-4 bg-gray-50 dark:bg-gray-750/30 border border-dashed rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs">
              <FileText className="w-5 h-5 text-gray-450" />
              <div>
                <p className="font-semibold text-gray-800 dark:text-white">Address_Utility_Bill.jpg</p>
                <p className="text-gray-450 mt-0.5">JPEG Image • 1.8 MB</p>
              </div>
            </div>
            <a href="#" onClick={(e) => { e.preventDefault(); toast.success('Opening file view...'); }} className="text-xs text-secondary font-semibold hover:underline">View File</a>
          </div>
        </div>

        {/* Input remarks */}
        <div className="space-y-2">
          <label className="block text-xs font-bold uppercase tracking-wider text-gray-500">Verification remarks</label>
          <textarea
            rows={2}
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="Verified passport expiration date matches and utility bills are under 3 months old."
            className="w-full px-3 py-2 text-sm border rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none"
          />
        </div>

        {/* Buttons */}
        <div className="flex gap-3 pt-3 border-t border-gray-100 dark:border-gray-700">
          <button
            onClick={() => handleUpdateStatus('REJECTED')}
            disabled={submitting}
            className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 border border-red-200 dark:border-red-900/40 text-danger hover:bg-red-50 dark:hover:bg-red-950/20 font-semibold text-xs rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
            Reject Proofs
          </button>
          <button
            onClick={() => handleUpdateStatus('VERIFIED')}
            disabled={submitting}
            className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 bg-green-600 hover:bg-green-700 text-white font-semibold text-xs rounded-lg transition-colors"
          >
            <Check className="w-4 h-4" />
            Approve & Verify KYC
          </button>
        </div>
      </div>
    </div>
  );
};

export default KYCVerify;
