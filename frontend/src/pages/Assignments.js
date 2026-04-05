import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { toast } from 'sonner';
import { Printer } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const Assignments = () => {
  const { year } = useParams();
  const { user } = useAuth();
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAssignments();
  }, [year]);

  const fetchAssignments = async () => {
    try {
      const { data } = await axios.get(`${API_URL}/api/assignments`, {
        params: { year: parseInt(year) },
        withCredentials: true
      });
      setAssignments(data);
    } catch (error) {
      toast.error('حدث خطأ في جلب البيانات');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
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

  return (
    <Layout>
      <div className="space-y-6" data-testid="assignments-page">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 no-print">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">المنسبين - {year}</h1>
            <p className="text-slate-600 mt-1">عدد السجلات: {assignments.length}</p>
          </div>
          <Button onClick={handlePrint} variant="outline" className="border-slate-300" data-testid="print-button">
            <Printer className="h-4 w-4 ms-2" />
            طباعة
          </Button>
        </div>

        <Card className="border-slate-200 print-area">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-4 text-start text-xs font-bold text-slate-700 uppercase tracking-wider">ت</th>
                  <th className="px-6 py-4 text-start text-xs font-bold text-slate-700 uppercase tracking-wider">الاسم</th>
                  <th className="px-6 py-4 text-start text-xs font-bold text-slate-700 uppercase tracking-wider">العنوان الوظيفي</th>
                  <th className="px-6 py-4 text-start text-xs font-bold text-slate-700 uppercase tracking-wider">القسم</th>
                  <th className="px-6 py-4 text-start text-xs font-bold text-slate-700 uppercase tracking-wider">الجهة المنسب إليها</th>
                  <th className="px-6 py-4 text-start text-xs font-bold text-slate-700 uppercase tracking-wider">الأمر الإداري</th>
                  <th className="px-6 py-4 text-start text-xs font-bold text-slate-700 uppercase tracking-wider">التاريخ</th>
                  <th className="px-6 py-4 text-start text-xs font-bold text-slate-700 uppercase tracking-wider">الملاحظات</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-200">
                {assignments.map((assignment, index) => (
                  <tr key={assignment.id} className="hover:bg-slate-50" data-testid={`assignment-row-${index}`}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">{index + 1}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">{assignment.name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-700">{assignment.job_title}</td>
                    <td className="px-6 py-4 text-sm text-slate-700">{assignment.department}</td>
                    <td className="px-6 py-4 text-sm text-slate-700">{assignment.assigned_to}</td>
                    <td className="px-6 py-4 text-sm text-slate-700">{assignment.administrative_order || '-'}</td>
                    <td className="px-6 py-4 text-sm text-slate-700">{assignment.assignment_date || '-'}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">{assignment.notes || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {assignments.length === 0 && (
              <div className="text-center py-12 text-slate-500">لا توجد بيانات لهذا العام</div>
            )}
          </div>
        </Card>
      </div>
    </Layout>
  );
};

export default Assignments;