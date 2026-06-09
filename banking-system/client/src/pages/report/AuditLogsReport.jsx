import React, { useState, useEffect } from 'react';
import API from '../../services/api';
import Table from '../../components/Table';
import { formatDate } from '../../utils/formatDate';
import toast from 'react-hot-toast';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const AuditLogsReport = () => {
  const navigate = useNavigate();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [moduleFilter, setModuleFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await API.get('/reports/audit', {
        params: {
          module: moduleFilter || undefined,
          action: actionFilter || undefined,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
          page
        }
      });
      setLogs(res.data.logs || []);
      setTotalPages(res.data.totalPages || 1);
    } catch (err) {
      toast.error('Failed to load audit logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [moduleFilter, actionFilter, page]);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchLogs();
  };

  const handleExportCSV = () => {
    window.open('http://localhost:5000/api/reports/export/csv?reportType=audit', '_blank');
    toast.success('Downloading Audit Trails CSV Sheet...');
  };

  const columns = [
    { 
      key: 'user', 
      label: 'Initiator',
      render: (_, row) => (
        <div>
          <p className="font-semibold text-gray-800 dark:text-white">{row.userId?.fullName || 'System'}</p>
          <p className="text-[10px] text-gray-400 font-bold uppercase">{row.userId?.role || 'SYSTEM'}</p>
        </div>
      )
    },
    { key: 'action', label: 'Action Perform', sortable: true },
    { key: 'module', label: 'Module', sortable: true },
    { key: 'ipAddress', label: 'IP Address', fontMono: true },
    { key: 'createdAt', label: 'Timestamp', render: (val) => formatDate(val) }
  ];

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
      <div>
        <h1 className="text-2xl font-bold text-primary dark:text-white flex items-center gap-2">
          <ShieldAlert className="w-6 h-6 text-secondary" />
          Security Audit Trails Log
        </h1>
        <p className="text-sm text-gray-500">Compliance records tracking all state modifications on bank collections.</p>
      </div>

      {/* Filters Form */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-150 dark:border-gray-700 shadow-sm p-4">
        <form onSubmit={handleFilterSubmit} className="grid grid-cols-1 sm:grid-cols-5 gap-4 items-end">
          <div>
            <label className="block text-[10px] font-bold text-gray-450 mb-1">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-2 py-1.5 text-xs border rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-850 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-gray-450 mb-1">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-2 py-1.5 text-xs border rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-855 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-gray-450 mb-1">Module</label>
            <select
              value={moduleFilter}
              onChange={(e) => setModuleFilter(e.target.value)}
              className="w-full px-2 py-1.5 text-xs border rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-850 dark:text-white"
            >
              <option value="">All Modules</option>
              <option value="AUTH">AUTH</option>
              <option value="ACCOUNT">ACCOUNT</option>
              <option value="TRANSACTION">TRANSACTION</option>
              <option value="LOAN">LOAN</option>
              <option value="SETTINGS">SETTINGS</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-gray-450 mb-1">Action</label>
            <input
              type="text"
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              placeholder="e.g. USER_LOGIN"
              className="w-full px-2.5 py-1.5 text-xs border rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white"
            />
          </div>

          <button type="submit" className="w-full py-2 bg-secondary hover:bg-secondary-dark text-white rounded-lg text-xs font-semibold">
            Query Trails
          </button>
        </form>
      </div>

      {/* Main Table */}
      <Table
        columns={columns}
        data={logs}
        pagination={false}
        filters={false}
        onExport={handleExportCSV}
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

export default AuditLogsReport;
