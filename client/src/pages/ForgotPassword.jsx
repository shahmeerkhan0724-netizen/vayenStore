import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Mail } from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import Container from '../components/layout/Container';
import PageMeta from '../components/common/PageMeta';
import Button from '../components/common/Button';
import { forgotPassword } from '../services/authService';
import { getApiErrorMessage } from '../utils/errorHelpers';

const schema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
});

function ForgotPassword() {
  const [submittedMsg, setSubmittedMsg] = useState('');
  const [devResetToken, setDevResetToken] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (values) => {
    try {
      const res = await forgotPassword(values.email);
      setSubmittedMsg(
        res.message ||
          'If an account with that email exists, password reset instructions have been issued.'
      );
      if (res.data?.resetToken) {
        setDevResetToken(res.data.resetToken);
      }
      toast.success('Reset request submitted');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to process reset request'));
    }
  };

  return (
    <>
      <PageMeta title="Forgot Password" />
      <Container className="py-14">
        <div className="luxury-card mx-auto max-w-md rounded-3xl p-8 sm:p-10">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-cream text-forest">
            <Mail className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-center text-2xl font-bold text-forest">
            Forgot Password
          </h1>
          <p className="mt-1 text-center text-sm text-charcoal/70">
            Enter your account email to receive password reset instructions.
          </p>

          {submittedMsg ? (
            <div className="mt-6 space-y-4">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                {submittedMsg}
              </div>
              {devResetToken && (
                <div className="rounded-xl border border-sand bg-cream p-4 text-xs text-charcoal">
                  <p className="font-semibold text-forest">
                    Development Reset Link Available:
                  </p>
                  <Link
                    to={`/reset-password/${devResetToken}`}
                    className="mt-1.5 inline-block font-semibold text-forest underline"
                  >
                    Continue to Reset Password →
                  </Link>
                </div>
              )}
              <Link to="/login" className="block text-center text-sm font-semibold text-forest hover:underline">
                Return to Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-charcoal/80">
                  Email Address
                </label>
                <input
                  type="email"
                  {...register('email')}
                  className="mt-1.5 w-full rounded-xl border border-sand/80 px-3.5 py-2.5 text-sm focus:border-forest focus:outline-none"
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.email.message}
                  </p>
                )}
              </div>
              <Button type="submit" size="lg" fullWidth loading={isSubmitting}>
                Send Reset Instructions
              </Button>
              <p className="text-center text-xs text-charcoal/65">
                Remembered your password?{' '}
                <Link to="/login" className="font-semibold text-forest hover:underline">
                  Sign in
                </Link>
              </p>
            </form>
          )}
        </div>
      </Container>
    </>
  );
}

export default ForgotPassword;
