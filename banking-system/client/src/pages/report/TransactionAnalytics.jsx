import React, { useState, useEffect } from 'react';
import API from '../../services/api';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, BarChart, Bar, Cell } from 'recharts';
import { formatCurrency } from '../../utils/formatCurrency';
import { ArrowLeft, ArrowLeftRight, Download } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

export const TransactionAnalytics = () => {
  const navigate = useNavigate();
  const [data, setData] = useState({
    byType: [],
    byStatus: [],
    dailyStats: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const res = await API.get('/reports/transactions');
        setData(res.data);
      } catch (err) {
        // Fallback mock
        setData({
          byType: [
            { _id: 'DEPOSIT', totalVolume: 1200000, count: 20 },
            { _id: 'WITHDRAWAL', totalVolume: 400000, count: 12 },
            { _id: 'TRANSFER', totalVolume: 800000, count: 15 }
          ],
          byStatus: [
            { _id: 'SUCCESS', totalVolume: 2200000, count: 45 },
            { _id: 'FAILED', totalVolume: 20000, count: 2 }
          ],
          dailyStats: [
            { _id: '2026-06-01', totalVolume: 50000 },
            { _id: '2026-06-02', totalVolume: 80000 },
            { _id: '2026-06-03', totalVolume: 45000 },
            { _id: '2026-06-04', totalVolume: 120000 },
            { _id: '2026-06-05', totalVolume: 90000 },
            { _id: '2026-06-06', totalVolume: 110000 }
          ]
        });
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  const handleExportCSV = () => {
    window.open('http://localhost:5000/api/reports/export/csv?reportType=transactions', '_blank');
    toast.success('Downloading Transaction Logs CSV Sheet...');
  };

  const colors = ['#1E3A5F', '#2E86AB', '#27AE60', '#F39C12', '#E74C3C'];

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
            <ArrowLeftRight className="w-6 h-6 text-secondary" />
            Transaction Analytics Portal
          </h1>
          <p className="text-sm text-gray-500">Live indicators of deposit, withdrawal, and outward transfer flows.</p>
        </div>
        <button
          onClick={handleExportCSV}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-secondary hover:bg-secondary-dark text-white rounded-lg text-xs font-semibold shadow-sm transition-colors"
        >
          <Download className="w-4 h-4" />
          Export CSV Log Sheet
        </button>
      </div>

      {/* Charts section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Daily Stats Area Chart */}
        <div className="lg:col-span-2 p-5 bg-white dark:bg-gray-800 rounded-xl border border-gray-150 dark:border-gray-700 shadow-sm flex flex-col h-80">
          <h4 className="text-sm font-semibold text-gray-800 dark:text-white mb-4">Daily Volume Statistics (INR)</h4>
          <div className="flex-1 w-full min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.dailyStats}>
                <XAxis dataKey="_id" />
                <YAxis />
                <Tooltip formatter={(value) => formatCurrency(value)} />
                <Area type="monotone" dataKey="totalVolume" stroke="#2E86AB" fill="#2E86AB" fillOpacity={0.1} strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Volume by Type Bar Chart */}
        <div className="p-5 bg-white dark:bg-gray-800 rounded-xl border border-gray-150 dark:border-gray-700 shadow-sm flex flex-col h-80">
          <h4 className="text-sm font-semibold text-gray-800 dark:text-white mb-4">Volume by Operations Type</h4>
          <div className="flex-1 w-full min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.byType}>
                <XAxis dataKey="_id" />
                <YAxis />
                <Tooltip formatter={(value) => formatCurrency(value)} />
                <Bar dataKey="totalVolume" radius={[4, 4, 0, 0]}>
                  {data.byType.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TransactionAnalytics;
