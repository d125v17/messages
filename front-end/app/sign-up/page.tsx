'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';

export default function SignUpPage() {
  const { signUp } = useAuth();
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
      'Sign up failed. Please try again.'
    );
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    if (!email.trim()) {
      setError('Please enter a valid email address.');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setLoading(true);
    try {
      await signUp(email.trim(), password);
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
          <span className="eyebrow">Join the conversation</span>
          <h1>Create your account</h1>
          <p>Sign up to start sending messages and get live updates across topics.</p>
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
              placeholder="Min 8 characters"
              required
            />
          </label>

          <button className="button auth-button" type="submit" disabled={loading}>
            {loading ? 'Creating account…' : 'Create account'}
          </button>

          <p className="auth-action">
            Already have an account? <a href="/login">Log in</a>
          </p>
        </form>
      </div>
    </main>
  );
}
