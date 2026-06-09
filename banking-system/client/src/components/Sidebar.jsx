import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { 
  LayoutDashboard, Users, Landmark, FileText, Settings, 
  CreditCard, ArrowLeftRight, Coins, User, ShieldAlert, X
} from 'lucide-react';

export const Sidebar = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  
  if (!user) return null;

  const getMenuItems = () => {
    switch (user.role) {
      case 'SUPER_ADMIN':
        return [
          { label: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
          { label: 'User Management', path: '/admin/users', icon: Users },
          { label: 'Audit Trail', path: '/admin/reports/audit', icon: ShieldAlert },
          { label: 'System Logs', path: '/superadmin/logs', icon: FileText },
          { label: 'System Settings', path: '/superadmin/config', icon: Settings },
        ];
      case 'BANK_ADMIN':
        return [
          { label: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
          { label: 'Accounts List', path: '/admin/accounts', icon: CreditCard },
          { label: 'Transaction Logs', path: '/transactions/history', icon: ArrowLeftRight },
          { label: 'Loan Applications', path: '/admin/loans', icon: Coins },
          { label: 'Branch Reports', path: '/admin/reports/transactions', icon: FileText },
          { label: 'Branch Settings', path: '/admin/branch-settings', icon: Settings },
        ];
      case 'TELLER':
        return [
          { label: 'Dashboard', path: '/teller/dashboard', icon: LayoutDashboard },
          { label: 'Accounts List', path: '/admin/accounts', icon: CreditCard },
          { label: 'Counter Deposit', path: '/transactions/deposit', icon: ArrowLeftRight },
          { label: 'Counter Withdrawal', path: '/transactions/withdrawal', icon: ArrowLeftRight },
          { label: 'Counter Transfer', path: '/transactions/transfer', icon: ArrowLeftRight },
        ];
      case 'AUDITOR':
        return [
          { label: 'Dashboard', path: '/auditor/dashboard', icon: LayoutDashboard },
          { label: 'Audit Trail', path: '/admin/reports/audit', icon: ShieldAlert },
          { label: 'Transaction Reports', path: '/admin/reports/transactions', icon: FileText },
          { label: 'Balance Sheets', path: '/admin/reports/balance-sheet', icon: Landmark },
        ];
      case 'CUSTOMER':
        return [
          { label: 'Dashboard', path: '/customer/dashboard', icon: LayoutDashboard },
          { label: 'My Accounts', path: '/customer/accounts', icon: CreditCard },
          { label: 'Transfer Funds', path: '/transactions/transfer', icon: ArrowLeftRight },
          { label: 'Loan Center', path: '/loans/my', icon: Coins },
          { label: 'My Profile', path: '/customer/profile', icon: User },
        ];
      default:
        return [];
    }
  };

  const menuItems = getMenuItems();

  const sidebarContent = (
    <div className="flex flex-col h-full bg-sidebarBg text-gray-300">
      {/* Title / Logo */}
      <div className="flex items-center justify-between h-16 px-6 bg-sidebarBg border-b border-gray-700/30">
        <div className="flex items-center gap-2">
          <span className="font-extrabold text-xl tracking-tight text-white">
            APEX<span className="text-secondary font-medium">BANK</span>
          </span>
        </div>
        <button 
          onClick={onClose}
          className="p-1 text-gray-400 hover:text-white lg:hidden transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Nav List */}
      <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto scrollbar-thin">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg transition-all duration-200 ${
                  isActive 
                    ? 'bg-secondary text-white font-semibold shadow-md shadow-secondary/20' 
                    : 'hover:bg-gray-700/35 hover:text-white'
                }`
              }
            >
              <Icon className="w-4.5 h-4.5 flex-shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-gray-700/30 text-center text-xs text-gray-500">
        © 2026 Apex Global Bank
      </div>
    </div>
  );

  return (
    <>
      {/* Sidebar for Desktop */}
      <aside className="hidden lg:block w-64 h-screen fixed inset-y-0 left-0 z-35 bg-sidebarBg">
        {sidebarContent}
      </aside>

      {/* Sidebar for Mobile */}
      {isOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <div 
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity" 
            onClick={onClose}
          />
          {/* Slide panel */}
          <div className="relative w-64 max-w-xs h-full flex-1 flex flex-col bg-sidebarBg animate-slide-in">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
export default Sidebar;
