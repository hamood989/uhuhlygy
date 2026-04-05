import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card } from '../components/ui/card';
import { toast } from 'sonner';
import { Search, Printer } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const DivisionStaff = () => {
  const { user } = useAuth();
  const [employees, setEmployees] = useState([]);
  const [filteredEmployees, setFilteredEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchEmployees();
  }, []);

  useEffect(() => {
    if (searchTerm) {
      const filtered = employees.filter((emp) =>
        emp.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredEmployees(filtered);
    } else {
      setFilteredEmployees(employees);
    }
  }, [searchTerm, employees]);

  const fetchEmployees = async () => {
    try {
      const { data } = await axios.get(`${API_URL}/api/employees`, {
        params: { category: 'division' },
        withCredentials: true
      });
      setEmployees(data);
      setFilteredEmployees(data);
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
      <div className="space-y-6" data-testid="division-staff">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 no-print">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">كادر شعبة البيئة</h1>
            <p className="text-slate-600 mt-1">عدد الموظفين: {filteredEmployees.length}</p>
          </div>
          <Button onClick={handlePrint} variant="outline" className="border-slate-300" data-testid="print-button">
            <Printer className="h-4 w-4 ms-2" />
            طباعة
          </Button>
        </div>

        <div className="no-print">
          <div className="relative max-w-md">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
            <Input
              type="text"
              placeholder="ابحث عن موظف..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pe-10"
              data-testid="search-input"
            />
          </div>
        </div>

        <Card className="border-slate-200 print-area">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-4 text-start text-xs font-bold text-slate-700 uppercase tracking-wider">ت</th>
                  <th className="px-6 py-4 text-start text-xs font-bold text-slate-700 uppercase tracking-wider">الاسم الكامل</th>
                  <th className="px-6 py-4 text-start text-xs font-bold text-slate-700 uppercase tracking-wider">العنوان الوظيفي</th>
                  <th className="px-6 py-4 text-start text-xs font-bold text-slate-700 uppercase tracking-wider">العمل الحالي</th>
                  <th className="px-6 py-4 text-start text-xs font-bold text-slate-700 uppercase tracking-wider">الملاحظات</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-200">
                {filteredEmployees.map((employee, index) => (
                  <tr key={employee.id} className="hover:bg-slate-50" data-testid={`employee-row-${index}`}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">{index + 1}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">{employee.name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-700">{employee.job_title}</td>
                    <td className="px-6 py-4 text-sm text-slate-700">{employee.current_work}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">{employee.notes || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredEmployees.length === 0 && (
              <div className="text-center py-12 text-slate-500">لا توجد بيانات</div>
            )}
          </div>
        </Card>
      </div>
    </Layout>
  );
};

export default DivisionStaff;