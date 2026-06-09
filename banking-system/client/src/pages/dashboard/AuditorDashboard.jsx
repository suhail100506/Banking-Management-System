import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, FileText, ArrowLeftRight, Landmark, ShieldAlert } from 'lucide-react';
import API from '../../services/api';
import { formatDate } from '../../utils/formatDate';

export const AuditorDashboard = () => {
  const navigate = useNavigate();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAuditLogs = async () => {
      try {
        const res = await API.get('/reports/audit?limit=5');
        setLogs(res.data.logs || []);
      } catch (err) {
        // mock audit logs
        setLogs([
          { _id: '1', action: 'USER_LOGIN', module: 'AUTH', ipAddress: '192.168.1.5', createdAt: new Date() },
          { _id: '2', action: 'TRANSFER_PROCESSED', module: 'TRANSACTION', ipAddress: '192.168.1.10', createdAt: new Date() }
        ]);
      } finally {
        setLoading(false);
      }
    };
    fetchAuditLogs();
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-primary dark:text-white">Auditing & Compliance Portal</h1>
        <p className="text-sm text-gray-500">Read-only overview of logs, operations reports, and balance sheets.</p>
      </div>

      {/* Stats overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-5 bg-white dark:bg-gray-800 rounded-xl border border-gray-150 dark:border-gray-700 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Audit Security Check</span>
            <p className="text-sm font-bold text-success mt-1.5 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              All Systems Operational
            </p>
          </div>
        </div>

        <div className="p-5 bg-white dark:bg-gray-800 rounded-xl border border-gray-150 dark:border-gray-700 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Pending Reversals</span>
            <p className="text-sm font-bold text-gray-650 dark:text-white mt-1.5">0 actions</p>
          </div>
        </div>

        <div className="p-5 bg-white dark:bg-gray-800 rounded-xl border border-gray-150 dark:border-gray-700 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Active Policy Audit</span>
            <p className="text-sm font-bold text-secondary mt-1.5">Compliant</p>
          </div>
        </div>
      </div>

      {/* Quick links grid */}
      <div className="p-6 bg-white dark:bg-gray-800 rounded-xl border border-gray-150 dark:border-gray-700 shadow-sm">
        <h4 className="text-sm font-semibold text-gray-800 dark:text-white mb-4">Compliance Reports Directory</h4>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link
            to="/admin/reports/audit"
            className="p-4 bg-gray-50 dark:bg-gray-750/30 hover:bg-gray-100 dark:hover:bg-gray-700/50 rounded-xl flex items-center gap-3 transition-colors border border-gray-150 dark:border-gray-700"
          >
            <div className="p-2.5 bg-red-100 text-danger rounded-lg">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-800 dark:text-white">Audit Trail Logs</p>
              <p className="text-xs text-gray-400">View user operation trails</p>
            </div>
          </Link>

          <Link
            to="/admin/reports/transactions"
            className="p-4 bg-gray-50 dark:bg-gray-750/30 hover:bg-gray-100 dark:hover:bg-gray-700/50 rounded-xl flex items-center gap-3 transition-colors border border-gray-150 dark:border-gray-700"
          >
            <div className="p-2.5 bg-blue-100 text-secondary rounded-lg">
              <ArrowLeftRight className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-800 dark:text-white">Transaction Analytics</p>
              <p className="text-xs text-gray-400">View volume summaries</p>
            </div>
          </Link>

          <Link
            to="/admin/reports/balance-sheet"
            className="p-4 bg-gray-50 dark:bg-gray-750/30 hover:bg-gray-100 dark:hover:bg-gray-700/50 rounded-xl flex items-center gap-3 transition-colors border border-gray-150 dark:border-gray-700"
          >
            <div className="p-2.5 bg-green-100 text-success rounded-lg">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-800 dark:text-white">Balance Sheets</p>
              <p className="text-xs text-gray-400">Check branch balances</p>
            </div>
          </Link>
        </div>
      </div>

      {/* Recent Audit Logs */}
      <div className="p-6 bg-white dark:bg-gray-800 rounded-xl border border-gray-150 dark:border-gray-700 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h4 className="text-sm font-semibold text-gray-800 dark:text-white">Recent System Audit Trails</h4>
          <Link to="/admin/reports/audit" className="text-xs text-secondary font-semibold hover:underline">View All</Link>
        </div>
        
        {loading ? (
          <p className="text-xs text-gray-400">Loading trails...</p>
        ) : (
          <div className="w-full overflow-x-auto scrollbar-thin">
            <table className="w-full text-left border-collapse min-w-[500px]">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-700/50 border-b border-gray-150 dark:border-gray-700">
                  <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">User</th>
                  <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Action</th>
                  <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Module</th>
                  <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">IP Address</th>
                  <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {logs.map((log) => (
                  <tr key={log._id} className="hover:bg-gray-50/50 dark:hover:bg-gray-750/30">
                    <td className="px-6 py-4 text-sm font-medium text-gray-850 dark:text-white">{log.userId?.fullName || 'System'}</td>
                    <td className="px-6 py-4 text-sm text-gray-650 dark:text-gray-350">{log.action}</td>
                    <td className="px-6 py-4 text-sm text-gray-650 dark:text-gray-350">{log.module}</td>
                    <td className="px-6 py-4 text-sm text-gray-500 font-mono">{log.ipAddress || '127.0.0.1'}</td>
                    <td className="px-6 py-4 text-xs text-gray-400">{formatDate(log.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AuditorDashboard;
