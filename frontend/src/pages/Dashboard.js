import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import PageHeader, { THEMES } from '../components/PageHeader';
import GlobalSearch from '../components/GlobalSearch';
import {
  Users, Building2, Briefcase, ArrowRightLeft, UserPlus,
  ShieldCheck, LayoutDashboard, FileText, AlertTriangle,
  Wallet, UserX
} from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const { data } = await axios.get(`${API_URL}/api/stats`, { withCredentials: true });
      setStats(data);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-96">
          <div className="inline-block h-12 w-12 animate-spin rounded-full border-4 border-solid border-emerald-600 border-e-transparent"></div>
        </div>
      </Layout>
    );
  }

  // Primary stats — main counters
  const primaryStats = [
    { label: 'إجمالي الموظفين', value: stats?.total_employees || 0, icon: Users, gradient: 'from-emerald-600 to-emerald-700', ring: 'ring-emerald-200', to: null },
    { label: 'وحدة الطمر', value: stats?.landfill || 0, icon: Building2, gradient: 'from-amber-500 to-orange-600', ring: 'ring-amber-200', to: '/department/landfill' },
    { label: 'كادر الشعبة', value: stats?.division || 0, icon: Briefcase, gradient: 'from-sky-500 to-blue-600', ring: 'ring-sky-200', to: '/division-staff' },
    { label: 'المنقولين', value: stats?.transfers || 0, icon: ArrowRightLeft, gradient: 'from-violet-500 to-purple-600', ring: 'ring-violet-200', to: '/transfers/2026' },
    { label: 'المنسبين', value: stats?.assignments || 0, icon: UserPlus, gradient: 'from-rose-500 to-pink-600', ring: 'ring-rose-200', to: '/assignments/2026' },
    { label: 'الحراس', value: stats?.guards || 0, icon: ShieldCheck, gradient: 'from-teal-500 to-cyan-600', ring: 'ring-teal-200', to: '/guards' },
  ];

  // Secondary stats — pledges/warnings/wages
  const secondaryStats = [
    { label: 'التعهدات', value: stats?.pledges || 0, icon: FileText, color: 'emerald', to: '/pledges-warnings' },
    { label: 'الإنذارات', value: stats?.warnings || 0, icon: AlertTriangle, color: 'rose', to: '/pledges-warnings' },
    { label: 'الأجور اليومية (نشط)', value: stats?.daily_wages_active || 0, icon: Wallet, color: 'sky', to: '/daily-wages' },
    { label: 'إنهاء الخدمات', value: stats?.daily_wages_terminated || 0, icon: UserX, color: 'slate', to: '/daily-wages' },
  ];

  const secondaryColorMap = {
    emerald: { bg: 'bg-emerald-50', text: 'text-emerald-700', icon: 'bg-emerald-100 text-emerald-700', border: 'border-emerald-100 hover:border-emerald-300', value: 'text-emerald-900' },
    rose: { bg: 'bg-rose-50', text: 'text-rose-700', icon: 'bg-rose-100 text-rose-700', border: 'border-rose-100 hover:border-rose-300', value: 'text-rose-900' },
    sky: { bg: 'bg-sky-50', text: 'text-sky-700', icon: 'bg-sky-100 text-sky-700', border: 'border-sky-100 hover:border-sky-300', value: 'text-sky-900' },
    slate: { bg: 'bg-slate-50', text: 'text-slate-700', icon: 'bg-slate-100 text-slate-700', border: 'border-slate-200 hover:border-slate-400', value: 'text-slate-900' },
  };

  const StatCard = ({ card }) => {
    const content = (
      <div
        className={`relative overflow-hidden rounded-2xl p-5 text-white shadow-md transition-all duration-300 bg-gradient-to-br ${card.gradient} ring-1 ${card.ring} ${card.to ? 'hover:shadow-xl hover:-translate-y-1 cursor-pointer' : ''}`}
        data-testid={`stat-card-${card.label}`}
      >
        <div className="absolute -top-4 -left-4 w-24 h-24 bg-white/10 rounded-full" />
        <div className="relative">
          <div className="bg-white/20 backdrop-blur-sm w-11 h-11 rounded-xl flex items-center justify-center mb-3 ring-1 ring-white/20">
            <card.icon className="h-5 w-5 text-white" />
          </div>
          <p className="text-3xl font-extrabold tracking-tight">{card.value}</p>
          <p className="text-white/85 text-sm mt-1 font-medium">{card.label}</p>
        </div>
      </div>
    );
    return card.to ? <Link to={card.to}>{content}</Link> : content;
  };

  return (
    <Layout>
      <div className="space-y-7" data-testid="dashboard">
        <PageHeader
          title={`مرحباً بك، ${user?.username}`}
          subtitle="لوحة تحكم نظام إدارة بيانات شعبة البيئة"
          icon={LayoutDashboard}
          gradient={THEMES.emerald}
        />

        {/* Primary Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {primaryStats.map((card) => <StatCard key={card.label} card={card} />)}
        </div>

        {/* Secondary Stats — softer cards */}
        <div>
          <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
            <span className="w-1 h-4 bg-emerald-500 rounded-full" />
            <span>السجلات الإدارية</span>
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {secondaryStats.map((card) => {
              const c = secondaryColorMap[card.color];
              return (
                <Link
                  to={card.to}
                  key={card.label}
                  data-testid={`stat-card-${card.label}`}
                  className={`group relative overflow-hidden rounded-2xl border ${c.border} bg-white p-5 shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-0.5`}
                >
                  <div className="flex items-center gap-4">
                    <div className={`${c.icon} w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ring-1 ring-white shadow-inner`}>
                      <card.icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className={`text-3xl font-extrabold ${c.value} tracking-tight leading-none`}>{card.value}</p>
                      <p className="text-slate-600 text-sm mt-1.5 font-medium truncate">{card.label}</p>
                    </div>
                  </div>
                  <div className={`absolute -bottom-6 -end-6 w-20 h-20 rounded-full ${c.bg} opacity-50 group-hover:scale-125 transition-transform duration-500`} />
                </Link>
              );
            })}
          </div>
        </div>

        {/* Global Search */}
        <GlobalSearch />
      </div>
    </Layout>
  );
};

export default Dashboard;
