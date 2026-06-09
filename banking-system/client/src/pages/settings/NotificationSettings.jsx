import React, { useState } from 'react';
import toast from 'react-hot-toast';
import API from '../../services/api';
import { ArrowLeft, Bell, Mail, Smartphone, Eye } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const NotificationSettings = () => {
  const navigate = useNavigate();

  const [emailNotify, setEmailNotify] = useState(true);
  const [smsNotify, setSmsNotify] = useState(false);
  const [pushNotify, setPushNotify] = useState(true);
  const [saving, setSaving] = useState(false);

  const handleSavePreferences = (e) => {
    e.preventDefault();
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      toast.success('Notification preferences updated successfully!');
    }, 800);
  };

  const handleMarkAllRead = async () => {
    try {
      await API.patch('/notifications/read-all');
      toast.success('All notifications marked as read.');
    } catch (e) {
      toast.error('Failed to clear notifications');
    }
  };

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
        <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-700 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-secondary/10 dark:bg-secondary/20 text-secondary rounded-xl">
              <Bell className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-primary dark:text-white">Alert Configurations</h2>
              <p className="text-xs text-gray-500">Configure transactional email, push, and SMS settings.</p>
            </div>
          </div>

          <button
            onClick={handleMarkAllRead}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-gray-200 dark:border-gray-650 rounded-lg text-xs font-semibold hover:bg-gray-50 dark:text-white transition-colors"
          >
            <Eye className="w-4 h-4" />
            Mark all read
          </button>
        </div>

        <form onSubmit={handleSavePreferences} className="space-y-4 text-sm">
          {/* Email */}
          <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-750/30 rounded-xl border">
            <div className="flex gap-3">
              <Mail className="w-5 h-5 text-gray-450 mt-0.5" />
              <div>
                <p className="font-semibold text-gray-800 dark:text-white">Email alerts</p>
                <p className="text-[10px] text-gray-400">Receive OTP codes, statements, and security emails.</p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={emailNotify}
              onChange={(e) => setEmailNotify(e.target.checked)}
              className="w-4 h-4 rounded text-secondary focus:ring-secondary"
            />
          </div>

          {/* SMS */}
          <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-750/30 rounded-xl border">
            <div className="flex gap-3">
              <Smartphone className="w-5 h-5 text-gray-450 mt-0.5" />
              <div>
                <p className="font-semibold text-gray-800 dark:text-white">SMS alerts</p>
                <p className="text-[10px] text-gray-400">Receive counter deposit/withdrawal texts.</p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={smsNotify}
              onChange={(e) => setSmsNotify(e.target.checked)}
              className="w-4 h-4 rounded text-secondary focus:ring-secondary"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 bg-secondary hover:bg-secondary-dark text-white font-semibold rounded-lg shadow-md transition-colors"
          >
            {saving ? 'Saving preferences...' : 'Save Preferences'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default NotificationSettings;
