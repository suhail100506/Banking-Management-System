import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

// Import Layout Wrapper
import DashboardLayout from '../components/DashboardLayout';
import ProtectedRoute from '../components/ProtectedRoute';

// Import Pages (Auth)
import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';
import ForgotPassword from '../pages/auth/ForgotPassword';
import VerifyOTP from '../pages/auth/VerifyOTP';
import ResetPassword from '../pages/auth/ResetPassword';
import Setup2FA from '../pages/auth/Setup2FA';

// Import Pages (Dashboard)
import AdminDashboard from '../pages/dashboard/AdminDashboard';
import TellerDashboard from '../pages/dashboard/TellerDashboard';
import AuditorDashboard from '../pages/dashboard/AuditorDashboard';
import CustomerDashboard from '../pages/dashboard/CustomerDashboard';
import Unauthorized from '../pages/dashboard/Unauthorized';

// Import Pages (Accounts)
import NewAccount from '../pages/account/NewAccount';
import AccountsList from '../pages/account/AccountsList';
import CustomerAccounts from '../pages/account/CustomerAccounts';
import AccountDetails from '../pages/account/AccountDetails';
import AccountStatement from '../pages/account/AccountStatement';

// Import Pages (Transactions)
import DepositPage from '../pages/transaction/DepositPage';
import WithdrawalPage from '../pages/transaction/WithdrawalPage';
import TransferPage from '../pages/transaction/TransferPage';
import TransactionHistory from '../pages/transaction/TransactionHistory';
import TransactionReceipt from '../pages/transaction/TransactionReceipt';
import TransactionReversal from '../pages/transaction/TransactionReversal';

// Import Pages (Loans)
import LoanApply from '../pages/loan/LoanApply';
import AdminLoans from '../pages/loan/AdminLoans';
import LoanStatus from '../pages/loan/LoanStatus';
import LoanRepay from '../pages/loan/LoanRepay';
import LoanReport from '../pages/loan/LoanReport';

// Import Pages (Users)
import UsersList from '../pages/user/UsersList';
import EditUser from '../pages/user/EditUser';
import CustomerDetails from '../pages/user/CustomerDetails';
import CustomerProfile from '../pages/user/CustomerProfile';
import KYCVerify from '../pages/user/KYCVerify';

// Import Pages (Reports)
import AuditLogsReport from '../pages/report/AuditLogsReport';
import TransactionAnalytics from '../pages/report/TransactionAnalytics';
import BalanceSheetReport from '../pages/report/BalanceSheetReport';
import SystemLogsReport from '../pages/report/SystemLogsReport';

// Import Pages (Settings)
import SystemConfig from '../pages/settings/SystemConfig';
import BranchSettings from '../pages/settings/BranchSettings';
import NotificationSettings from '../pages/settings/NotificationSettings';
import SecuritySettings from '../pages/settings/SecuritySettings';

