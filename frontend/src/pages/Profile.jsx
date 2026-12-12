// User profile page for updating display name and changing password.
// Accessible to all authenticated users.
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth';
import { updateProfile, changePassword } from '../api/auth';
import { getApiError } from '../api/client';
import { profileSchema, changePasswordSchema } from '../schemas/auth.schemas';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';

export function Profile() {
  const { user, updateUser } = useAuth();

  const profileForm = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user?.name || '' }
  });

  const passwordForm = useForm({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '' }
  });

  async function onProfileSubmit(values) {
    try {
      const updated = await updateProfile(values);
      updateUser(updated);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(getApiError(err).message);
    }
  }

  async function onPasswordSubmit(values) {
    try {
      await changePassword(values);
      passwordForm.reset();
      toast.success('Password updated');
    } catch (err) {
      const apiErr = getApiError(err);
      if (apiErr.details?.length) {
        apiErr.details.forEach((d) => passwordForm.setError(d.field, { message: d.message }));
      } else {
        toast.error(apiErr.message);
      }
    }
  }

  return (
    <div style={{ maxWidth: 600, display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <h1 className="page-title">Profile</h1>
      </div>

      <div className="card">
        <h2 className="section-title">Account details</h2>
        <form onSubmit={profileForm.handleSubmit(onProfileSubmit)}>
          <Input
            id="profile-name"
            label="Full name"
            error={profileForm.formState.errors.name?.message}
            {...profileForm.register('name')}
          />
          <Button type="submit" isLoading={profileForm.formState.isSubmitting}>
            Save name
          </Button>
        </form>
      </div>

      <div className="card">
        <h2 className="section-title">Change password</h2>
        <form onSubmit={passwordForm.handleSubmit(onPasswordSubmit)}>
          <Input
            id="current-password"
            type="password"
            label="Current password"
            error={passwordForm.formState.errors.currentPassword?.message}
            {...passwordForm.register('currentPassword')}
          />
          <Input
            id="new-password"
            type="password"
            label="New password"
            error={passwordForm.formState.errors.newPassword?.message}
            {...passwordForm.register('newPassword')}
          />
          <Button type="submit" isLoading={passwordForm.formState.isSubmitting}>
            Update password
          </Button>
        </form>
      </div>
    </div>
  );
}
