import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import { Card } from '../components/ui/card';
import { Users, Building2, Briefcase, ArrowRightLeft, UserPlus } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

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
      const { data } = await axios.get(`${API_URL}/api/stats`, {
        withCredentials: true
      });
      setStats(data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <div className="inline-block h-12 w-12 animate-spin rounded-full border-4 border-solid border-emerald-600 border-e-transparent"></div>
            <p className="mt-4 text-slate-600">جاري التحميل...</p>
          </div>
        </div>
      </Layout>
    );
  }

  const chartData = stats?.departments
    ? Object.entries(stats.departments).map(([name, value]) => ({
        name: name.replace('القسم ', 'قسم '),
        عدد_الموظفين: value
      }))
    : [];

  return (
    <Layout>
      <div className="space-y-8" data-testid="dashboard">
        {/* Welcome Section */}
        <div className="bg-gradient-to-l from-emerald-700 to-emerald-800 rounded-xl p-8 text-white shadow-lg">
          <h1 className="text-3xl font-bold mb-2">مرحباً بك, {user?.username}</h1>
          <p className="text-emerald-100">لوحة تحكم نظام إدارة بيانات شعبة البيئة</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
          <Card className="p-6 border-slate-200 hover:shadow-lg transition-shadow">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-600 mb-1">إجمالي الموظفين</p>
                <p className="text-3xl font-bold text-slate-900" data-testid="total-employees-count">{stats?.total_employees || 0}</p>
              </div>
              <div className="p-3 bg-emerald-100 rounded-lg">
                <Users className="h-6 w-6 text-emerald-700" />
              </div>
            </div>
          </Card>

          <Card className="p-6 border-slate-200 hover:shadow-lg transition-shadow">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-600 mb-1">وحدة الطمر</p>
                <p className="text-3xl font-bold text-slate-900">{stats?.landfill || 0}</p>
              </div>
              <div className="p-3 bg-amber-100 rounded-lg">
                <Building2 className="h-6 w-6 text-amber-700" />
              </div>
            </div>
          </Card>

          <Card className="p-6 border-slate-200 hover:shadow-lg transition-shadow">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-600 mb-1">كادر الشعبة</p>
                <p className="text-3xl font-bold text-slate-900">{stats?.division || 0}</p>
              </div>
              <div className="p-3 bg-blue-100 rounded-lg">
                <Briefcase className="h-6 w-6 text-blue-700" />
              </div>
            </div>
          </Card>

          <Card className="p-6 border-slate-200 hover:shadow-lg transition-shadow">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-600 mb-1">المنقولين</p>
                <p className="text-3xl font-bold text-slate-900">{stats?.transfers || 0}</p>
              </div>
              <div className="p-3 bg-purple-100 rounded-lg">
                <ArrowRightLeft className="h-6 w-6 text-purple-700" />
              </div>
            </div>
          </Card>

          <Card className="p-6 border-slate-200 hover:shadow-lg transition-shadow">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-600 mb-1">المنسبين</p>
                <p className="text-3xl font-bold text-slate-900">{stats?.assignments || 0}</p>
              </div>
              <div className="p-3 bg-cyan-100 rounded-lg">
                <UserPlus className="h-6 w-6 text-cyan-700" />
              </div>
            </div>
          </Card>
        </div>

        {/* Chart */}
        <Card className="p-6 border-slate-200">
          <h2 className="text-xl font-bold text-slate-900 mb-6">توزيع الموظفين حسب الأقسام</h2>
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={chartData} dir="ltr">
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" stroke="#64748b" style={{ fontSize: '13px' }} />
              <YAxis stroke="#64748b" style={{ fontSize: '13px' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  direction: 'rtl'
                }}
              />
              <Legend wrapperStyle={{ direction: 'rtl' }} />
              <Bar dataKey="عدد_الموظفين" fill="#047857" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </Layout>
  );
};

export default Dashboard;