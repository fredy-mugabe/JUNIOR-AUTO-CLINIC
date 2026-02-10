import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { ErrorMessage } from '../components/ui/ErrorMessage';
import loginLogo from '../assets/logo-login.png';

/**
 * Login Page Component
 * New UI matching reference design with logo, proper styling, and error handling
 * Preserves all existing authentication logic
 */
export const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Use existing login function from AuthContext
      await login(username.trim(), password.trim());
      // Navigate to dashboard on success (existing behavior)
      navigate('/dashboard');
    } catch (err) {
      // Preserve existing error handling
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen px-4 bg-gray-50">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-sm p-8">
        {/* Logo */}
        <div className="flex justify-center mb-6">
          <img 
            src={loginLogo} 
            alt="Junior Auto Clinic" 
            className="h-20 object-contain"
            onError={(e) => {
              // Fallback if logo fails to load
              console.error('Logo failed to load');
              e.target.style.display = 'none';
            }}
          />
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6">
            <ErrorMessage error={error} />
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          <Input
            label="Username"
            type="text"
            id="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            autoComplete="username"
            disabled={loading}
            placeholder="Enter your username"
          />

          <Input
            label="Password"
            type="password"
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
            disabled={loading}
            placeholder="Enter your password"
          />

          <Button
            type="submit"
            disabled={loading}
            loading={loading}
            className="w-full"
          >
            {loading ? 'Logging in…' : 'Login'}
          </Button>
        </form>
      </div>
    </div>
  );
};
