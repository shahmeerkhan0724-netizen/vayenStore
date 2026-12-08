import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, KeyRound } from 'lucide-react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import Container from '../components/layout/Container';
import PageMeta from '../components/common/PageMeta';
import Button from '../components/common/Button';
import { resetPassword } from '../services/authService';
import { getApiErrorMessage } from '../utils/errorHelpers';

const schema = z
  .object({
    token: z.string().trim().min(32, 'Valid reset token is required'),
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

function ResetPassword() {
  const { token: paramToken } = useParams();
  const [searchParams] = useSearchParams();
  const initialToken = paramToken || searchParams.get('token') || '';
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      token: initialToken,
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      await resetPassword(values.token, values.password);
      toast.success('Password reset successful. Please sign in.');
      navigate('/login', { replace: true });
    } catch (err) {
      setServerError(
        getApiErrorMessage(err, 'Password reset token is invalid or expired')
      );
    }
  };

  return (
    <>
      <PageMeta title="Reset Password" />
      <Container className="py-14">
        <div className="luxury-card mx-auto max-w-md rounded-3xl p-8 sm:p-10">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-cream text-forest">
            <KeyRound className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-center text-2xl font-bold text-forest">
            Set New Password
          </h1>

          {serverError && (
            <div
              className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
              role="alert"
            >
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
            {!initialToken && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-charcoal/80">
                  Reset Token
                </label>
                <input
                  type="text"
                  {...register('token')}
                  className="mt-1.5 w-full rounded-xl border border-sand/80 px-3.5 py-2.5 text-sm focus:border-forest focus:outline-none"
                />
                {errors.token && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.token.message}
                  </p>
                )}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-charcoal/80">
                New Password
              </label>
              <div className="relative mt-1.5">
                <input
                  type={showPassword ? 'text' : 'password'}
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
                Confirm New Password
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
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
              Reset Password
            </Button>
          </form>

          <p className="mt-5 text-center text-xs text-charcoal/65">
            <Link to="/login" className="font-semibold text-forest hover:underline">
              Back to Sign In
            </Link>
          </p>
        </div>
      </Container>
    </>
  );
}

export default ResetPassword;
