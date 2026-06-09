import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import toast from 'react-hot-toast';
import { ArrowLeft, User, Shield } from 'lucide-react';

export const EditUser = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('');
  const [branchId, setBranchId] = useState('');
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        const userRes = await API.get(`/users/${id}`);
        const userObj = userRes.data.user;
        setFullName(userObj.fullName);
        setPhone(userObj.phone);
        setRole(userObj.role);
        setBranchId(userObj.branchId?._id || userObj.branchId || '');

        const branchRes = await API.get('/settings/branches');
        setBranches(branchRes.data.branches || []);
      } catch (err) {
        toast.error('Failed to load user information');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!fullName || !phone) {
      toast.error('Name and phone are required');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        fullName,
        phone,
        branchId: branchId || null
      };
      
      if (currentUser.role === 'SUPER_ADMIN') {
        payload.role = role;
      }

      await API.patch(`/users/${id}`, payload);
      toast.success('User updated successfully!');
      navigate('/admin/users');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update user profile');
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

  const isSuperAdmin = currentUser.role === 'SUPER_ADMIN';

  return (
    <div className="max-w-2xl mx-auto space-y-6">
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

      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-150 dark:border-gray-700 shadow-md p-6">
        <div className="flex items-center gap-3 border-b border-gray-100 dark:border-gray-700 pb-4 mb-6">
          <div className="p-2.5 bg-secondary/10 dark:bg-secondary/20 text-secondary rounded-xl">
            <User className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-primary dark:text-white">Modify User Profile</h2>
            <p className="text-xs text-gray-500">Update system configuration and branch placements.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Full Name */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-250 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none"
            />
          </div>

          {/* Contact Phone */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Phone Number</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-250 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none"
            />
          </div>

          {/* Role (SUPER_ADMIN only) */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">System Role</label>
            <select
              value={role}
              disabled={!isSuperAdmin}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-250 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-750 text-gray-850 dark:text-white focus:outline-none disabled:opacity-60"
            >
              <option value="SUPER_ADMIN">SUPER_ADMIN</option>
              <option value="BANK_ADMIN">BANK_ADMIN</option>
              <option value="TELLER">TELLER</option>
              <option value="AUDITOR">AUDITOR</option>
              <option value="CUSTOMER">CUSTOMER</option>
            </select>
            {!isSuperAdmin && (
              <p className="text-[10px] text-gray-400 mt-1">Requires Super Admin access to adjust user security roles.</p>
            )}
          </div>

          {/* Branch Assignment */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">Assigned Branch</label>
            <select
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-250 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-750 text-gray-855 dark:text-white focus:outline-none"
            >
              <option value="">No Branch / Central Operations</option>
              {branches.map(b => (
                <option key={b._id} value={b._id}>{b.branchName} ({b.branchCode})</option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 bg-secondary hover:bg-secondary-dark text-white font-semibold rounded-lg shadow-md disabled:opacity-50 transition-colors mt-4"
          >
            {submitting ? 'Saving changes...' : 'Save User Settings'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default EditUser;
