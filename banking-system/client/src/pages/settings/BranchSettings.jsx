import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import API from '../../services/api';
import toast from 'react-hot-toast';
import { ArrowLeft, Landmark, Settings } from 'lucide-react';

export const BranchSettings = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [branch, setBranch] = useState(null);
  const [branchName, setBranchName] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [pincode, setPincode] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchBranch = async () => {
      try {
        const res = await API.get('/settings/branches');
        const activeBranch = res.data.branches?.find(
          b => b._id.toString() === user.branchId?.toString()
        );
        if (activeBranch) {
          setBranch(activeBranch);
          setBranchName(activeBranch.branchName);
          setStreet(activeBranch.address.street);
          setCity(activeBranch.address.city);
          setState(activeBranch.address.state);
          setPincode(activeBranch.address.pincode);
        }
      } catch (err) {
        toast.error('Failed to load branch settings profile');
      } finally {
        setLoading(false);
      }
    };
    if (user?.branchId) {
      fetchBranch();
    } else {
      setLoading(false);
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!branch) return;

    setSubmitting(true);
    try {
      await API.patch(`/settings/branches/${branch._id}`, {
        branchName,
        address: { street, city, state, pincode, country: 'India' }
      });
      toast.success('Branch settings updated successfully!');
    } catch (err) {
      toast.error('Failed to update branch info');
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

  if (!branch) {
    return (
      <div className="p-6 text-center text-gray-500">
        You are not assigned to a branch profile. Central admin has no local branch settings.
      </div>
    );
  }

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

      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-150 dark:border-gray-700 shadow-md p-6">
        <div className="flex items-center gap-3 border-b border-gray-100 dark:border-gray-700 pb-4 mb-6">
          <div className="p-2.5 bg-secondary/10 dark:bg-secondary/20 text-secondary rounded-xl">
            <Landmark className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-primary dark:text-white">Branch Profile Settings</h2>
            <p className="text-xs text-gray-500">Update local address, codes, and details for {branch.branchName}.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          {/* Branch Name */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Branch Profile Name</label>
            <input
              type="text"
              value={branchName}
              onChange={(e) => setBranchName(e.target.value)}
              className="w-full px-3 py-2 border border-gray-250 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-805 dark:text-white focus:outline-none"
            />
          </div>

          {/* Branch Code (Read Only) */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Branch Code (System Key)</label>
            <input
              type="text"
              value={branch.branchCode}
              disabled
              className="w-full px-3 py-2 border rounded-lg bg-gray-100 dark:bg-gray-750 text-gray-400 cursor-not-allowed"
            />
          </div>

          {/* Address Street */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Street Address</label>
            <input
              type="text"
              value={street}
              onChange={(e) => setStreet(e.target.value)}
              className="w-full px-3 py-2 border border-gray-250 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-805 dark:text-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            {/* City */}
            <div>
              <label className="block text-[10px] font-bold text-gray-450 mb-1">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-1.5 text-xs border border-gray-200 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-805 dark:text-white"
              />
            </div>

            {/* State */}
            <div>
              <label className="block text-[10px] font-bold text-gray-450 mb-1">State</label>
              <input
                type="text"
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="w-full px-3 py-1.5 text-xs border border-gray-200 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-805 dark:text-white"
              />
            </div>

            {/* Pincode */}
            <div>
              <label className="block text-[10px] font-bold text-gray-450 mb-1">Pincode</label>
              <input
                type="text"
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                className="w-full px-3 py-1.5 text-xs border border-gray-200 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-805 dark:text-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 bg-secondary hover:bg-secondary-dark text-white font-semibold rounded-lg shadow-md disabled:opacity-50 transition-colors mt-4"
          >
            {submitting ? 'Saving settings...' : 'Save Branch Details'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default BranchSettings;
