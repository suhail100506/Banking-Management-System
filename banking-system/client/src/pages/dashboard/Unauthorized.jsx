import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

export const Unauthorized = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] px-4 text-center">
      <div className="p-4 bg-danger/10 text-danger rounded-2xl mb-4">
        <ShieldAlert className="w-12 h-12" />
      </div>
      <h1 className="text-3xl font-extrabold text-primary dark:text-white mb-2">403 - Access Denied</h1>
      <p className="text-gray-500 max-w-md mb-6 leading-relaxed">
        Your current role <span className="font-semibold text-danger uppercase">{(user?.role || 'GUEST').replace('_', ' ')}</span> does not have permissions to access this page. Please contact the administrator if you believe this is an error.
      </p>
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-2 px-5 py-2.5 bg-secondary hover:bg-secondary-dark text-white font-medium rounded-lg shadow-md hover:shadow-secondary/20 transition-all duration-200"
      >
        <ArrowLeft className="w-4 h-4" />
        Go Back
      </button>
    </div>
  );
};

export default Unauthorized;
