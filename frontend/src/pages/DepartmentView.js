import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import PageHeader, { getDepartmentTheme } from '../components/PageHeader';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card } from '../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { toast } from 'sonner';
import { Plus, Search, Edit, Trash2, Printer, ArrowRight, ChevronLeft, ChevronRight, Building2 } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';

const API_URL = process.env.REACT_APP_BACKEND_URL;
const PAGE_SIZE = 30;

const DepartmentView = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [employees, setEmployees] = useState([]);
  const [filteredEmployees, setFilteredEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [moveDialogOpen, setMoveDialogOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [moveTarget, setMoveTarget] = useState('');
  const [moveYear, setMoveYear] = useState('2026');
  const [moveTransferTo, setMoveTransferTo] = useState('');
  const [newEmployee, setNewEmployee] = useState({
    name: '',
    job_title: '',
    current_work: '',
    notes: ''
  });

  const arabicNames = {
    1: 'القسم الأول', 2: 'القسم الثاني', 3: 'القسم الثالث', 4: 'القسم الرابع',
    5: 'القسم الخامس', 6: 'القسم السادس', 7: 'القسم السابع', 8: 'القسم الثامن',
    9: 'القسم التاسع', 10: 'القسم العاشر', 11: 'القسم الشرقي', 12: 'القسم البلدي الثاني عشر'
  };

  const getDepartmentQuery = () => {
    if (id === 'landfill') return 'وحدة الطمر الصحي';
    return `القسم ${id}`;
  };

  const getDepartmentDisplayName = () => {
    if (id === 'landfill') return 'وحدة الطمر الصحي';
    return arabicNames[parseInt(id)] || `القسم ${id}`;
  };

  useEffect(() => {
    fetchEmployees();
    setCurrentPage(1);
  }, [id]);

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
    setLoading(true);
    try {
      const departmentName = getDepartmentQuery();
      const category = id === 'landfill' ? 'landfill' : 'department';
      const { data } = await axios.get(`${API_URL}/api/employees`, {
        params: { department: departmentName, category },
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

  const handleAddEmployee = async () => {
    try {
      await axios.post(
        `${API_URL}/api/employees`,
        {
          ...newEmployee,
          department: getDepartmentQuery(),
          category: id === 'landfill' ? 'landfill' : 'department'
        },
        { withCredentials: true }
      );
      toast.success('تم إضافة الموظف بنجاح');
      setAddDialogOpen(false);
      setNewEmployee({ name: '', job_title: '', current_work: '', notes: '' });
      fetchEmployees();
    } catch (error) {
      toast.error('حدث خطأ في إضافة الموظف');
    }
  };

  const handleEditEmployee = async () => {
    try {
      await axios.put(
        `${API_URL}/api/employees/${selectedEmployee.id}`,
        {
          name: selectedEmployee.name,
          job_title: selectedEmployee.job_title,
          current_work: selectedEmployee.current_work,
          notes: selectedEmployee.notes
        },
        { withCredentials: true }
      );
      toast.success('تم تحديث بيانات الموظف بنجاح');
      setEditDialogOpen(false);
      fetchEmployees();
    } catch (error) {
      toast.error('حدث خطأ في تحديث البيانات');
    }
  };

  const handleDeleteEmployee = async (employeeId) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا الموظف؟')) return;
    try {
      await axios.delete(`${API_URL}/api/employees/${employeeId}`, {
        withCredentials: true
      });
      toast.success('تم حذف الموظف بنجاح');
      fetchEmployees();
    } catch (error) {
      toast.error('حدث خطأ في حذف الموظف');
    }
  };

  const handleMoveEmployee = async () => {
    if (!moveTarget) {
      toast.error('يرجى اختيار الجهة المنقول إليها');
      return;
    }

    try {
      if (moveTarget === 'transfers') {
        // نقل إلى المنقولين
        await axios.post(
          `${API_URL}/api/transfers`,
          {
            name: selectedEmployee.name,
            job_title: selectedEmployee.job_title,
            current_work: selectedEmployee.current_work,
            department: selectedEmployee.department,
            transferred_to: moveTransferTo,
            administrative_order: '',
            transfer_date: new Date().toISOString().split('T')[0],
            notes: '',
            year: parseInt(moveYear)
          },
          { withCredentials: true }
        );
        // حذف من القسم الحالي
        await axios.delete(`${API_URL}/api/employees/${selectedEmployee.id}`, {
          withCredentials: true
        });
        toast.success('تم نقل الموظف إلى المنقولين بنجاح');
      } else if (moveTarget === 'assignments') {
        // نقل إلى المنسبين
        await axios.post(
          `${API_URL}/api/assignments`,
          {
            name: selectedEmployee.name,
            job_title: selectedEmployee.job_title,
            department: selectedEmployee.department,
            assigned_to: moveTransferTo,
            administrative_order: '',
            assignment_date: new Date().toISOString().split('T')[0],
            notes: '',
            year: parseInt(moveYear)
          },
          { withCredentials: true }
        );
        // حذف من القسم الحالي
        await axios.delete(`${API_URL}/api/employees/${selectedEmployee.id}`, {
          withCredentials: true
        });
        toast.success('تم نقل الموظف إلى المنسبين بنجاح');
      } else {
        // نقل إلى قسم آخر
        let newCategory = 'department';
        let departmentName = moveTarget;
        if (moveTarget === 'landfill') {
          newCategory = 'landfill';
          departmentName = 'وحدة الطمر الصحي';
        } else if (moveTarget === 'division') {
          newCategory = 'division';
          departmentName = 'كادر شعبة البيئة';
        }

        await axios.post(
          `${API_URL}/api/employees/move`,
          {
            employee_id: selectedEmployee.id,
            new_department: departmentName,
            new_category: newCategory
          },
          { withCredentials: true }
        );
        toast.success('تم نقل الموظف بنجاح');
      }

      setMoveDialogOpen(false);
      setMoveTarget('');
      setMoveTransferTo('');
      setMoveYear('2026');
      fetchEmployees();
    } catch (error) {
      toast.error('حدث خطأ في نقل الموظف');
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
      <div className="space-y-6" data-testid="department-view">
        <PageHeader
          title={getDepartmentDisplayName()}
          subtitle={`عدد الموظفين: ${filteredEmployees.length}`}
          icon={Building2}
          gradient={getDepartmentTheme(id)}
          actions={
            <>
              <Button onClick={handlePrint} className="bg-white/15 hover:bg-white/25 text-white border border-white/20 backdrop-blur-sm shadow-sm" data-testid="print-button">
                <Printer className="h-4 w-4 ms-2" />
                طباعة
              </Button>
              {user?.role === 'admin' && (
                <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
                  <DialogTrigger asChild>
                    <Button className="bg-white text-emerald-800 hover:bg-emerald-50 shadow-sm" data-testid="add-employee-button">
                      <Plus className="h-4 w-4 ms-2" />
                      إضافة موظف
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>إضافة موظف جديد</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label>الاسم الكامل</Label>
                        <Input value={newEmployee.name} onChange={(e) => setNewEmployee({ ...newEmployee, name: e.target.value })} data-testid="add-employee-name-input" />
                      </div>
                      <div>
                        <Label>العنوان الوظيفي</Label>
                        <Input value={newEmployee.job_title} onChange={(e) => setNewEmployee({ ...newEmployee, job_title: e.target.value })} data-testid="add-employee-jobtitle-input" />
                      </div>
                      <div>
                        <Label>العمل الحالي</Label>
                        <Input value={newEmployee.current_work} onChange={(e) => setNewEmployee({ ...newEmployee, current_work: e.target.value })} data-testid="add-employee-currentwork-input" />
                      </div>
                      <div>
                        <Label>الملاحظات</Label>
                        <Textarea value={newEmployee.notes} onChange={(e) => setNewEmployee({ ...newEmployee, notes: e.target.value })} rows={4} data-testid="add-employee-notes-input" />
                      </div>
                      <Button onClick={handleAddEmployee} className="w-full bg-emerald-700 hover:bg-emerald-800" data-testid="add-employee-submit-button">
                        إضافة
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              )}
            </>
          }
        />

        {/* Search */}
        <div className="no-print">
          <div className="relative max-w-md">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
            <Input
              type="text"
              placeholder="ابحث عن موظف بالاسم أو العنوان..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pe-10"
              data-testid="search-input"
            />
          </div>
        </div>

        {/* Table */}
        <Card className="border-slate-200 print-area overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-l from-slate-100 to-slate-50 border-b-2 border-slate-200">
                <tr>
                  <th className="px-4 py-3.5 text-start text-xs font-bold text-slate-700 uppercase w-12">ت</th>
                  <th className="px-4 py-3.5 text-start text-xs font-bold text-slate-700 uppercase">الاسم الكامل</th>
                  <th className="px-4 py-3.5 text-start text-xs font-bold text-slate-700 uppercase">العنوان الوظيفي</th>
                  <th className="px-4 py-3.5 text-start text-xs font-bold text-slate-700 uppercase">العمل الحالي</th>
                  <th className="px-4 py-3.5 text-start text-xs font-bold text-slate-700 uppercase min-w-[200px]">الملاحظات</th>
                  {user?.role === 'admin' && (
                    <th className="px-4 py-3.5 text-start text-xs font-bold text-slate-700 uppercase no-print w-36">العمليات</th>
                  )}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-100">
                {paginatedEmployees.map((employee, index) => (
                  <tr key={employee.id} className={`hover:bg-emerald-50/40 transition-colors ${index % 2 === 1 ? 'bg-slate-50/50' : ''}`} data-testid={`employee-row-${index}`}>
                    <td className="px-4 py-3 text-sm text-slate-900">{(currentPage - 1) * PAGE_SIZE + index + 1}</td>
                    <td className="px-4 py-3 text-sm font-medium text-slate-900">{employee.name}</td>
                    <td className="px-4 py-3 text-sm text-slate-700">{employee.job_title}</td>
                    <td className="px-4 py-3 text-sm text-slate-700">{employee.current_work}</td>
                    <td className="px-4 py-3 text-sm text-slate-600 min-w-[200px]">{employee.notes || '-'}</td>
                    {user?.role === 'admin' && (
                      <td className="px-4 py-3 no-print">
                        <div className="flex gap-1.5">
                          <Button size="sm" className="h-8 w-8 p-0 bg-sky-600 hover:bg-sky-700 text-white shadow-sm" onClick={() => { setSelectedEmployee({...employee}); setEditDialogOpen(true); }} data-testid={`edit-employee-${index}-button`} title="تعديل">
                            <Edit className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="sm" className="h-8 w-8 p-0 bg-amber-500 hover:bg-amber-600 text-white shadow-sm" onClick={() => { setSelectedEmployee({...employee}); setMoveTarget(''); setMoveTransferTo(''); setMoveYear('2026'); setMoveDialogOpen(true); }} data-testid={`move-employee-${index}-button`} title="نقل">
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="sm" className="h-8 w-8 p-0 bg-red-600 hover:bg-red-700 text-white shadow-sm" onClick={() => handleDeleteEmployee(employee.id)} data-testid={`delete-employee-${index}-button`} title="حذف">
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredEmployees.length === 0 && (
              <div className="text-center py-12 text-slate-500">لا توجد بيانات</div>
            )}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 no-print">
              <p className="text-sm text-slate-600">
                صفحة {currentPage} من {totalPages} ({filteredEmployees.length} سجل)
              </p>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(currentPage - 1)}
                  data-testid="prev-page-button"
                >
                  <ChevronRight className="h-4 w-4" />
                  السابق
                </Button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                  let page;
                  if (totalPages <= 5) {
                    page = i + 1;
                  } else if (currentPage <= 3) {
                    page = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    page = totalPages - 4 + i;
                  } else {
                    page = currentPage - 2 + i;
                  }
                  return (
                    <Button
                      key={page}
                      size="sm"
                      variant={currentPage === page ? 'default' : 'outline'}
                      className={currentPage === page ? 'bg-emerald-700' : ''}
                      onClick={() => setCurrentPage(page)}
                    >
                      {page}
                    </Button>
                  );
                })}
                <Button
                  size="sm"
                  variant="outline"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(currentPage + 1)}
                  data-testid="next-page-button"
                >
                  التالي
                  <ChevronLeft className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </Card>

        {/* Edit Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>تعديل بيانات الموظف</DialogTitle>
            </DialogHeader>
            {selectedEmployee && (
              <div className="space-y-4">
                <div>
                  <Label>الاسم الكامل</Label>
                  <Input value={selectedEmployee.name} onChange={(e) => setSelectedEmployee({ ...selectedEmployee, name: e.target.value })} />
                </div>
                <div>
                  <Label>العنوان الوظيفي</Label>
                  <Input value={selectedEmployee.job_title} onChange={(e) => setSelectedEmployee({ ...selectedEmployee, job_title: e.target.value })} />
                </div>
                <div>
                  <Label>العمل الحالي</Label>
                  <Input value={selectedEmployee.current_work} onChange={(e) => setSelectedEmployee({ ...selectedEmployee, current_work: e.target.value })} data-testid="edit-employee-currentwork-input" />
                </div>
                <div>
                  <Label>الملاحظات</Label>
                  <Textarea value={selectedEmployee.notes || ''} onChange={(e) => setSelectedEmployee({ ...selectedEmployee, notes: e.target.value })} rows={4} data-testid="edit-employee-notes-input" />
                </div>
                <Button onClick={handleEditEmployee} className="w-full bg-emerald-700 hover:bg-emerald-800" data-testid="edit-employee-submit-button">
                  حفظ التغييرات
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Move Dialog */}
        <Dialog open={moveDialogOpen} onOpenChange={setMoveDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>نقل الموظف: {selectedEmployee?.name}</DialogTitle>
            </DialogHeader>
            {selectedEmployee && (
              <div className="space-y-4">
                <div>
                  <Label>نوع النقل</Label>
                  <Select value={moveTarget} onValueChange={(val) => { setMoveTarget(val); setMoveTransferTo(''); }}>
                    <SelectTrigger data-testid="move-type-select">
                      <SelectValue placeholder="اختر نوع النقل" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="dept_header" disabled className="font-bold text-slate-900">نقل إلى قسم</SelectItem>
                      {[...Array(12)].map((_, i) => (
                        <SelectItem key={i + 1} value={`القسم ${i + 1}`}>
                          {arabicNames[i + 1]}
                        </SelectItem>
                      ))}
                      <SelectItem value="landfill">وحدة الطمر الصحي</SelectItem>
                      <SelectItem value="division">كادر شعبة البيئة</SelectItem>
                      <SelectItem value="move_header" disabled className="font-bold text-slate-900 border-t mt-2 pt-2">نقل خارج</SelectItem>
                      <SelectItem value="transfers">المنقولين (خارج/داخل البلدية)</SelectItem>
                      <SelectItem value="assignments">المنسبين (خارج/داخل البلدية)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {(moveTarget === 'transfers' || moveTarget === 'assignments') && (
                  <>
                    <div>
                      <Label>الجهة {moveTarget === 'transfers' ? 'المنقول' : 'المنسب'} إليها</Label>
                      <Input
                        value={moveTransferTo}
                        onChange={(e) => setMoveTransferTo(e.target.value)}
                        placeholder={`أدخل اسم الجهة ${moveTarget === 'transfers' ? 'المنقول' : 'المنسب'} إليها`}
                        data-testid="move-destination-input"
                      />
                    </div>
                    <div>
                      <Label>السنة</Label>
                      <Select value={moveYear} onValueChange={setMoveYear}>
                        <SelectTrigger data-testid="move-year-select">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="2030">2030</SelectItem>
                          <SelectItem value="2029">2029</SelectItem>
                          <SelectItem value="2028">2028</SelectItem>
                          <SelectItem value="2027">2027</SelectItem>
                          <SelectItem value="2026">2026</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </>
                )}

                <Button
                  onClick={handleMoveEmployee}
                  className="w-full bg-emerald-700 hover:bg-emerald-800"
                  disabled={!moveTarget || ((moveTarget === 'transfers' || moveTarget === 'assignments') && !moveTransferTo)}
                  data-testid="move-employee-submit-button"
                >
                  نقل
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
};

export default DepartmentView;
