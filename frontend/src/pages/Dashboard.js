import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import PageHeader, { THEMES } from '../components/PageHeader';
import GlobalSearch from '../components/GlobalSearch';
import {
  Users, Building2, Briefcase, ArrowRightLeft, UserPlus,
  ShieldCheck, LayoutDashboard, Scroll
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
    {
      label: 'التعهدات والإنذارات',
      value: (stats?.pledges || 0) + (stats?.warnings || 0),
      icon: Scroll,
      gradient: 'from-indigo-600 to-fuchsia-600',
      ring: 'ring-indigo-200',
      to: '/pledges-warnings',
      breakdown: [
        { label: 'تعهدات', value: stats?.pledges || 0 },
        { label: 'إنذارات', value: stats?.warnings || 0 },
      ]
    },
  ];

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
          {card.breakdown && (
            <div className="mt-2.5 flex gap-2">
              {card.breakdown.map((b) => (
                <span key={b.label} className="text-[10.5px] bg-white/15 px-2 py-0.5 rounded-full ring-1 ring-white/20 backdrop-blur-sm">
                  {b.label}: <span className="font-bold">{b.value}</span>
                </span>
              ))}
            </div>
          )}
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
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-4">
          {primaryStats.map((card) => <StatCard key={card.label} card={card} />)}
        </div>

        {/* Global Search */}
        <GlobalSearch />
      </div>
    </Layout>
  );
};

export default Dashboard;
