// Sign-in page with client-side Zod validation and server error handling.
// Redirects to the originally requested page or /dashboard on success.
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Headphones } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { loginSchema } from '../schemas/auth.schemas';
import { getApiError } from '../api/client';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [formError, setFormError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(loginSchema),
    mode: 'onBlur'
  });

  const from = location.state?.from?.pathname || '/dashboard';

  async function onSubmit(values) {
    setFormError('');
    try {
      await login(values);
      navigate(from, { replace: true });
    } catch (err) {
      const apiErr = getApiError(err);
      setFormError(apiErr.message);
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
          <h2>Fast, reliable IT resolution</h2>
          <p>
            Track tickets, collaborate with agents, and meet every SLA target from one unified workspace.
          </p>
        </div>
      </div>

      <div className="auth-form-pane">
        <div className="auth-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
          <Headphones size={22} style={{ color: 'var(--color-primary)' }} />
          <h1 style={{ fontSize: 20, fontWeight: 600 }}>Sign in to ResolveDesk</h1>
        </div>

        {formError && (
          <div
            role="alert"
            style={{
              padding: '10px 12px',
              borderRadius: 8,
              backgroundColor: 'var(--color-danger-soft)',
              color: 'var(--color-danger)',
              fontSize: 13,
              marginBottom: 16
            }}
          >
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <Input
            id="email"
            type="email"
            label="Email"
            placeholder="you@company.com"
            error={errors.email?.message}
            {...register('email')}
          />
          <Input
            id="password"
            type="password"
            label="Password"
            placeholder="Enter your password"
            error={errors.password?.message}
            {...register('password')}
          />

          <Button type="submit" isLoading={isSubmitting} style={{ width: '100%', marginTop: 8 }}>
            Sign in
          </Button>
        </form>

        <p style={{ marginTop: 16, fontSize: 13, color: 'var(--color-muted)', textAlign: 'center' }}>
          Need an account? <Link to="/register">Register</Link>
        </p>
        </div>
      </div>
    </div>
  );
}
