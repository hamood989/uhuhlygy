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
  ShieldCheck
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

  const years = [2030, 2029, 2028, 2027, 2026];

  return (
    <div className="min-h-screen bg-slate-50 flex" dir="rtl">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 right-0 z-50 w-72 bg-emerald-900 text-white transform transition-transform duration-300 ease-in-out ${
          sidebarOpen ? 'translate-x-0' : 'translate-x-full'
        } lg:translate-x-0 lg:static overflow-y-auto`}
        data-testid="sidebar"
      >
        {/* Logo */}
        <div className="p-6 border-b border-emerald-800">
          <div className="flex items-center justify-center mb-4">
            <img
              src="https://customer-assets.emergentagent.com/job_5bf0238a-ab23-4c6d-ad2e-bf3a118b1985/artifacts/xmnkqocg_%D8%B4%D8%B9%D8%A7%D8%B1%20%D8%A7%D9%84%D9%85%D9%88%D9%82%D8%B9%20%D8%A7%D9%84%D8%A7%D9%83%D8%AA%D8%B1%D9%88%D9%86%D9%8A.png"
              alt="شعار"
              className="h-20 w-20 object-contain"
            />
          </div>
          <h2 className="text-center text-lg font-bold">شعبة البيئة</h2>
          <p className="text-center text-emerald-200 text-sm mt-1">نظام إدارة البيانات</p>
        </div>

        {/* Navigation */}
        <nav className="p-4 space-y-2">
          <Link
            to="/"
            className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              isActive('/') ? 'bg-emerald-800 text-white' : 'text-emerald-100 hover:bg-emerald-800'
            }`}
            data-testid="sidebar-home-link"
          >
            <Home className="h-5 w-5" />
            <span>الرئيسية</span>
          </Link>

          {/* Departments Dropdown */}
          <div>
            <button
              onClick={() => setDepartmentsOpen(!departmentsOpen)}
              className="w-full flex items-center justify-between px-4 py-3 rounded-lg text-emerald-100 hover:bg-emerald-800 transition-colors"
              data-testid="sidebar-departments-toggle"
            >
              <div className="flex items-center gap-3">
                <Building2 className="h-5 w-5" />
                <span>الأقسام</span>
              </div>
              {departmentsOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            {departmentsOpen && (
              <div className="me-8 mt-2 space-y-1">
                {departments.map((dept) => (
                  <Link
                    key={dept.id}
                    to={`/department/${dept.id}`}
                    className={`block px-4 py-2 rounded-lg text-sm transition-colors ${
                      isActive(`/department/${dept.id}`)
                        ? 'bg-emerald-800 text-white'
                        : 'text-emerald-200 hover:bg-emerald-800'
                    }`}
                    data-testid={`sidebar-department-${dept.id}-link`}
                  >
                    {dept.name}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <Link
            to="/division-staff"
            className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              isActive('/division-staff') ? 'bg-emerald-800 text-white' : 'text-emerald-100 hover:bg-emerald-800'
            }`}
            data-testid="sidebar-division-staff-link"
          >
            <Briefcase className="h-5 w-5" />
            <span>كادر شعبة البيئة</span>
          </Link>

          {/* Transfers Dropdown */}
          <div>
            <button
              onClick={() => setTransfersOpen(!transfersOpen)}
              className="w-full flex items-center justify-between px-4 py-3 rounded-lg text-emerald-100 hover:bg-emerald-800 transition-colors"
              data-testid="sidebar-transfers-toggle"
            >
              <div className="flex items-center gap-3">
                <ArrowRightLeft className="h-5 w-5" />
                <span>المنقولين</span>
              </div>
              {transfersOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            {transfersOpen && (
              <div className="me-8 mt-2 space-y-1">
                {years.map((year) => (
                  <Link
                    key={year}
                    to={`/transfers/${year}`}
                    className={`block px-4 py-2 rounded-lg text-sm transition-colors ${
                      isActive(`/transfers/${year}`)
                        ? 'bg-emerald-800 text-white'
                        : 'text-emerald-200 hover:bg-emerald-800'
                    }`}
                    data-testid={`sidebar-transfers-${year}-link`}
                  >
                    {year}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Assignments Dropdown */}
          <div>
            <button
              onClick={() => setAssignmentsOpen(!assignmentsOpen)}
              className="w-full flex items-center justify-between px-4 py-3 rounded-lg text-emerald-100 hover:bg-emerald-800 transition-colors"
              data-testid="sidebar-assignments-toggle"
            >
              <div className="flex items-center gap-3">
                <UserPlus className="h-5 w-5" />
                <span>المنسبين</span>
              </div>
              {assignmentsOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            {assignmentsOpen && (
              <div className="me-8 mt-2 space-y-1">
                {years.map((year) => (
                  <Link
                    key={year}
                    to={`/assignments/${year}`}
                    className={`block px-4 py-2 rounded-lg text-sm transition-colors ${
                      isActive(`/assignments/${year}`)
                        ? 'bg-emerald-800 text-white'
                        : 'text-emerald-200 hover:bg-emerald-800'
                    }`}
                    data-testid={`sidebar-assignments-${year}-link`}
                  >
                    {year}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <Link
            to="/guards"
            className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              isActive('/guards') ? 'bg-emerald-800 text-white' : 'text-emerald-100 hover:bg-emerald-800'
            }`}
            data-testid="sidebar-guards-link"
          >
            <ShieldCheck className="h-5 w-5" />
            <span>جدول الحراس</span>
          </Link>

          {user?.role === 'admin' && (
            <Link
              to="/import"
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                isActive('/import') ? 'bg-emerald-800 text-white' : 'text-emerald-100 hover:bg-emerald-800'
              }`}
              data-testid="sidebar-import-link"
            >
              <Upload className="h-5 w-5" />
              <span>استيراد بيانات</span>
            </Link>
          )}

          <Link
            to="/about"
            className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              isActive('/about') ? 'bg-emerald-800 text-white' : 'text-emerald-100 hover:bg-emerald-800'
            }`}
            data-testid="sidebar-about-link"
          >
            <Info className="h-5 w-5" />
            <span>عن النظام</span>
          </Link>
        </nav>

        {/* User Info */}
        <div className="absolute bottom-0 start-0 end-0 p-4 border-t border-emerald-800 bg-emerald-950">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-sm font-medium text-white">{user?.username}</p>
              <p className="text-xs text-emerald-300">
                {user?.role === 'admin' ? 'مدير' : 'مستخدم'}
              </p>
            </div>
          </div>
          <Button
            onClick={handleLogout}
            variant="outline"
            className="w-full text-white border-emerald-700 hover:bg-emerald-800"
            data-testid="logout-button"
          >
            <LogOut className="h-4 w-4 ms-2" />
            تسجيل خروج
          </Button>
        </div>
      </aside>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Top Bar */}
        <header className="bg-white border-b border-slate-200 px-6 py-4 lg:hidden">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg"
              data-testid="mobile-menu-toggle"
            >
              {sidebarOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
            <h1 className="text-lg font-bold text-slate-900">شعبة البيئة</h1>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
};

export default Layout;