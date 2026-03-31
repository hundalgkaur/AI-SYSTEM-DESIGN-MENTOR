import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { signup } from '../api/auth';
import { useAuth } from '../context/AuthContext';

function validate(name, email, password, confirm) {
  const errors = {};
  if (!name.trim())                        errors.name     = 'Name is required';
  if (!email.trim())                       errors.email    = 'Email is required';
  else if (!/\S+@\S+\.\S+/.test(email))   errors.email    = 'Enter a valid email';
  if (!password)                           errors.password = 'Password is required';
  else if (password.length < 6)            errors.password = 'Minimum 6 characters';
  if (confirm !== password)                errors.confirm  = 'Passwords do not match';
  return errors;
}

function Spinner() {
  return (
    <svg
      className="animate-spin h-5 w-5 text-white inline-block"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor"
        d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  );
}

// Reusable field component — keeps the JSX clean below
function Field({ label, name, type = 'text', placeholder, value, onChange, error }) {
  return (
    <div>
      <label className="block text-sm font-semibold text-gray-700 dark:text-slate-300 mb-1.5">{label}</label>
      <input
        name={name}
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        className={`w-full px-4 py-2.5 rounded-lg border text-sm
          text-gray-800 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500
          focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent transition
          ${error
            ? 'border-red-400 bg-red-50 dark:bg-red-900/20'
            : 'border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700'}`}
      />
      {error && (
        <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
          <span>⚠</span> {error}
        </p>
      )}
    </div>
  );
}

export default function SignupPage() {
  const navigate      = useNavigate();
  const { loginUser } = useAuth();

  const [form, setForm]       = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors]   = useState({});
  const [loading, setLoading] = useState(false);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const validationErrors = validate(form.name, form.email, form.password, form.confirm);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setLoading(true);
    try {
      const { token, user } = await signup(form.name, form.email, form.password);
      loginUser(token, user);
      toast.success(`Account created! Welcome, ${user.name}.`);
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Signup failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 p-4">

      <div className="w-full max-w-md bg-white dark:bg-slate-800 rounded-2xl shadow-2xl overflow-hidden">

        {/* Top accent bar */}
        <div className="h-1.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />

        <div className="p-8">

          {/* Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-indigo-50 mb-4">
              <svg className="w-7 h-7 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-gray-800 dark:text-slate-100">Create Account</h1>
            <p className="text-gray-500 dark:text-slate-400 text-sm mt-1">Start designing systems with AI</p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Field label="Full Name"         name="name"     type="text"     placeholder="John Doe"              value={form.name}     onChange={handleChange} error={errors.name}     />
            <Field label="Email address"     name="email"    type="email"    placeholder="john@example.com"      value={form.email}    onChange={handleChange} error={errors.email}    />
            <Field label="Password"          name="password" type="password" placeholder="Min. 6 characters"     value={form.password} onChange={handleChange} error={errors.password} />
            <Field label="Confirm Password"  name="confirm"  type="password" placeholder="Repeat your password"  value={form.confirm}  onChange={handleChange} error={errors.confirm}  />

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg
                font-semibold text-white text-sm
                bg-gradient-to-r from-indigo-500 to-purple-600
                hover:from-indigo-600 hover:to-purple-700
                focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-offset-2
                disabled:opacity-60 disabled:cursor-not-allowed
                transition-all duration-200 shadow-md hover:shadow-lg mt-2"
            >
              {loading ? <><Spinner /> Creating account…</> : 'Sign Up'}
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 dark:text-slate-400 mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-indigo-600 font-semibold hover:underline">
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
