import React, { useState, useEffect } from 'react';
import API from '../../services/api';
import Table from '../../components/Table';
import Badge from '../../components/Badge';
import { formatDateOnly } from '../../utils/formatDate';
import toast from 'react-hot-toast';
import { Search, Edit, Trash2, Power } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const UsersList = () => {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [roleFilter, setRoleFilter] = useState('');
  const [branchFilter, setBranchFilter] = useState('');
  const [search, setSearch] = useState('');

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await API.get('/users', {
        params: {
          role: roleFilter || undefined,
          branchId: branchFilter || undefined,
          search: search || undefined,
          page
        }
      });
      setUsers(res.data.users || []);
      setTotalPages(res.data.totalPages || 1);
    } catch (err) {
      toast.error('Failed to load system users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [roleFilter, branchFilter, page]);

  useEffect(() => {
    const fetchBranches = async () => {
      try {
        const res = await API.get('/settings/branches');
        setBranches(res.data.branches || []);
      } catch (err) {
        // ignore
      }
    };
    fetchBranches();
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchUsers();
  };

  const handleToggleActive = async (userObj) => {
    try {
      const res = await API.patch(`/users/${userObj._id}`, {
        isActive: !userObj.isActive
      });
      toast.success(res.data.message || 'User status updated successfully');
      fetchUsers();
    } catch (err) {
      toast.error('Failed to toggle active status');
    }
  };

  const handleSoftDelete = async (id) => {
    if (!window.confirm('Are you sure you want to soft-delete this user? All associated accounts will also be CLOSED.')) {
      return;
    }
    try {
      await API.delete(`/users/${id}`);
      toast.success('User soft-deleted successfully!');
      fetchUsers();
    } catch (err) {
      toast.error('Failed to delete user');
    }
  };

  const columns = [
    { key: 'fullName', label: 'Full Name', sortable: true },
    { key: 'email', label: 'Email', sortable: true },
    { key: 'phone', label: 'Phone', sortable: true },
    { 
      key: 'role', 
      label: 'Role', 
      sortable: true,
      render: (val) => <span className="font-semibold text-xs text-secondary">{val}</span>
    },
    { 
      key: 'branch', 
      label: 'Branch',
      render: (_, row) => <span>{row.branchId?.branchName || 'System'}</span>
    },
    { 
      key: 'isActive', 
      label: 'Active', 
      render: (val, row) => (
        <button
          onClick={() => handleToggleActive(row)}
          className={`inline-flex p-1.5 rounded-full transition-colors ${
            val ? 'bg-green-100 text-green-700 hover:bg-green-200' : 'bg-red-100 text-red-700 hover:bg-red-200'
          }`}
          title={val ? 'Deactivate' : 'Activate'}
        >
          <Power className="w-4 h-4" />
        </button>
      )
    },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      render: (_, row) => (
        <div className="flex gap-1.5">
          <button
            onClick={() => navigate(`/admin/users/${row._id}/edit`)}
            className="p-1 text-gray-500 hover:text-secondary rounded-lg hover:bg-gray-105"
            title="Edit User"
          >
            <Edit className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleSoftDelete(row._id)}
            className="p-1 text-gray-400 hover:text-danger rounded-lg hover:bg-gray-105"
            title="Delete User"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-primary dark:text-white">User Registry Management</h1>
        <p className="text-sm text-gray-500">Deactivate active logins, soft-delete users, and update roles.</p>
      </div>

      {/* Filters Form */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-150 dark:border-gray-700 shadow-sm p-4 flex flex-wrap gap-4 items-end">
        {/* Search */}
        <form onSubmit={handleSearchSubmit} className="flex-1 min-w-[240px] flex gap-2">
          <div className="relative flex-1">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-gray-400">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email, or phone..."
              className="w-full pl-9 pr-4 py-1.5 text-xs border border-gray-250 dark:border-gray-650 rounded-lg bg-gray-50 dark:bg-gray-700 dark:text-white focus:outline-none"
            />
          </div>
          <button type="submit" className="px-3 py-1.5 bg-secondary hover:bg-secondary-dark text-white rounded-lg text-xs font-semibold">
            Search
          </button>
        </form>

        {/* Role */}
        <div className="w-36">
          <label className="block text-[10px] font-bold text-gray-450 mb-1">Role Type</label>
          <select
            value={roleFilter}
            onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}
            className="w-full px-2 py-1.5 text-xs border rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-850 dark:text-white"
          >
            <option value="">All Roles</option>
            <option value="SUPER_ADMIN">SUPER ADMIN</option>
            <option value="BANK_ADMIN">BANK ADMIN</option>
            <option value="TELLER">TELLER</option>
            <option value="AUDITOR">AUDITOR</option>
            <option value="CUSTOMER">CUSTOMER</option>
          </select>
        </div>

        {/* Branch */}
        <div className="w-40">
          <label className="block text-[10px] font-bold text-gray-450 mb-1">Branch</label>
          <select
            value={branchFilter}
            onChange={(e) => { setBranchFilter(e.target.value); setPage(1); }}
            className="w-full px-2 py-1.5 text-xs border rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-850 dark:text-white"
          >
            <option value="">All Branches</option>
            {branches.map(b => (
              <option key={b._id} value={b._id}>{b.branchName}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Table grid */}
      <Table
        columns={columns}
        data={users}
        pagination={false}
        filters={false}
      />

      {/* Paging */}
      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 mt-4">
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-3 py-1.5 text-xs border rounded-lg disabled:opacity-40"
          >
            Prev
          </button>
          <span className="text-xs text-gray-500">Page {page} of {totalPages}</span>
          <button
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="px-3 py-1.5 text-xs border rounded-lg disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default UsersList;
