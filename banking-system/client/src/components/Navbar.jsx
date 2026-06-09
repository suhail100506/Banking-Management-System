import React, { useContext, useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { ThemeContext } from '../context/ThemeContext';
import { Bell, Sun, Moon, LogOut, Menu, User as UserIcon } from 'lucide-react';
import API from '../services/api';

export const Navbar = ({ onMenuClick }) => {
  const { user, logout } = useAuth();
  const { darkMode, toggleDarkMode } = useContext(ThemeContext);
  const [notifications, setNotifications] = useState([]);
  const [showNotif, setShowNotif] = useState(false);

  const fetchNotifications = async () => {
    try {
      const res = await API.get('/notifications');
      setNotifications(res.data.notifications || []);
    } catch (err) {
      // ignore
    }
  };

  useEffect(() => {
    if (user) {
      fetchNotifications();
      const interval = setInterval(fetchNotifications, 30000); // refresh every 30s
      return () => clearInterval(interval);
    }
  }, [user]);

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const handleMarkAllRead = async () => {
    try {
      await API.patch('/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    } catch (e) {
      // ignore
    }
  };

  return (
    <header className="sticky top-0 z-40 flex items-center justify-between w-full h-16 px-6 bg-white dark:bg-gray-800 border-b border-gray-150 dark:border-gray-700 shadow-sm transition-all duration-200">
      {/* Sidebar Toggle for Mobile */}
      <div className="flex items-center gap-4">
        <button 
          onClick={onMenuClick}
          className="p-1.5 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-white rounded-lg lg:hidden transition-colors"
        >
          <Menu className="w-6 h-6" />
        </button>
        <div className="flex items-center gap-2">
          <span className="font-extrabold text-xl tracking-tight text-primary dark:text-secondary-light">
            APEX<span className="text-secondary font-medium">BANK</span>
          </span>
        </div>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-4">
        {/* Dark Mode Toggle */}
        <button 
          onClick={toggleDarkMode}
          className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-white rounded-full hover:bg-gray-100 dark:hover:bg-gray-750 transition-all-300"
        >
          {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>

        {/* Notifications */}
        {user && (
          <div className="relative">
            <button 
              onClick={() => setShowNotif(!showNotif)}
              className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-white rounded-full hover:bg-gray-100 dark:hover:bg-gray-750 relative transition-all-300"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-danger text-[9px] font-bold text-white ring-2 ring-white dark:ring-gray-800">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Dropdown menu */}
            {showNotif && (
              <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-gray-800 border border-gray-150 dark:border-gray-700 rounded-xl shadow-xl z-50 overflow-hidden flex flex-col max-h-96">
                <div className="flex items-center justify-between p-4 border-b border-gray-150 dark:border-gray-700 bg-gray-50 dark:bg-gray-750/50">
                  <span className="font-semibold text-sm text-gray-800 dark:text-white">Notifications</span>
                  {unreadCount > 0 && (
                    <button 
                      onClick={handleMarkAllRead}
                      className="text-xs text-secondary hover:text-secondary-dark font-medium transition-colors"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="overflow-y-auto flex-1 divide-y divide-gray-100 dark:divide-gray-700 scrollbar-thin">
                  {notifications.length > 0 ? (
                    notifications.map((notif) => (
                      <div 
                        key={notif._id}
                        className={`p-4 text-xs transition-colors hover:bg-gray-50 dark:hover:bg-gray-700/50 ${
                          !notif.isRead ? 'bg-blue-50/40 dark:bg-blue-900/10' : ''
                        }`}
                      >
                        <div className="flex justify-between font-semibold text-gray-800 dark:text-white">
                          <span>{notif.title}</span>
                          <span className="text-[9px] text-gray-400 font-normal">
                            {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="mt-1 text-gray-600 dark:text-gray-300 leading-relaxed">{notif.message}</p>
                      </div>
                    ))
                  ) : (
                    <div className="p-8 text-center text-gray-400 text-xs">
                      No notifications
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* User Card */}
        {user && (
          <div className="flex items-center gap-3 border-l border-gray-200 dark:border-gray-700 pl-4">
            <div className="hidden md:block text-right">
              <p className="text-sm font-semibold text-gray-800 dark:text-white">{user.fullName}</p>
              <p className="text-[10px] uppercase font-bold tracking-wider text-secondary dark:text-secondary-light">{user.role.replace('_', ' ')}</p>
            </div>
            
            {user.profilePhoto ? (
              <img 
                src={user.profilePhoto} 
                alt="Profile" 
                className="w-9 h-9 rounded-full object-cover border border-gray-200"
              />
            ) : (
              <div className="flex items-center justify-center w-9 h-9 bg-gray-100 dark:bg-gray-750 text-gray-600 dark:text-gray-300 rounded-full">
                <UserIcon className="w-4 h-4" />
              </div>
            )}

            <button 
              onClick={logout}
              title="Logout"
              className="p-1.5 text-gray-400 hover:text-danger dark:hover:text-danger rounded-lg transition-colors"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
export default Navbar;
