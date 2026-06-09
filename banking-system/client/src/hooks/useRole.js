import { useAuth } from './useAuth';

export const useRole = () => {
  const { user } = useAuth();
  
  const role = user?.role || null;

  return {
    role,
    isSuperAdmin: role === 'SUPER_ADMIN',
    isBankAdmin: role === 'BANK_ADMIN',
    isTeller: role === 'TELLER',
    isAuditor: role === 'AUDITOR',
    isCustomer: role === 'CUSTOMER',
    isAdminOrStaff: ['SUPER_ADMIN', 'BANK_ADMIN', 'TELLER'].includes(role)
  };
};
