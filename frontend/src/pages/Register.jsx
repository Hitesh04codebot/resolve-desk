// Self-registration page (always creates a requester account).
// Maps 409 DUPLICATE_EMAIL and validation errors onto matching form fields.
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { Headphones } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { registerSchema } from '../schemas/auth.schemas';
import { getApiError } from '../api/client';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';

export function Register() {
  const { register: registerAccount } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(registerSchema),
    mode: 'onBlur'
  });

  async function onSubmit(values) {
    try {
      await registerAccount({
        name: values.name,
        email: values.email,
        password: values.password
      });
      toast.success('Welcome to ResolveDesk');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const apiErr = getApiError(err);
      if (apiErr.code === 'DUPLICATE_EMAIL') {
        setError('email', { message: apiErr.message });
      } else if (apiErr.details?.length) {
        apiErr.details.forEach((d) => setError(d.field, { message: d.message }));
      } else {
        toast.error(apiErr.message);
      }
    }
  }

  return (
    <div className="auth-split">
      <div className="auth-visual">
        <img
          src="/images/auth-hero.jpg"
          alt="ResolveDesk IT Helpdesk"
          className="auth-visual-img"
        />
        <div className="auth-visual-caption">
          <h2>Get help in seconds</h2>
          <p>
            Submit requests, follow live updates, and stay in sync with your support team.
          </p>
        </div>
      </div>

      <div className="auth-form-pane">
        <div className="auth-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
          <Headphones size={22} style={{ color: 'var(--color-primary)' }} />
          <h1 style={{ fontSize: 20, fontWeight: 600 }}>Create your account</h1>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <Input
            id="name"
            label="Full name"
            placeholder="Ananya Rao"
            error={errors.name?.message}
            {...register('name')}
          />
          <Input
            id="email"
            type="email"
            label="Email"
            placeholder="ananya@company.com"
            error={errors.email?.message}
            {...register('email')}
          />
          <Input
            id="password"
            type="password"
            label="Password"
            helper="8-64 characters, at least one letter and one digit"
            error={errors.password?.message}
            {...register('password')}
          />
          <Input
            id="confirmPassword"
            type="password"
            label="Confirm password"
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />

          <Button type="submit" isLoading={isSubmitting} style={{ width: '100%', marginTop: 8 }}>
            Create account
          </Button>
        </form>

        <p style={{ marginTop: 16, fontSize: 13, color: 'var(--color-muted)', textAlign: 'center' }}>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
        </div>
      </div>
    </div>
  );
}
