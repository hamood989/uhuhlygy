import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { LogIn, Shield, Eye, EyeOff } from 'lucide-react';

const LOGO_URL = "https://customer-assets.emergentagent.com/job_5bf0238a-ab23-4c6d-ad2e-bf3a118b1985/artifacts/xmnkqocg_%D8%B4%D8%B9%D8%A7%D8%B1%20%D8%A7%D9%84%D9%85%D9%88%D9%82%D8%B9%20%D8%A7%D9%84%D8%A7%D9%83%D8%AA%D8%B1%D9%88%D9%86%D9%8A.png";

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const result = await login(username, password);
    if (result.success) {
      navigate('/');
    } else {
      setError(result.error);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex" dir="rtl">
      {/* Right Side - Visual Panel */}
      <div className="hidden lg:flex lg:w-[55%] relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #064e3b 0%, #065f46 30%, #047857 60%, #059669 100%)' }}>
        {/* Decorative patterns */}
        <div className="absolute inset-0" style={{
          backgroundImage: `
            radial-gradient(circle at 20% 80%, rgba(255,255,255,0.05) 0%, transparent 50%),
            radial-gradient(circle at 80% 20%, rgba(255,255,255,0.08) 0%, transparent 50%),
            radial-gradient(circle at 50% 50%, rgba(255,255,255,0.03) 0%, transparent 70%)
          `
        }}></div>

        {/* Geometric lines */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 right-20 w-64 h-64 border border-white/30 rounded-full"></div>
          <div className="absolute bottom-32 left-16 w-48 h-48 border border-white/20 rounded-full"></div>
          <div className="absolute top-1/2 right-1/3 w-32 h-32 border border-white/15 rounded-full"></div>
        </div>

        <div className="relative z-10 flex flex-col items-center justify-center w-full px-16">
          {/* Logo */}
          <div className="mb-10 p-6 bg-white/10 backdrop-blur-sm rounded-3xl border border-white/20 shadow-2xl">
            <img
              src={LOGO_URL}
              alt="شعار شعبة البيئة"
              className="h-40 w-40 object-contain drop-shadow-lg"
              data-testid="login-logo"
            />
          </div>

          {/* Title */}
          <h1 className="text-4xl font-bold text-white mb-4 text-center leading-relaxed" style={{ fontFamily: 'Cairo, sans-serif' }}>
            مديرية بلدية الفلوجة
          </h1>
          <div className="w-24 h-1 bg-emerald-300 rounded-full mb-6"></div>
          <h2 className="text-2xl font-semibold text-emerald-100 mb-3 text-center" style={{ fontFamily: 'Cairo, sans-serif' }}>
            شعبة البيئة
          </h2>
          <p className="text-emerald-200 text-center text-lg max-w-md leading-relaxed">
            نظام إدارة بيانات الموظفين الرقمي
          </p>

          {/* Features */}
          <div className="mt-12 grid grid-cols-3 gap-8 text-center">
            <div className="flex flex-col items-center">
              <div className="w-14 h-14 bg-white/10 backdrop-blur-sm rounded-2xl flex items-center justify-center mb-3 border border-white/20">
                <Shield className="h-7 w-7 text-emerald-200" />
              </div>
              <span className="text-emerald-200 text-sm">نظام آمن</span>
            </div>
            <div className="flex flex-col items-center">
              <div className="w-14 h-14 bg-white/10 backdrop-blur-sm rounded-2xl flex items-center justify-center mb-3 border border-white/20">
                <svg className="h-7 w-7 text-emerald-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21" />
                </svg>
              </div>
              <span className="text-emerald-200 text-sm">12 قسم بلدي</span>
            </div>
            <div className="flex flex-col items-center">
              <div className="w-14 h-14 bg-white/10 backdrop-blur-sm rounded-2xl flex items-center justify-center mb-3 border border-white/20">
                <svg className="h-7 w-7 text-emerald-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375m16.5 0v3.75m-16.5-3.75v3.75m16.5 0v3.75C20.25 16.153 16.556 18 12 18s-8.25-1.847-8.25-4.125v-3.75m16.5 0c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125" />
                </svg>
              </div>
              <span className="text-emerald-200 text-sm">قاعدة بيانات</span>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="absolute bottom-0 left-0 right-0 py-4 px-8 bg-black/10 backdrop-blur-sm">
          <p className="text-center text-emerald-300 text-sm">
            بيئة عمل داخلية آمنة &bull; شبكة محلية
          </p>
        </div>
      </div>

      {/* Left Side - Login Form */}
      <div className="flex-1 flex items-center justify-center bg-slate-50 px-6 lg:px-16">
        <div className="w-full max-w-md">
          {/* Mobile Logo */}
          <div className="flex justify-center mb-8 lg:hidden">
            <img src={LOGO_URL} alt="شعار" className="h-24 w-24 object-contain" />
          </div>

          {/* Form Header */}
          <div className="mb-10">
            <h2 className="text-3xl font-bold text-slate-900 mb-2" style={{ fontFamily: 'Cairo, sans-serif' }}>
              تسجيل الدخول
            </h2>
            <p className="text-slate-500">أدخل بيانات الدخول للوصول إلى النظام</p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6" data-testid="login-form">
            <div className="space-y-2">
              <Label htmlFor="username" className="text-slate-700 font-semibold text-sm">
                اسم المستخدم
              </Label>
              <div className="relative">
                <Input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="h-12 pe-12 text-base bg-white border-slate-300 focus:border-emerald-600 focus:ring-emerald-600 rounded-xl"
                  placeholder="أدخل اسم المستخدم"
                  required
                  data-testid="login-username-input"
                />
                <div className="absolute left-4 top-1/2 -translate-y-1/2">
                  <svg className="h-5 w-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                  </svg>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-slate-700 font-semibold text-sm">
                كلمة المرور
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-12 pe-12 ps-12 text-base bg-white border-slate-300 focus:border-emerald-600 focus:ring-emerald-600 rounded-xl"
                  placeholder="أدخل كلمة المرور"
                  required
                  data-testid="login-password-input"
                />
                <div className="absolute left-4 top-1/2 -translate-y-1/2">
                  <svg className="h-5 w-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                  </svg>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                  tabIndex={-1}
                  data-testid="toggle-password-visibility"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm flex items-center gap-2" data-testid="login-error-message">
                <svg className="h-5 w-5 text-red-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                </svg>
                <span>{error}</span>
              </div>
            )}

            <Button
              type="submit"
              className="w-full h-12 text-base font-semibold rounded-xl shadow-lg shadow-emerald-700/25 transition-all duration-200 hover:shadow-xl hover:shadow-emerald-700/30"
              style={{ background: 'linear-gradient(135deg, #064e3b, #047857)' }}
              disabled={loading}
              data-testid="login-submit-button"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-e-transparent"></div>
                  جاري تسجيل الدخول...
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  <LogIn className="h-5 w-5" />
                  تسجيل الدخول
                </span>
              )}
            </Button>
          </form>

          {/* Footer */}
          <div className="mt-12 pt-8 border-t border-slate-200">
            <div className="text-center space-y-2">
              <p className="text-xs text-slate-400">
                المطور: محمد عبد الرحمن
              </p>
              <p className="text-xs text-slate-400">
                جميع الحقوق التقنية محفوظة للشعبة &copy; 2026
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
