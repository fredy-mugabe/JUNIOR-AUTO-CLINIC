import { useState, FormEvent } from 'react';
import loginLogo from 'figma:asset/308ba5573e3d5a1ba9c8bdbac61162f01b7b1ebd.png';

interface LoginProps {
  onLogin: (role: 'receptionist' | 'manager' | 'storekeeper' | 'accountant') => void;
}

export function Login({ onLogin }: LoginProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 800));

    if (username === 'receptionist' && password === 'demo') {
      onLogin('receptionist');
    } else if (username === 'manager' && password === 'demo') {
      onLogin('manager');
    } else if (username === 'storekeeper' && password === 'demo') {
      onLogin('storekeeper');
    } else if (username === 'accountant' && password === 'demo') {
      onLogin('accountant');
    } else {
      setError('Invalid username or password');
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen px-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-sm p-8">
        <div className="flex justify-center mb-6">
          <img src={loginLogo} alt="Junior Auto Clinic" className="h-20" />
        </div>

        {error && (
          <div className="mb-6 px-4 py-3 bg-red-50 text-red-600 rounded-lg text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="username" className="block text-sm text-gray-700 mb-2">
              Username
            </label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={isLoading}
              required
              autoComplete="username"
              className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm text-gray-700 mb-2">
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLoading}
              required
              autoComplete="current-password"
              className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full px-4 py-2.5 bg-[#267c38] text-white rounded-lg hover:bg-[#1f6630] active:bg-[#1a5527] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? 'Logging in…' : 'Login'}
          </button>
        </form>

        <div className="mt-6 space-y-2">
          <p className="text-center text-xs text-gray-500">Demo credentials:</p>
          <p className="text-center text-xs text-gray-500">Receptionist: receptionist / demo</p>
          <p className="text-center text-xs text-gray-500">Manager: manager / demo</p>
          <p className="text-center text-xs text-gray-500">Storekeeper: storekeeper / demo</p>
          <p className="text-center text-xs text-gray-500">Accountant: accountant / demo</p>
        </div>
      </div>
    </div>
  );
}