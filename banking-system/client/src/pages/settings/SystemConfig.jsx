import React, { useState, useEffect } from 'react';
import API from '../../services/api';
import toast from 'react-hot-toast';
import { ArrowLeft, Settings, Coins, ShieldAlert } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const SystemConfig = () => {
  const navigate = useNavigate();
  const [bankName, setBankName] = useState('Apex Global Bank');
  const [timezone, setTimezone] = useState('IST');
  const [maintenanceMode, setMaintenanceMode] = useState(false);

  // Fee Config States
  const [transferFee, setTransferFee] = useState(0);
  const [atmFee, setAtmFee] = useState(0);
  const [maintenanceFee, setMaintenanceFee] = useState(0);

  const [loading, setLoading] = useState(true);
  const [savingConfig, setSavingConfig] = useState(false);
  const [savingFees, setSavingFees] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const configRes = await API.get('/settings/config');
        setBankName(configRes.data.config.bankName);
        setTimezone(configRes.data.config.timezone);
        setMaintenanceMode(configRes.data.config.maintenanceMode);

        const feeRes = await API.get('/settings/fees');
        const fees = feeRes.data.fees || [];
        setTransferFee(fees.find(f => f.feeType === 'TRANSFER_FEE')?.amount || 0);
        setAtmFee(fees.find(f => f.feeType === 'ATM_FEE')?.amount || 0);
        setMaintenanceFee(fees.find(f => f.feeType === 'MAINTENANCE_FEE')?.amount || 0);
      } catch (err) {
        toast.error('Failed to load system configs');
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      await API.patch('/settings/config', { bankName, timezone, maintenanceMode });
      toast.success('Core system configuration saved!');
    } catch (e) {
      toast.error('Failed to save core configs');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleSaveFees = async (e) => {
    e.preventDefault();
    setSavingFees(true);
    try {
      await API.patch('/settings/fees/TRANSFER_FEE', { amount: transferFee });
      await API.patch('/settings/fees/ATM_FEE', { amount: atmFee });
      await API.patch('/settings/fees/MAINTENANCE_FEE', { amount: maintenanceFee });
      toast.success('Fee policies updated successfully!');
    } catch (e) {
      toast.error('Failed to update fee policies');
    } finally {
      setSavingFees(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center p-12">
        <div className="w-8 h-8 border-4 border-secondary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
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
          <Settings className="w-6 h-6 text-secondary" />
          System Settings & Fee Policies
        </h1>
        <p className="text-sm text-gray-500">Configure core metadata, system maintenance flags, and transaction fees.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Core Config Form */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-150 dark:border-gray-700 shadow-sm p-6 space-y-4">
          <h3 className="text-sm font-semibold text-gray-850 dark:text-white flex items-center gap-2 border-b border-gray-100 dark:border-gray-700 pb-2.5">
            <Settings className="w-5 h-5 text-secondary" />
            Core Bank configuration
          </h3>

          <form onSubmit={handleSaveConfig} className="space-y-4 text-sm">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-505 mb-1">Bank Name</label>
              <input
                type="text"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-505 mb-1">System Timezone</label>
              <input
                type="text"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between p-3 bg-red-50/50 dark:bg-red-950/10 border rounded-lg">
              <div>
                <p className="font-semibold text-danger">Maintenance Mode</p>
                <p className="text-[10px] text-gray-400 mt-0.5">Locks system counters for customer transactions.</p>
              </div>
              <input
                type="checkbox"
                checked={maintenanceMode}
                onChange={(e) => setMaintenanceMode(e.target.checked)}
                className="w-4 h-4 text-danger rounded border-gray-300"
              />
            </div>

            <button
              type="submit"
              disabled={savingConfig}
              className="px-4 py-2 bg-secondary hover:bg-secondary-dark text-white rounded-lg font-semibold text-xs transition-colors"
            >
              {savingConfig ? 'Saving...' : 'Save Config'}
            </button>
          </form>
        </div>

        {/* Fee configs Form */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-150 dark:border-gray-700 shadow-sm p-6 space-y-4">
          <h3 className="text-sm font-semibold text-gray-850 dark:text-white flex items-center gap-2 border-b border-gray-100 dark:border-gray-700 pb-2.5">
            <Coins className="w-5 h-5 text-secondary" />
            Transaction Fee Policies
          </h3>

          <form onSubmit={handleSaveFees} className="space-y-4 text-sm">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-505 mb-1">Transfer Processing Fee (INR)</label>
              <input
                type="number"
                value={transferFee}
                onChange={(e) => setTransferFee(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 border rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-505 mb-1">ATM Cash Withdrawal Fee (INR)</label>
              <input
                type="number"
                value={atmFee}
                onChange={(e) => setAtmFee(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 border rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-505 mb-1">Annual Maintenance Fee (INR)</label>
              <input
                type="number"
                value={maintenanceFee}
                onChange={(e) => setMaintenanceFee(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 border rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={savingFees}
              className="px-4 py-2 bg-secondary hover:bg-secondary-dark text-white rounded-lg font-semibold text-xs transition-colors"
            >
              {savingFees ? 'Saving...' : 'Update Fee configs'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default SystemConfig;
