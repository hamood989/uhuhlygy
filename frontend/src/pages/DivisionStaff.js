import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import PageHeader, { THEMES } from '../components/PageHeader';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card } from '../components/ui/card';
import { toast } from 'sonner';
import { Search, Printer, ChevronLeft, ChevronRight, Briefcase } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;
const PAGE_SIZE = 30;

const DivisionStaff = () => {
  const { user } = useAuth();
  const [employees, setEmployees] = useState([]);
  const [filteredEmployees, setFilteredEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => { fetchEmployees(); }, []);

  useEffect(() => {
    if (searchTerm) {
      const filtered = employees.filter((emp) =>
        emp.name.includes(searchTerm) || emp.job_title.includes(searchTerm)
      );
      setFilteredEmployees(filtered);
      setCurrentPage(1);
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

  const totalPages = Math.ceil(filteredEmployees.length / PAGE_SIZE);
  const paginatedEmployees = filteredEmployees.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const handlePrint = () => { window.print(); };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-96">
          <div className="inline-block h-12 w-12 animate-spin rounded-full border-4 border-solid border-emerald-600 border-e-transparent"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6" data-testid="division-staff">
        <PageHeader
          title="كادر شعبة البيئة"
          subtitle={`عدد الموظفين: ${filteredEmployees.length}`}
          icon={Briefcase}
          gradient={THEMES.blue}
          actions={
            <Button onClick={handlePrint} className="bg-white/15 hover:bg-white/25 text-white border border-white/20 backdrop-blur-sm shadow-sm" data-testid="print-button">
              <Printer className="h-4 w-4 ms-2" />طباعة
            </Button>
          }
        />

        <div className="no-print">
          <div className="relative max-w-md">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
            <Input type="text" placeholder="ابحث عن موظف..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pe-10" data-testid="search-input" />
          </div>
        </div>

        <Card className="border-slate-200 print-area overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-l from-slate-100 to-slate-50 border-b-2 border-slate-200">
                <tr>
                  <th className="px-4 py-3.5 text-start text-xs font-bold text-slate-700 w-12">ت</th>
                  <th className="px-4 py-3.5 text-start text-xs font-bold text-slate-700">الاسم الكامل</th>
                  <th className="px-4 py-3.5 text-start text-xs font-bold text-slate-700">العنوان الوظيفي</th>
                  <th className="px-4 py-3.5 text-start text-xs font-bold text-slate-700">العمل الحالي</th>
                  <th className="px-4 py-3.5 text-start text-xs font-bold text-slate-700 min-w-[200px]">الملاحظات</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-100">
                {paginatedEmployees.map((employee, index) => (
                  <tr key={employee.id} className={`hover:bg-blue-50/40 transition-colors ${index % 2 === 1 ? 'bg-slate-50/50' : ''}`} data-testid={`employee-row-${index}`}>
                    <td className="px-4 py-3 text-sm text-slate-900">{(currentPage - 1) * PAGE_SIZE + index + 1}</td>
                    <td className="px-4 py-3 text-sm font-medium text-slate-900">{employee.name}</td>
                    <td className="px-4 py-3 text-sm text-slate-700">{employee.job_title}</td>
                    <td className="px-4 py-3 text-sm text-slate-700">{employee.current_work}</td>
                    <td className="px-4 py-3 text-sm text-slate-600 min-w-[200px]">{employee.notes || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredEmployees.length === 0 && (
              <div className="text-center py-12 text-slate-500">لا توجد بيانات</div>
            )}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 no-print">
              <p className="text-sm text-slate-600">صفحة {currentPage} من {totalPages} ({filteredEmployees.length} سجل)</p>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" disabled={currentPage === 1} onClick={() => setCurrentPage(currentPage - 1)}>
                  <ChevronRight className="h-4 w-4" />السابق
                </Button>
                <Button size="sm" variant="outline" disabled={currentPage === totalPages} onClick={() => setCurrentPage(currentPage + 1)}>
                  التالي<ChevronLeft className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>
    </Layout>
  );
};

export default DivisionStaff;
