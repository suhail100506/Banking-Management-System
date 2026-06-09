import React, { useState, useEffect } from 'react';
import API from '../../services/api';
import Table from '../../components/Table';
import { formatDate } from '../../utils/formatDate';
import toast from 'react-hot-toast';
import { ArrowLeft, Terminal, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const SystemLogsReport = () => {
  const navigate = useNavigate();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    const fetchLogs = async () => {
      setLoading(true);
      try {
        const res = await API.get('/reports/audit', {
          params: {
            limit: 20,
            page
          }
        });
        setLogs(res.data.logs || []);
        setTotalPages(res.data.totalPages || 1);
      } catch (err) {
        toast.error('Failed to query system logs');
      } finally {
        setLoading(false);
      }
    };
    fetchLogs();
  }, [page]);

  const columns = [
    { 
      key: 'timestamp', 
      label: 'Timestamp', 
      render: (_, row) => <span className="font-mono text-xs text-gray-400">{formatDate(row.createdAt)}</span>
    },
    { 
      key: 'userId', 
      label: 'Agent ID',
      render: (val) => <span className="font-mono text-xs text-secondary-light">{val?._id || 'SYSTEM'}</span>
    },
    { 
      key: 'action', 
      label: 'Event Type',
      render: (val) => (
        <span className={`px-2 py-0.5 rounded text-[10px] font-bold tracking-wide ${
          val.includes('FAIL') || val.includes('REJECT') ? 'bg-red-900/20 text-danger' : 'bg-gray-700/50 text-gray-300'
        }`}>
          {val}
        </span>
      )
    },
    { 
      key: 'metadata', 
      label: 'Operation Parameters', 
      render: (val) => <pre className="text-[10px] font-mono leading-tight max-w-sm overflow-x-auto select-all p-1.5 bg-gray-900 text-green-400 rounded border border-gray-700">{JSON.stringify(val || {}, null, 2)}</pre>
    }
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
          <Terminal className="w-6 h-6 text-danger animate-pulse" />
          System Logs Console
        </h1>
        <p className="text-sm text-gray-500">Security event streams, session blacklists, and raw database events.</p>
      </div>

      {/* Overview status box */}
      <div className="p-4 bg-gray-900 border border-gray-750 text-green-400 rounded-xl font-mono text-xs flex gap-3">
        <AlertCircle className="w-5 h-5 flex-shrink-0 text-yellow-500" />
        <div className="space-y-1">
          <p className="font-semibold text-white">Log stream active - listening on port 5000</p>
          <p className="text-gray-400">All authenticated endpoints log mutations using auditLogger.js middleware.</p>
        </div>
      </div>

      {/* Table grid */}
      <Table
        columns={columns}
        data={logs}
        pagination={false}
        filters={false}
      />

      {/* Pagination */}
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

export default SystemLogsReport;
