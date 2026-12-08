import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Container from '../components/layout/Container';
import BrandLogo from '../components/common/BrandLogo';
import PageMeta from '../components/common/PageMeta';
import Button from '../components/common/Button';
import { PageLoader } from '../components/common/Loader';
import { useAuth } from '../hooks/useAuth';
import { getApiErrorMessage } from '../utils/errorHelpers';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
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

  if (authLoading) return <PageLoader message="Checking session..." />;
  if (isAuthenticated) return <Navigate to="/account" replace />;

  const onSubmit = async (values) => {
    setServerError('');
    try {
      await login(values);
      toast.success('Welcome back to VAYEN STORE');
      const destination = location.state?.from?.pathname || '/account';
      navigate(destination, { replace: true });
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Invalid email or password'));
    }
  };

  return (
    <>
      <PageMeta title="Sign In" />
      <Container className="py-14">
        <div className="luxury-card mx-auto max-w-md rounded-3xl p-8 sm:p-10">
          <div className="flex flex-col items-center text-center">
            <BrandLogo size="md" to="" />
            <h1 className="mt-5 text-2xl font-bold text-forest">
              Welcome Back
            </h1>
            <p className="mt-1 text-sm text-charcoal/70">
              Sign in to access your VAYEN STORE account and orders.
            </p>
          </div>

          {serverError && (
            <div
              className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
              role="alert"
            >
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-charcoal/80">
                Email Address
              </label>
              <input
                type="email"
                autoComplete="email"
                {...register('email')}
                className="mt-1.5 w-full rounded-xl border border-sand/80 px-3.5 py-2.5 text-sm focus:border-forest focus:outline-none"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold uppercase tracking-wide text-charcoal/80">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-forest hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative mt-1.5">
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  {...register('password')}
                  className="w-full rounded-xl border border-sand/80 py-2.5 pl-3.5 pr-10 text-sm focus:border-forest focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-charcoal/55 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.password.message}
                </p>
              )}
            </div>

            <Button type="submit" size="lg" fullWidth loading={isSubmitting}>
              <Lock className="h-4 w-4" />
              Sign In
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-charcoal/70">
            New to VAYEN STORE?{' '}
            <Link
              to="/register"
              className="font-semibold text-forest hover:underline"
            >
              Create an account
            </Link>
          </p>
        </div>
      </Container>
    </>
  );
}

export default Login;
