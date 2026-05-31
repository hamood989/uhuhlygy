import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import { Card } from '../components/ui/card';
import { Users, Building2, Briefcase, ArrowRightLeft, UserPlus, ShieldCheck } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [guardsCount, setGuardsCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const [statsRes, guardsRes] = await Promise.all([
        axios.get(`${API_URL}/api/stats`, { withCredentials: true }),
        axios.get(`${API_URL}/api/guards`, { withCredentials: true })
      ]);
      setStats(statsRes.data);
      setGuardsCount(guardsRes.data.length);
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

  const statCards = [
    { label: 'إجمالي الموظفين', value: stats?.total_employees || 0, icon: Users, bg: 'bg-emerald-600', iconBg: 'bg-emerald-500' },
    { label: 'وحدة الطمر', value: stats?.landfill || 0, icon: Building2, bg: 'bg-amber-600', iconBg: 'bg-amber-500' },
    { label: 'كادر الشعبة', value: stats?.division || 0, icon: Briefcase, bg: 'bg-sky-600', iconBg: 'bg-sky-500' },
    { label: 'المنقولين', value: stats?.transfers || 0, icon: ArrowRightLeft, bg: 'bg-violet-600', iconBg: 'bg-violet-500' },
    { label: 'المنسبين', value: stats?.assignments || 0, icon: UserPlus, bg: 'bg-rose-600', iconBg: 'bg-rose-500' },
    { label: 'الحراس', value: guardsCount, icon: ShieldCheck, bg: 'bg-teal-600', iconBg: 'bg-teal-500' },
  ];

  const arabicNames = {
    1: 'الأول', 2: 'الثاني', 3: 'الثالث', 4: 'الرابع', 5: 'الخامس',
    6: 'السادس', 7: 'السابع', 8: 'الثامن', 9: 'التاسع', 10: 'العاشر',
    11: 'الشرقي', 12: 'البلدي الثاني عشر'
  };

  return (
    <Layout>
      <div className="space-y-8" data-testid="dashboard">
        {/* Welcome */}
        <div className="relative overflow-hidden rounded-2xl p-8 text-white" style={{ background: 'linear-gradient(135deg, #064e3b 0%, #047857 50%, #059669 100%)' }}>
          <div className="absolute top-0 left-0 w-40 h-40 bg-white/5 rounded-full -translate-x-10 -translate-y-10"></div>
          <div className="absolute bottom-0 right-0 w-56 h-56 bg-white/5 rounded-full translate-x-16 translate-y-16"></div>
          <div className="relative z-10">
            <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: 'Cairo, sans-serif' }}>مرحباً بك، {user?.username}</h1>
            <p className="text-emerald-200 text-lg">لوحة تحكم نظام إدارة بيانات شعبة البيئة</p>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {statCards.map((card) => (
            <div key={card.label} className={`${card.bg} rounded-xl p-5 text-white shadow-lg hover:shadow-xl transition-all hover:-translate-y-0.5`}>
              <div className={`${card.iconBg} w-10 h-10 rounded-lg flex items-center justify-center mb-3`}>
                <card.icon className="h-5 w-5 text-white" />
              </div>
              <p className="text-3xl font-bold">{card.value}</p>
              <p className="text-white/80 text-sm mt-1">{card.label}</p>
            </div>
          ))}
        </div>

        {/* Departments Grid */}
        <div>
          <h2 className="text-xl font-bold text-slate-900 mb-4" style={{ fontFamily: 'Cairo, sans-serif' }}>الأقسام البلدية</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {stats?.departments && Object.entries(stats.departments).map(([name, count]) => {
              const num = parseInt(name.replace('القسم ', ''));
              const displayName = arabicNames[num] || name;
              return (
                <Card key={name} className="p-4 border-slate-200 hover:border-emerald-300 hover:shadow-md transition-all cursor-default">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-500">{num <= 12 ? `القسم ${displayName}` : name}</p>
                      <p className="text-2xl font-bold text-slate-900">{count}</p>
                    </div>
                    <div className="w-10 h-10 bg-emerald-50 rounded-lg flex items-center justify-center">
                      <span className="text-emerald-700 font-bold text-sm">{num}</span>
                    </div>
                  </div>
                </Card>
              );
            })}
            {/* Landfill */}
            <Card className="p-4 border-slate-200 hover:border-amber-300 hover:shadow-md transition-all">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">وحدة الطمر الصحي</p>
                  <p className="text-2xl font-bold text-slate-900">{stats?.landfill || 0}</p>
                </div>
                <div className="w-10 h-10 bg-amber-50 rounded-lg flex items-center justify-center">
                  <Building2 className="h-5 w-5 text-amber-600" />
                </div>
              </div>
            </Card>
            {/* Division */}
            <Card className="p-4 border-slate-200 hover:border-sky-300 hover:shadow-md transition-all">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">كادر شعبة البيئة</p>
                  <p className="text-2xl font-bold text-slate-900">{stats?.division || 0}</p>
                </div>
                <div className="w-10 h-10 bg-sky-50 rounded-lg flex items-center justify-center">
                  <Briefcase className="h-5 w-5 text-sky-600" />
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default Dashboard;
