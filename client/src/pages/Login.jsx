import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import './Login.css';

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);
      await login(formData);
      toast.success('Login successful!');
      navigate('/');
    } catch (error) {
      toast.error(error.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container">

        <section className="auth-brand-panel">
          <Link to="/login" className="auth-brand">
            <span className="auth-logo">P</span>
            <span>PrepTrack</span>
          </Link>

          <div className="auth-brand-content">
            <span className="auth-eyebrow">YOUR PLACEMENT JOURNEY</span>

            <h2>
              Prepare smarter.
              <br />
              Grow faster.
              <br />
              Get placed.
            </h2>

            <p>
              Keep your preparation organized, track your progress,
              and move one step closer to your dream career.
            </p>

            <div className="auth-feature-list">
              <div>✓ Track your DSA progress</div>
              <div>✓ Organize your study schedule</div>
              <div>✓ Manage your placement journey</div>
            </div>
          </div>

          <div className="auth-brand-footer">
            Your goals. Your progress. Your future.
          </div>
        </section>

        <section className="auth-form-panel">
          <div className="auth-mobile-brand">
            <span className="auth-logo">P</span>
            <span>PrepTrack</span>
          </div>

          <div className="auth-form-content">
            <span className="auth-form-eyebrow">WELCOME BACK</span>

            <h1>Sign in to your account</h1>

            <p className="auth-description">
              Continue where you left off. Your journey awaits!
            </p>

            <form onSubmit={handleSubmit} className="auth-form">

              <div className="auth-field">
                <label htmlFor="login-email">Email address</label>
                <input
                  id="login-email"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                />
              </div>

              <div className="auth-field">
                <label htmlFor="login-password">Password</label>

                <div className="auth-password-wrapper">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                  />

                  <button
                    type="button"
                    className="auth-show-password"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="auth-submit"
                disabled={loading}
              >
                {loading ? 'Signing in...' : 'Sign In →'}
              </button>

            </form>

            <p className="auth-switch">
              Don't have an account?
              <Link to="/register">Create an account</Link>
            </p>

            <div className="auth-copyright">
              © 2027 PrepTrack. All rights reserved.
            </div>
          </div>
        </section>

      </div>
    </div>
  );
}