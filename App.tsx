import React, { useState } from 'react';
import { Login } from './components/Login';
import { AdminDashboard } from './components/AdminDashboard';
import { GuestDashboard } from './components/GuestDashboard';
import { UserRole } from './types';

function App() {
  const [userRole, setUserRole] = useState<UserRole>(UserRole.NONE);

  const handleLogout = () => {
    setUserRole(UserRole.NONE);
    localStorage.removeItem('current_guest_name'); // Optional: clear guest session on full logout
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {userRole === UserRole.NONE && (
        <Login onLogin={setUserRole} />
      )}

      {userRole !== UserRole.NONE && (
        <>
          <nav className="bg-white shadow-sm border-b sticky top-0 z-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex justify-between h-16">
                <div className="flex items-center">
                  <span className="text-xl font-bold text-blue-600 tracking-tight">智汇协作</span>
                  <span className="ml-3 px-2 py-1 rounded text-xs font-semibold bg-gray-100 text-gray-600">
                    {userRole === UserRole.ADMIN ? '管理员模式' : '游客模式'}
                  </span>
                </div>
                <div className="flex items-center">
                  <button 
                    onClick={handleLogout}
                    className="text-sm text-gray-500 hover:text-gray-900 font-medium"
                  >
                    退出登录
                  </button>
                </div>
              </div>
            </div>
          </nav>

          <main className="py-6 animate-fade-in-up">
            {userRole === UserRole.ADMIN && <AdminDashboard />}
            {userRole === UserRole.GUEST && <GuestDashboard />}
          </main>
        </>
      )}
      
      {/* Utility styles injection for simple animations */}
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes fadeInUp {
            from { opacity: 0; transform: translateY(10px); }
            to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fadeIn 0.3s ease-in-out;
        }
        .animate-fade-in-up {
            animation: fadeInUp 0.4s ease-out;
        }
      `}</style>
    </div>
  );
}

export default App;