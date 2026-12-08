import { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import Container from '../components/layout/Container';
import PageMeta from '../components/common/PageMeta';
import Button from '../components/common/Button';
import { PageLoader } from '../components/common/Loader';
import { useAuth } from '../hooks/useAuth';
import { verifyEmail } from '../services/authService';
import { getApiErrorMessage } from '../utils/errorHelpers';

function VerifyEmail() {
  const { token } = useParams();
  const { setUser } = useAuth();
  const [status, setStatus] = useState('verifying');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(async () => {
      try {
        const updatedUser = await verifyEmail(token);
        if (!cancelled) {
          if (updatedUser) setUser(updatedUser);
          setStatus('success');
          setMessage('Your email address has been verified.');
        }
      } catch (err) {
        if (!cancelled) {
          setStatus('error');
          setMessage(
            getApiErrorMessage(err, 'Verification link is invalid or expired')
          );
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, [token, setUser]);

  if (status === 'verifying') {
    return <PageLoader message="Verifying your email address..." />;
  }

  return (
    <>
      <PageMeta title="Email Verification" />
      <Container className="py-16">
        <div className="luxury-card mx-auto max-w-md rounded-3xl p-8 text-center">
          {status === 'success' ? (
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-forest">
              <CheckCircle2 className="h-7 w-7" />
            </div>
          ) : (
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-700">
              <AlertCircle className="h-7 w-7" />
            </div>
          )}

          <h1 className="mt-4 text-2xl font-bold text-forest">
            {status === 'success' ? 'Email Verified' : 'Verification Failed'}
          </h1>
          <p className="mt-2 text-sm text-charcoal/75">{message}</p>

          <div className="mt-6">
            <Link to="/account">
              <Button variant="primary">Go to My Account</Button>
            </Link>
          </div>
        </div>
      </Container>
    </>
  );
}

export default VerifyEmail;
