import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import './Register.css';

export default function Register() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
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

    if (formData.password !== formData.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    try {
      setLoading(true);

      await register({
        name: formData.name,
        email: formData.email,
        password: formData.password,
      });

      toast.success('Account created successfully!');
      navigate('/');
    } catch (error) {
      toast.error(error.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container register-container">

        <section className="auth-brand-panel">
          <Link to="/register" className="auth-brand">
            <span className="auth-logo">P</span>
            <span>PrepTrack</span>
          </Link>

          <div className="auth-brand-content">
            <span className="auth-eyebrow">START YOUR JOURNEY</span>

            <h2>
              Build your skills.
              <br />
              Track your growth.
              <br />
              Shape your future.
            </h2>

            <p>
              One place to organize your learning, monitor your preparation,
              and become placement ready.
            </p>

            <div className="auth-feature-list">
              <div>✓ Set your preparation goals</div>
              <div>✓ Track your daily progress</div>
              <div>✓ Stay ready for opportunities</div>
            </div>
          </div>

          <div className="auth-brand-footer">
            Every big achievement starts with one step.
          </div>
        </section>

        <section className="auth-form-panel register-form-panel">
          <div className="auth-form-content">

            <div className="auth-mobile-brand">
              <span className="auth-logo">P</span>
              <span>PrepTrack</span>
            </div>

            <span className="auth-form-eyebrow">GET STARTED</span>

            <h1>Create your account</h1>

            <p className="auth-description">
              Let's get you ready for your dream placement!
            </p>

            <form onSubmit={handleSubmit} className="auth-form">

              <div className="auth-field">
                <label htmlFor="register-name">Full name</label>
                <input
                  id="register-name"
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                  autoComplete="name"
                  required
                />
              </div>

              <div className="auth-field">
                <label htmlFor="register-email">Email address</label>
                <input
                  id="register-email"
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
                <label htmlFor="register-password">Password</label>

                <div className="auth-password-wrapper">
                  <input
                    id="register-password"
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Create a password"
                    minLength={6}
                    autoComplete="new-password"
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

              <div className="auth-field">
                <label htmlFor="register-confirm">Confirm password</label>
                <input
                  id="register-confirm"
                  type={showPassword ? 'text' : 'password'}
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="Re-enter your password"
                  minLength={6}
                  autoComplete="new-password"
                  required
                />
              </div>

              <button
                type="submit"
                className="auth-submit"
                disabled={loading}
              >
                {loading ? 'Creating account...' : 'Create Account →'}
              </button>

            </form>

            <p className="auth-switch">
              Already have an account?
              <Link to="/login">Sign in</Link>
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