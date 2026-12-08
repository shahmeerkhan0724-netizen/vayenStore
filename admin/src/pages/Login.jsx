import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import BrandLogo from '../components/common/BrandLogo';
import Button from '../components/common/Button';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { useAuth } from '../hooks/useAuth';
import { getApiErrorMessage } from '../utils/errorHelpers';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid admin email address'),
  password: z.string().min(1, 'Password is required'),
});

function Login() {
  const { isAuthenticated, loading: authLoading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  if (authLoading) {
    return <LoadingSpinner fullScreen message="Checking admin session..." />;
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const onSubmit = async (values) => {
    setServerError('');
    try {
      await login(values);
      toast.success('Welcome back to VAYEN STORE Admin');
      const destination = location.state?.from?.pathname || '/dashboard';
      navigate(destination, { replace: true });
    } catch (error) {
      const msg = getApiErrorMessage(error, 'Invalid administrator credentials');
      setServerError(msg);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-cream px-4 py-12">
      <div className="w-full max-w-md">
        <div className="admin-card overflow-hidden p-8 sm:p-10">
          <div className="flex flex-col items-center text-center">
            <BrandLogo size="lg" />
            <div className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-cream px-3 py-1 text-xs font-semibold text-forest">
              <ShieldCheck className="h-3.5 w-3.5" />
              Authorized Staff Access Only
            </div>
            <h1 className="mt-4 text-2xl font-bold text-forest">
              Administrator Sign In
            </h1>
            <p className="mt-1 text-sm text-charcoal/65">
              Sign in with your VAYEN STORE admin credentials to manage operations.
            </p>
          </div>

          {serverError && (
            <div
              className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
              role="alert"
            >
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs font-semibold uppercase tracking-wide text-charcoal/80"
              >
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                placeholder="admin@vayenstore.com"
                {...register('email')}
                className={`mt-1.5 w-full rounded-xl border bg-pure-white px-3.5 py-2.5 text-sm text-charcoal placeholder:text-charcoal/40 focus:outline-none ${
                  errors.email
                    ? 'border-red-400 focus:border-red-600'
                    : 'border-sand/80 focus:border-forest'
                }`}
              />
              {errors.email && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-semibold uppercase tracking-wide text-charcoal/80"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  {...register('password')}
                  className={`w-full rounded-xl border bg-pure-white py-2.5 pl-3.5 pr-10 text-sm text-charcoal placeholder:text-charcoal/40 focus:outline-none ${
                    errors.password
                      ? 'border-red-400 focus:border-red-600'
                      : 'border-sand/80 focus:border-forest'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-charcoal/55 hover:text-forest cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {errors.password.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              loading={isSubmitting}
              className="mt-2"
            >
              <Lock className="h-4 w-4" />
              Sign In to Console
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-charcoal/55">
            Protected by HttpOnly cookie authentication and role-based access control.
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;
