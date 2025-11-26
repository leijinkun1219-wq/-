import React, { useState } from 'react';
import { UserRole, ADMIN_PASS, GUEST_PASS } from '../types';
import { Button } from './Button';

interface LoginProps {
  onLogin: (role: UserRole) => void;
}

export const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === ADMIN_PASS) {
      onLogin(UserRole.ADMIN);
    } else if (password === GUEST_PASS) {
      onLogin(UserRole.GUEST);
    } else {
      setError('密码错误，请重新输入');
      setPassword('');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
      <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800">智汇协作</h1>
          <p className="text-gray-500 mt-2">请输入访问密码</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              访问密码
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError('');
              }}
              placeholder="请输入密码..."
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
            />
            {error && <p className="mt-2 text-sm text-red-500">{error}</p>}
          </div>

          <Button type="submit" className="w-full py-3 text-lg">
            进入系统
          </Button>
        </form>
      </div>
    </div>
  );
};