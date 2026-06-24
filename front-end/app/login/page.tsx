'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const getBackendMessage = (value: unknown) => {
    const errorObject = value as Record<string, any>;
    return (
      errorObject?.response?.data?.message ||
      errorObject?.message ||
      'Login failed. Please check your credentials.'
    );
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    if (!email.trim()) {
      setError('Please provide an email address.');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setLoading(true);
    try {
      await login(email.trim(), password);
      router.push('/messages');
    } catch (err) {
      setError(getBackendMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-card">
        <section className="auth-copy">
          <span className="eyebrow">Welcome back</span>
          <h1>Log in to Messages</h1>
          <p>Continue to your topics, then create and follow conversation threads in real time.</p>
        </section>

        <form onSubmit={handleSubmit} className="auth-form">
          {error ? <div className="error-box">{error}</div> : null}

          <label className="form-field">
            <span>Email</span>
            <input
              className="input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </label>

          <label className="form-field">
            <span>Password</span>
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              required
            />
          </label>

          <button className="button auth-button" type="submit" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>

          <p className="auth-action">
            New here? <a href="/sign-up">Create an account</a>
          </p>
        </form>
      </div>
    </main>
  );
}
