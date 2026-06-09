import React from 'react';

export const Badge = ({ children, status }) => {
  const getColors = () => {
    switch (status?.toUpperCase()) {
      case 'ACTIVE':
      case 'SUCCESS':
      case 'VERIFIED':
      case 'APPROVED':
      case 'DISBURSED':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
      case 'PENDING':
      case 'UNDER_REVIEW':
      case 'DORMANT':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400';
      case 'REJECTED':
      case 'FAILED':
      case 'FROZEN':
      case 'CLOSED':
      case 'INACTIVE':
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400';
    }
  };

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium tracking-wide uppercase ${getColors()}`}>
      {children || status}
    </span>
  );
};
export default Badge;
