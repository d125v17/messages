import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="container">
      <div className="card">
        <div className="header">
          <div>
            <h1>Messages App</h1>
            <p>Real-time messaging with topics, auth, and timestamp filtering.</p>
          </div>
          <nav>
            <Link href="/login" className="button">Login</Link>
            <Link href="/sign-up" className="button secondary" style={{ marginLeft: '0.75rem' }}>
              Sign Up
            </Link>
          </nav>
        </div>

        <div>
          <p>The backend is available at <code>http://localhost:3000</code>.</p>
          <p>After login, you can access the protected messages page.</p>
        </div>
      </div>
    </main>
  );
}
