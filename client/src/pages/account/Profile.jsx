import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import PageMeta from '../../components/common/PageMeta';
import Button from '../../components/common/Button';
import { useAuth } from '../../hooks/useAuth';
import { changePassword, updateProfile } from '../../services/authService';
import { getApiErrorMessage } from '../../utils/errorHelpers';

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  phone: z.string().trim().max(20).optional(),
});

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters')
      .regex(/^(?=.*[A-Za-z])(?=.*\d).+$/, 'Must contain a letter and a number'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

function Profile() {
  const { user, setUser } = useAuth();
  const [savingProfile, setSavingProfile] = useState(false);

  const {
    register: regProfile,
    handleSubmit: handleProfileSubmit,
    formState: { errors: profileErrors },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name || '',
      phone: user?.phone || '',
    },
  });

  const {
    register: regPass,
    handleSubmit: handlePassSubmit,
    reset: resetPassForm,
    formState: { errors: passErrors, isSubmitting: changingPassword },
  } = useForm({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const onSaveProfile = async (values) => {
    setSavingProfile(true);
    try {
      const updated = await updateProfile({
        name: values.name,
        phone: values.phone || '',
      });
      setUser(updated);
      toast.success('Profile updated successfully');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update profile'));
    } finally {
      setSavingProfile(false);
    }
  };

  const onChangePassword = async (values) => {
    try {
      await changePassword(values);
      toast.success('Password changed successfully');
      resetPassForm();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to change password'));
    }
  };

  return (
    <>
      <PageMeta title="My Profile" />
      <div className="space-y-6">
        <div className="luxury-card rounded-2xl p-6">
          <h2 className="text-lg font-bold text-forest">Personal Details</h2>
          <form
            onSubmit={handleProfileSubmit(onSaveProfile)}
            className="mt-5 space-y-4"
            noValidate
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-charcoal/80">
                  Full Name
                </label>
                <input
                  type="text"
                  {...regProfile('name')}
                  className="mt-1.5 w-full rounded-xl border border-sand/80 px-3.5 py-2.5 text-sm focus:border-forest focus:outline-none"
                />
                {profileErrors.name && (
                  <p className="mt-1 text-xs text-red-600">
                    {profileErrors.name.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-charcoal/80">
                  Email Address
                </label>
                <input
                  type="email"
                  value={user?.email || ''}
                  disabled
                  className="mt-1.5 w-full rounded-xl border border-sand/60 bg-cream-light px-3.5 py-2.5 text-sm text-charcoal/65"
                />
              </div>
            </div>

            <div className="max-w-sm">
              <label className="block text-xs font-semibold uppercase tracking-wide text-charcoal/80">
                Phone Number
              </label>
              <input
                type="tel"
                {...regProfile('phone')}
                className="mt-1.5 w-full rounded-xl border border-sand/80 px-3.5 py-2.5 text-sm focus:border-forest focus:outline-none"
              />
            </div>

            <Button type="submit" loading={savingProfile}>
              Save Profile
            </Button>
          </form>
        </div>

        <div className="luxury-card rounded-2xl p-6">
          <h2 className="text-lg font-bold text-forest">Change Password</h2>
          <form
            onSubmit={handlePassSubmit(onChangePassword)}
            className="mt-5 max-w-md space-y-4"
            noValidate
          >
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-charcoal/80">
                Current Password
              </label>
              <input
                type="password"
                {...regPass('currentPassword')}
                className="mt-1.5 w-full rounded-xl border border-sand/80 px-3.5 py-2.5 text-sm focus:border-forest focus:outline-none"
              />
              {passErrors.currentPassword && (
                <p className="mt-1 text-xs text-red-600">
                  {passErrors.currentPassword.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-charcoal/80">
                New Password
              </label>
              <input
                type="password"
                {...regPass('newPassword')}
                className="mt-1.5 w-full rounded-xl border border-sand/80 px-3.5 py-2.5 text-sm focus:border-forest focus:outline-none"
              />
              {passErrors.newPassword && (
                <p className="mt-1 text-xs text-red-600">
                  {passErrors.newPassword.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-charcoal/80">
                Confirm New Password
              </label>
              <input
                type="password"
                {...regPass('confirmPassword')}
                className="mt-1.5 w-full rounded-xl border border-sand/80 px-3.5 py-2.5 text-sm focus:border-forest focus:outline-none"
              />
              {passErrors.confirmPassword && (
                <p className="mt-1 text-xs text-red-600">
                  {passErrors.confirmPassword.message}
                </p>
              )}
            </div>

            <Button type="submit" variant="outline" loading={changingPassword}>
              Update Password
            </Button>
          </form>
        </div>
      </div>
    </>
  );
}

export default Profile;
