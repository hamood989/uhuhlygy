import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from './ui/button';
import {
  Home,
  Building2,
  Briefcase,
  ArrowRightLeft,
  UserPlus,
  Upload,
  Info,
  LogOut,
  Menu,
  X,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Scroll,
  Wallet,
  User as UserIcon,
  Sparkles
} from 'lucide-react';

const Layout = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [departmentsOpen, setDepartmentsOpen] = useState(false);
  const [transfersOpen, setTransfersOpen] = useState(false);
  const [assignmentsOpen, setAssignmentsOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;

  const departments = [
    { id: 1, name: 'القسم الأول' },
    { id: 2, name: 'القسم الثاني' },
    { id: 3, name: 'القسم الثالث' },
    { id: 4, name: 'القسم الرابع' },
    { id: 5, name: 'القسم الخامس' },
    { id: 6, name: 'القسم السادس' },
    { id: 7, name: 'القسم السابع' },
    { id: 8, name: 'القسم الثامن' },
    { id: 9, name: 'القسم التاسع' },
    { id: 10, name: 'القسم العاشر' },
    { id: 11, name: 'القسم الشرقي' },
    { id: 12, name: 'القسم البلدي الثاني عشر' },
    { id: 'landfill', name: 'وحدة الطمر الصحي' }
  ];

  const years = [2026, 2027, 2028, 2029, 2030];

  // Single nav item (no dropdown)
  const NavItem = ({ to, icon: Icon, label, testid }) => {
    const active = isActive(to);
    return (
      <Link to={to} data-testid={testid} className="block group">
        <div
          className={`relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[14px] font-medium transition-all duration-200 ${
            active
              ? 'bg-gradient-to-l from-emerald-700/80 to-emerald-600/60 text-white shadow-md shadow-emerald-950/30 ring-1 ring-white/10'
              : 'text-emerald-100/85 hover:text-white hover:bg-white/5'
          }`}
        >
          {/* Active indicator (right bar in RTL) */}
          {active && (
            <span className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-7 bg-amber-400 rounded-s-full shadow-[0_0_8px_rgba(251,191,36,0.6)]" />
          )}
          <span
            className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all duration-200 ${
              active
                ? 'bg-white/15 text-white shadow-inner ring-1 ring-white/15'
                : 'bg-emerald-900/40 text-emerald-200 group-hover:bg-emerald-800/60 group-hover:text-white'
            }`}
          >
            <Icon className="h-[18px] w-[18px]" />
          </span>
          <span className="flex-1 text-start">{label}</span>
        </div>
      </Link>
    );
  };

  // Dropdown parent button
  const DropdownButton = ({ open, onToggle, icon: Icon, label, hasActiveChild, testid }) => (
    <button
      onClick={onToggle}
      data-testid={testid}
      className={`w-full relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[14px] font-medium transition-all duration-200 group ${
        open || hasActiveChild
          ? 'bg-white/5 text-white'
          : 'text-emerald-100/85 hover:text-white hover:bg-white/5'
      }`}
    >
      <span
        className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all ${
          open || hasActiveChild
            ? 'bg-emerald-700/50 text-white ring-1 ring-white/10'
            : 'bg-emerald-900/40 text-emerald-200 group-hover:bg-emerald-800/60'
        }`}
      >
        <Icon className="h-[18px] w-[18px]" />
      </span>
      <span className="flex-1 text-start">{label}</span>
      <ChevronDown className={`h-4 w-4 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
    </button>
  );

  // Sub-item link
  const SubLink = ({ to, label, testid }) => {
    const active = isActive(to);
    return (
      <Link
        to={to}
        data-testid={testid}
        className={`group flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] transition-all duration-150 ${
          active
            ? 'bg-emerald-700/40 text-white font-semibold'
            : 'text-emerald-200/80 hover:text-white hover:bg-white/[0.04]'
        }`}
      >
        <span className={`w-1.5 h-1.5 rounded-full transition-all ${active ? 'bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.7)]' : 'bg-emerald-500/50 group-hover:bg-emerald-300'}`} />
        <span>{label}</span>
      </Link>
    );
  };

  const hasActiveDepartment = location.pathname.startsWith('/department/');
  const hasActiveTransfer = location.pathname.startsWith('/transfers/');
  const hasActiveAssignment = location.pathname.startsWith('/assignments/');

  return (
    <div className="min-h-screen bg-slate-50 flex" dir="rtl">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 right-0 z-50 w-72 transform transition-transform duration-300 ease-in-out ${
          sidebarOpen ? 'translate-x-0' : 'translate-x-full'
        } lg:translate-x-0 lg:static overflow-hidden flex flex-col`}
        style={{
          background: 'linear-gradient(180deg, #022c22 0%, #064e3b 50%, #052e2b 100%)',
        }}
        data-testid="sidebar"
      >
        {/* Decorative glow */}
        <div className="absolute top-0 right-0 w-40 h-40 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-32 left-0 w-32 h-32 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

        {/* Logo Block */}
        <div className="relative px-6 pt-7 pb-5 border-b border-white/[0.06]">
          <div className="flex items-center justify-center mb-3">
            <div className="relative">
              <div className="absolute inset-0 bg-amber-400/20 rounded-full blur-xl" />
              <div className="relative bg-white/[0.04] backdrop-blur-sm rounded-2xl p-2.5 ring-1 ring-white/10 shadow-2xl shadow-emerald-950/40">
                <img
                  src="/logo.png"
                  alt="شعار شعبة البيئة"
                  className="h-16 w-16 object-contain drop-shadow-lg"
                />
              </div>
            </div>
          </div>
          <h2 className="text-center text-[17px] font-bold text-white tracking-wide" style={{ fontFamily: 'Cairo, sans-serif' }}>
            شعبة البيئة
          </h2>
          <div className="flex items-center justify-center gap-1.5 mt-1.5">
            <Sparkles className="h-3 w-3 text-amber-400/80" />
            <p className="text-center text-emerald-200/70 text-[11px] font-medium tracking-wider">نظام إدارة البيانات</p>
            <Sparkles className="h-3 w-3 text-amber-400/80" />
          </div>
        </div>

        {/* Navigation */}
        <nav className="relative flex-1 overflow-y-auto px-3 py-4 space-y-1.5 custom-scrollbar">
          <NavItem to="/" icon={Home} label="الرئيسية" testid="sidebar-home-link" />

          {/* Departments Dropdown */}
          <div>
            <DropdownButton
              open={departmentsOpen}
              onToggle={() => setDepartmentsOpen(!departmentsOpen)}
              icon={Building2}
              label="الأقسام"
              hasActiveChild={hasActiveDepartment}
              testid="sidebar-departments-toggle"
            />
            <div
              className={`overflow-hidden transition-all duration-300 ease-in-out ${
                departmentsOpen ? 'max-h-[800px] opacity-100 mt-1.5' : 'max-h-0 opacity-0'
              }`}
            >
              <div className="me-3 ps-3 border-s border-emerald-700/40 space-y-0.5">
                {departments.map((dept) => (
                  <SubLink
                    key={dept.id}
                    to={`/department/${dept.id}`}
                    label={dept.name}
                    testid={`sidebar-department-${dept.id}-link`}
                  />
                ))}
              </div>
            </div>
          </div>

          <NavItem to="/division-staff" icon={Briefcase} label="كادر شعبة البيئة" testid="sidebar-division-staff-link" />

          {/* Transfers Dropdown */}
          <div>
            <DropdownButton
              open={transfersOpen}
              onToggle={() => setTransfersOpen(!transfersOpen)}
              icon={ArrowRightLeft}
              label="المنقولين"
              hasActiveChild={hasActiveTransfer}
              testid="sidebar-transfers-toggle"
            />
            <div
              className={`overflow-hidden transition-all duration-300 ease-in-out ${
                transfersOpen ? 'max-h-96 opacity-100 mt-1.5' : 'max-h-0 opacity-0'
              }`}
            >
              <div className="me-3 ps-3 border-s border-emerald-700/40 space-y-0.5">
                {years.map((year) => (
                  <SubLink
                    key={year}
                    to={`/transfers/${year}`}
                    label={`سنة ${year}`}
                    testid={`sidebar-transfers-${year}-link`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Assignments Dropdown */}
          <div>
            <DropdownButton
              open={assignmentsOpen}
              onToggle={() => setAssignmentsOpen(!assignmentsOpen)}
              icon={UserPlus}
              label="المنسبين"
              hasActiveChild={hasActiveAssignment}
              testid="sidebar-assignments-toggle"
            />
            <div
              className={`overflow-hidden transition-all duration-300 ease-in-out ${
                assignmentsOpen ? 'max-h-96 opacity-100 mt-1.5' : 'max-h-0 opacity-0'
              }`}
            >
              <div className="me-3 ps-3 border-s border-emerald-700/40 space-y-0.5">
                {years.map((year) => (
                  <SubLink
                    key={year}
                    to={`/assignments/${year}`}
                    label={`سنة ${year}`}
                    testid={`sidebar-assignments-${year}-link`}
                  />
                ))}
              </div>
            </div>
          </div>

          <NavItem to="/guards" icon={ShieldCheck} label="جدول الحراس" testid="sidebar-guards-link" />
          <NavItem to="/pledges-warnings" icon={Scroll} label="التعهدات والإنذارات" testid="sidebar-pledges-warnings-link" />
          <NavItem to="/daily-wages" icon={Wallet} label="الأجور اليومية" testid="sidebar-daily-wages-link" />

          {user?.role === 'admin' && (
            <NavItem to="/import" icon={Upload} label="استيراد بيانات" testid="sidebar-import-link" />
          )}

          {/* Subtle divider */}
          <div className="py-1.5">
            <div className="h-px bg-gradient-to-l from-transparent via-emerald-700/40 to-transparent" />
          </div>

          <NavItem to="/about" icon={Info} label="عن النظام" testid="sidebar-about-link" />
        </nav>

        {/* User Info Footer */}
        <div className="relative border-t border-white/[0.06] bg-emerald-950/60 backdrop-blur-sm p-4 space-y-3">
          <div className="flex items-center gap-3 px-1">
            <div className="relative">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-emerald-950 font-bold text-sm shadow-lg ring-2 ring-amber-300/30">
                {user?.username?.charAt(0)?.toUpperCase() || <UserIcon className="h-5 w-5" />}
              </div>
              <span className="absolute -bottom-0.5 -end-0.5 w-3 h-3 bg-emerald-400 rounded-full ring-2 ring-emerald-950" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-white truncate">{user?.username}</p>
              <p className="text-[11px] text-amber-300/90 font-medium tracking-wide">
                {user?.role === 'admin' ? '◆ مدير النظام' : '◇ مستخدم'}
              </p>
            </div>
          </div>
          <Button
            onClick={handleLogout}
            className="w-full bg-white/[0.04] hover:bg-rose-500/20 text-white border border-white/10 hover:border-rose-400/40 transition-all duration-200 backdrop-blur-sm group"
            data-testid="logout-button"
          >
            <LogOut className="h-4 w-4 ms-2 group-hover:translate-x-0.5 transition-transform" />
            <span className="text-sm">تسجيل خروج</span>
          </Button>
        </div>
      </aside>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar (mobile) */}
        <header className="bg-white border-b border-slate-200 px-5 py-3.5 lg:hidden shadow-sm">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
              data-testid="mobile-menu-toggle"
            >
              {sidebarOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
            <h1 className="text-base font-bold text-slate-900">شعبة البيئة</h1>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-5 lg:p-8">{children}</main>
      </div>
    </div>
  );
};

export default Layout;
