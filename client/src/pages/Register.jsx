import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, UserPlus } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Container from '../components/layout/Container';
import BrandLogo from '../components/common/BrandLogo';
import PageMeta from '../components/common/PageMeta';
import Button from '../components/common/Button';
import { PageLoader } from '../components/common/Loader';
import { useAuth } from '../hooks/useAuth';
import { getApiErrorMessage } from '../utils/errorHelpers';

const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
    email: z.string().trim().email('Please enter a valid email address'),
    phone: z.string().trim().max(20).optional(),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/^(?=.*[A-Za-z])(?=.*\d).+$/, 'Must include at least one letter and one number'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

function Register() {
  const { isAuthenticated, loading: authLoading, register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
    },
  });

  if (authLoading) return <PageLoader message="Checking session..." />;
  if (isAuthenticated) return <Navigate to="/account" replace />;

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const result = await registerUser({
        name: values.name,
        email: values.email,
        phone: values.phone || undefined,
        password: values.password,
      });

      toast.success('Account created! Welcome to VAYEN STORE.');
      if (result?.verificationToken) {
        navigate(`/verify-email/${result.verificationToken}`, { replace: true });
      } else {
        navigate('/account', { replace: true });
      }
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Registration failed'));
    }
  };

  return (
    <>
      <PageMeta title="Create Account" />
      <Container className="py-14">
        <div className="luxury-card mx-auto max-w-md rounded-3xl p-8 sm:p-10">
          <div className="flex flex-col items-center text-center">
            <BrandLogo size="md" to="" />
            <h1 className="mt-5 text-2xl font-bold text-forest">
              Create Account
            </h1>
            <p className="mt-1 text-sm text-charcoal/70">
              Join VAYEN STORE for faster checkout and order tracking.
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
                Full Name *
              </label>
              <input
                type="text"
                autoComplete="name"
                {...register('name')}
                className="mt-1.5 w-full rounded-xl border border-sand/80 px-3.5 py-2.5 text-sm focus:border-forest focus:outline-none"
              />
              {errors.name && (
                <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-charcoal/80">
                Email Address *
              </label>
              <input
                type="email"
                autoComplete="email"
                {...register('email')}
                className="mt-1.5 w-full rounded-xl border border-sand/80 px-3.5 py-2.5 text-sm focus:border-forest focus:outline-none"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-charcoal/80">
                Phone Number (optional)
              </label>
              <input
                type="tel"
                autoComplete="tel"
                {...register('phone')}
                className="mt-1.5 w-full rounded-xl border border-sand/80 px-3.5 py-2.5 text-sm focus:border-forest focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-charcoal/80">
                Password *
              </label>
              <div className="relative mt-1.5">
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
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

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-charcoal/80">
                Confirm Password *
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                {...register('confirmPassword')}
                className="mt-1.5 w-full rounded-xl border border-sand/80 px-3.5 py-2.5 text-sm focus:border-forest focus:outline-none"
              />
              {errors.confirmPassword && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.confirmPassword.message}
                </p>
              )}
            </div>

            <Button type="submit" size="lg" fullWidth loading={isSubmitting}>
              <UserPlus className="h-4 w-4" />
              Create Account
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-charcoal/70">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-semibold text-forest hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>
      </Container>
    </>
  );
}

export default Register;
