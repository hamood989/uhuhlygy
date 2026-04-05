import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card } from '../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { toast } from 'sonner';
import { Plus, Search, Edit, Trash2, Printer, ArrowRight } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const DepartmentView = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [employees, setEmployees] = useState([]);
  const [filteredEmployees, setFilteredEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [moveDialogOpen, setMoveDialogOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [newEmployee, setNewEmployee] = useState({
    name: '',
    job_title: '',
    current_work: '',
    notes: ''
  });

  const arabicNames = {
    1: 'القسم الأول', 2: 'القسم الثاني', 3: 'القسم الثالث', 4: 'القسم الرابع',
    5: 'القسم الخامس', 6: 'القسم السادس', 7: 'القسم السابع', 8: 'القسم الثامن',
    9: 'القسم التاسع', 10: 'القسم العاشر', 11: 'القسم الحادي عشر', 12: 'القسم الثاني عشر'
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
  }, [id]);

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
    if (!selectedEmployee.newDepartment) {
      toast.error('يرجى اختيار الجهة المنقول إليها');
      return;
    }

    try {
      let newCategory = 'department';
      let departmentName = selectedEmployee.newDepartment;

      if (selectedEmployee.newDepartment === 'landfill') {
        newCategory = 'landfill';
        departmentName = 'وحدة الطمر الصحي';
      } else if (selectedEmployee.newDepartment === 'division') {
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
      setMoveDialogOpen(false);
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
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 no-print">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">{getDepartmentDisplayName()}</h1>
            <p className="text-slate-600 mt-1">عدد الموظفين: {filteredEmployees.length}</p>
          </div>

          <div className="flex gap-3">
            <Button
              onClick={handlePrint}
              variant="outline"
              className="border-slate-300"
              data-testid="print-button"
            >
              <Printer className="h-4 w-4 ms-2" />
              طباعة
            </Button>

            {user?.role === 'admin' && (
              <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-emerald-700 hover:bg-emerald-800" data-testid="add-employee-button">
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
                      <Label htmlFor="name">الاسم الكامل</Label>
                      <Input
                        id="name"
                        value={newEmployee.name}
                        onChange={(e) => setNewEmployee({ ...newEmployee, name: e.target.value })}
                        data-testid="add-employee-name-input"
                      />
                    </div>
                    <div>
                      <Label htmlFor="job_title">العنوان الوظيفي</Label>
                      <Input
                        id="job_title"
                        value={newEmployee.job_title}
                        onChange={(e) => setNewEmployee({ ...newEmployee, job_title: e.target.value })}
                        data-testid="add-employee-jobtitle-input"
                      />
                    </div>
                    <div>
                      <Label htmlFor="current_work">العمل الحالي</Label>
                      <Input
                        id="current_work"
                        value={newEmployee.current_work}
                        onChange={(e) => setNewEmployee({ ...newEmployee, current_work: e.target.value })}
                        data-testid="add-employee-currentwork-input"
                      />
                    </div>
                    <div>
                      <Label htmlFor="notes">الملاحظات</Label>
                      <Textarea
                        id="notes"
                        value={newEmployee.notes}
                        onChange={(e) => setNewEmployee({ ...newEmployee, notes: e.target.value })}
                        rows={4}
                        data-testid="add-employee-notes-input"
                      />
                    </div>
                    <Button
                      onClick={handleAddEmployee}
                      className="w-full bg-emerald-700 hover:bg-emerald-800"
                      data-testid="add-employee-submit-button"
                    >
                      إضافة
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </div>

        {/* Search */}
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

        {/* Table */}
        <Card className="border-slate-200 print-area">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-4 text-start text-xs font-bold text-slate-700 uppercase tracking-wider">
                    ت
                  </th>
                  <th className="px-6 py-4 text-start text-xs font-bold text-slate-700 uppercase tracking-wider">
                    الاسم الكامل
                  </th>
                  <th className="px-6 py-4 text-start text-xs font-bold text-slate-700 uppercase tracking-wider">
                    العنوان الوظيفي
                  </th>
                  <th className="px-6 py-4 text-start text-xs font-bold text-slate-700 uppercase tracking-wider">
                    العمل الحالي
                  </th>
                  <th className="px-6 py-4 text-start text-xs font-bold text-slate-700 uppercase tracking-wider">
                    الملاحظات
                  </th>
                  {user?.role === 'admin' && (
                    <th className="px-6 py-4 text-start text-xs font-bold text-slate-700 uppercase tracking-wider no-print">
                      العمليات
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-200">
                {filteredEmployees.map((employee, index) => (
                  <tr key={employee.id} className="hover:bg-slate-50" data-testid={`employee-row-${index}`}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">{index + 1}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">
                      {employee.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-700">{employee.job_title}</td>
                    <td className="px-6 py-4 text-sm text-slate-700">{employee.current_work}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">{employee.notes || '-'}</td>
                    {user?.role === 'admin' && (
                      <td className="px-6 py-4 whitespace-nowrap text-sm no-print">
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedEmployee(employee);
                              setEditDialogOpen(true);
                            }}
                            data-testid={`edit-employee-${index}-button`}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedEmployee(employee);
                              setMoveDialogOpen(true);
                            }}
                            data-testid={`move-employee-${index}-button`}
                          >
                            <ArrowRight className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-red-600 hover:text-red-700"
                            onClick={() => handleDeleteEmployee(employee.id)}
                            data-testid={`delete-employee-${index}-button`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredEmployees.length === 0 && (
              <div className="text-center py-12 text-slate-500">
                لا توجد بيانات
              </div>
            )}
          </div>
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
                  <Label>العمل الحالي</Label>
                  <Input
                    value={selectedEmployee.current_work}
                    onChange={(e) =>
                      setSelectedEmployee({ ...selectedEmployee, current_work: e.target.value })
                    }
                    data-testid="edit-employee-currentwork-input"
                  />
                </div>
                <div>
                  <Label>الملاحظات</Label>
                  <Textarea
                    value={selectedEmployee.notes}
                    onChange={(e) => setSelectedEmployee({ ...selectedEmployee, notes: e.target.value })}
                    rows={4}
                    data-testid="edit-employee-notes-input"
                  />
                </div>
                <Button
                  onClick={handleEditEmployee}
                  className="w-full bg-emerald-700 hover:bg-emerald-800"
                  data-testid="edit-employee-submit-button"
                >
                  حفظ التغييرات
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Move Dialog */}
        <Dialog open={moveDialogOpen} onOpenChange={setMoveDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>نقل الموظف</DialogTitle>
            </DialogHeader>
            {selectedEmployee && (
              <div className="space-y-4">
                <div>
                  <Label>الجهة المنقول إليها</Label>
                  <Select
                    value={selectedEmployee.newDepartment}
                    onValueChange={(value) => setSelectedEmployee({ ...selectedEmployee, newDepartment: value })}
                  >
                    <SelectTrigger data-testid="move-employee-department-select">
                      <SelectValue placeholder="اختر القسم" />
                    </SelectTrigger>
                    <SelectContent>
                      {[...Array(12)].map((_, i) => (
                        <SelectItem key={i + 1} value={`القسم ${i + 1}`}>
                          القسم {i + 1}
                        </SelectItem>
                      ))}
                      <SelectItem value="landfill">وحدة الطمر الصحي</SelectItem>
                      <SelectItem value="division">كادر شعبة البيئة</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  onClick={handleMoveEmployee}
                  className="w-full bg-emerald-700 hover:bg-emerald-800"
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