export const AppRoutes = () => {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/verify-otp" element={<VerifyOTP />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/unauthorized" element={<Unauthorized />} />

      {/* Protected Layout Routes */}
      <Route element={<DashboardLayout />}>
        {/* Dashboards */}
        <Route path="/admin/dashboard" element={
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'BANK_ADMIN']}>
            <AdminDashboard />
          </ProtectedRoute>
        } />
        <Route path="/teller/dashboard" element={
          <ProtectedRoute allowedRoles={['TELLER']}>
            <TellerDashboard />
          </ProtectedRoute>
        } />
        <Route path="/auditor/dashboard" element={
          <ProtectedRoute allowedRoles={['AUDITOR']}>
            <AuditorDashboard />
          </ProtectedRoute>
        } />
        <Route path="/customer/dashboard" element={
          <ProtectedRoute allowedRoles={['CUSTOMER']}>
            <CustomerDashboard />
          </ProtectedRoute>
        } />

        {/* 2FA Setup */}
        <Route path="/setup-2fa" element={
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'BANK_ADMIN', 'TELLER', 'AUDITOR', 'CUSTOMER']}>
            <Setup2FA />
          </ProtectedRoute>
        } />

        {/* Accounts */}
        <Route path="/admin/accounts/new" element={
          <ProtectedRoute allowedRoles={['BANK_ADMIN', 'TELLER']}>
            <NewAccount />
          </ProtectedRoute>
        } />
        <Route path="/admin/accounts" element={
          <ProtectedRoute allowedRoles={['BANK_ADMIN', 'TELLER', 'AUDITOR']}>
            <AccountsList />
          </ProtectedRoute>
        } />
        <Route path="/customer/accounts" element={
          <ProtectedRoute allowedRoles={['CUSTOMER']}>
            <CustomerAccounts />
          </ProtectedRoute>
        } />
        <Route path="/accounts/:id" element={
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'BANK_ADMIN', 'TELLER', 'AUDITOR', 'CUSTOMER']}>
            <AccountDetails />
          </ProtectedRoute>
        } />
        <Route path="/accounts/:id/statement" element={
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'BANK_ADMIN', 'TELLER', 'AUDITOR', 'CUSTOMER']}>
            <AccountStatement />
          </ProtectedRoute>
        } />

        {/* Transactions */}
        <Route path="/transactions/deposit" element={
          <ProtectedRoute allowedRoles={['TELLER', 'CUSTOMER']}>
            <DepositPage />
          </ProtectedRoute>
        } />
        <Route path="/transactions/withdrawal" element={
          <ProtectedRoute allowedRoles={['TELLER', 'CUSTOMER']}>
            <WithdrawalPage />
          </ProtectedRoute>
        } />
        <Route path="/transactions/transfer" element={
          <ProtectedRoute allowedRoles={['TELLER', 'CUSTOMER']}>
            <TransferPage />
          </ProtectedRoute>
        } />
        <Route path="/transactions/history" element={
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'BANK_ADMIN', 'TELLER', 'AUDITOR', 'CUSTOMER']}>
            <TransactionHistory />
          </ProtectedRoute>
        } />
        <Route path="/transactions/:id/receipt" element={
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'BANK_ADMIN', 'TELLER', 'AUDITOR', 'CUSTOMER']}>
            <TransactionReceipt />
          </ProtectedRoute>
        } />
        <Route path="/admin/transactions/:id/reversal" element={
          <ProtectedRoute allowedRoles={['BANK_ADMIN', 'TELLER']}>
            <TransactionReversal />
          </ProtectedRoute>
        } />

        {/* Loans */}
        <Route path="/customer/loans/apply" element={
          <ProtectedRoute allowedRoles={['CUSTOMER']}>
            <LoanApply />
          </ProtectedRoute>
        } />
        <Route path="/admin/loans" element={
          <ProtectedRoute allowedRoles={['BANK_ADMIN', 'AUDITOR']}>
            <AdminLoans />
          </ProtectedRoute>
        } />
        <Route path="/loans/:id/status" element={
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'BANK_ADMIN', 'AUDITOR', 'CUSTOMER']}>
            <LoanStatus />
          </ProtectedRoute>
        } />
        <Route path="/customer/loans/:id/repay" element={
          <ProtectedRoute allowedRoles={['CUSTOMER']}>
            <LoanRepay />
          </ProtectedRoute>
        } />
        <Route path="/admin/loans/report" element={
          <ProtectedRoute allowedRoles={['BANK_ADMIN', 'AUDITOR']}>
            <LoanReport />
          </ProtectedRoute>
        } />
        <Route path="/loans/my" element={
          <ProtectedRoute allowedRoles={['CUSTOMER']}>
            <Navigate to="/customer/dashboard" replace />
          </ProtectedRoute>
        } />

        {/* Users */}
        <Route path="/admin/users" element={
          <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
            <UsersList />
          </ProtectedRoute>
        } />
        <Route path="/admin/users/:id/edit" element={
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'BANK_ADMIN']}>
            <EditUser />
          </ProtectedRoute>
        } />
        <Route path="/admin/customers/:id" element={
          <ProtectedRoute allowedRoles={['BANK_ADMIN', 'TELLER']}>
            <CustomerDetails />
          </ProtectedRoute>
        } />
        <Route path="/customer/profile" element={
          <ProtectedRoute allowedRoles={['CUSTOMER']}>
            <CustomerProfile />
          </ProtectedRoute>
        } />
        <Route path="/admin/users/:id/kyc" element={
          <ProtectedRoute allowedRoles={['BANK_ADMIN']}>
            <KYCVerify />
          </ProtectedRoute>
        } />

        {/* Reports */}
        <Route path="/admin/reports/audit" element={
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'BANK_ADMIN', 'AUDITOR']}>
            <AuditLogsReport />
          </ProtectedRoute>
        } />
        <Route path="/admin/reports/transactions" element={
          <ProtectedRoute allowedRoles={['BANK_ADMIN', 'AUDITOR']}>
            <TransactionAnalytics />
          </ProtectedRoute>
        } />
        <Route path="/admin/reports/balance-sheet" element={
          <ProtectedRoute allowedRoles={['BANK_ADMIN', 'AUDITOR']}>
            <BalanceSheetReport />
          </ProtectedRoute>
        } />
        <Route path="/superadmin/logs" element={
          <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
            <SystemLogsReport />
          </ProtectedRoute>
        } />

        {/* Settings */}
        <Route path="/superadmin/config" element={
          <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
            <SystemConfig />
          </ProtectedRoute>
        } />
        <Route path="/admin/branch-settings" element={
          <ProtectedRoute allowedRoles={['BANK_ADMIN']}>
            <BranchSettings />
          </ProtectedRoute>
        } />
        <Route path="/settings/notifications" element={
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'BANK_ADMIN', 'TELLER', 'AUDITOR', 'CUSTOMER']}>
            <NotificationSettings />
          </ProtectedRoute>
        } />
        <Route path="/settings/security" element={
          <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'BANK_ADMIN', 'TELLER', 'AUDITOR', 'CUSTOMER']}>
            <SecuritySettings />
          </ProtectedRoute>
        } />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
};

export default AppRoutes;
