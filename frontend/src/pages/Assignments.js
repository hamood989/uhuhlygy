import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import PageHeader, { THEMES } from '../components/PageHeader';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card } from '../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { toast } from 'sonner';
import { Plus, Search, Edit, Trash2, Printer, ChevronLeft, ChevronRight, UserPlus } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;
const PAGE_SIZE = 30;

const Assignments = () => {
  const { year } = useParams();
  const { user } = useAuth();
  const [assignments, setAssignments] = useState([]);
  const [filteredAssignments, setFilteredAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [newRecord, setNewRecord] = useState({
    name: '', job_title: '', department: '',
    assigned_to: '', administrative_order: '', assignment_date: '', notes: ''
  });

  useEffect(() => {
    fetchAssignments();
    setCurrentPage(1);
  }, [year]);

  useEffect(() => {
    if (searchTerm) {
      const filtered = assignments.filter((a) =>
        a.name.includes(searchTerm) || a.assigned_to.includes(searchTerm)
      );
      setFilteredAssignments(filtered);
      setCurrentPage(1);
    } else {
      setFilteredAssignments(assignments);
    }
  }, [searchTerm, assignments]);

  const fetchAssignments = async () => {
    setLoading(true);
    try {
      const { data } = await axios.get(`${API_URL}/api/assignments`, {
        params: { year: parseInt(year) },
        withCredentials: true
      });
      setAssignments(data);
      setFilteredAssignments(data);
    } catch (error) {
      toast.error('حدث خطأ في جلب البيانات');
    } finally {
      setLoading(false);
    }
  };

  const totalPages = Math.ceil(filteredAssignments.length / PAGE_SIZE);
  const paginatedAssignments = filteredAssignments.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const handleAdd = async () => {
    try {
      await axios.post(
        `${API_URL}/api/assignments`,
        { ...newRecord, year: parseInt(year) },
        { withCredentials: true }
      );
      toast.success('تم إضافة السجل بنجاح');
      setAddDialogOpen(false);
      setNewRecord({ name: '', job_title: '', department: '', assigned_to: '', administrative_order: '', assignment_date: '', notes: '' });
      fetchAssignments();
    } catch (error) {
      toast.error('حدث خطأ في الإضافة');
    }
  };

  const handleEdit = async () => {
    try {
      await axios.put(
        `${API_URL}/api/assignments/${selectedRecord.id}`,
        {
          name: selectedRecord.name,
          job_title: selectedRecord.job_title,
          department: selectedRecord.department,
          assigned_to: selectedRecord.assigned_to,
          administrative_order: selectedRecord.administrative_order,
          assignment_date: selectedRecord.assignment_date,
          notes: selectedRecord.notes
        },
        { withCredentials: true }
      );
      toast.success('تم تحديث البيانات بنجاح');
      setEditDialogOpen(false);
      fetchAssignments();
    } catch (error) {
      toast.error('حدث خطأ في التحديث');
    }
  };

  const handleDelete = async (recordId) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا السجل؟')) return;
    try {
      await axios.delete(`${API_URL}/api/assignments/${recordId}`, { withCredentials: true });
      toast.success('تم حذف السجل بنجاح');
      fetchAssignments();
    } catch (error) {
      toast.error('حدث خطأ في الحذف');
    }
  };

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
      <div className="space-y-6" data-testid="assignments-page">
        <PageHeader
          title={`المنسبين - ${year}`}
          subtitle={`عدد السجلات: ${filteredAssignments.length}`}
          icon={UserPlus}
          gradient={THEMES.rose}
          actions={
            <>
              <Button onClick={handlePrint} className="bg-white/15 hover:bg-white/25 text-white border border-white/20 backdrop-blur-sm shadow-sm" data-testid="print-button">
                <Printer className="h-4 w-4 ms-2" />طباعة
              </Button>
              {user?.role === 'admin' && (
                <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
                  <DialogTrigger asChild>
                    <Button className="bg-white text-rose-800 hover:bg-rose-50 shadow-sm" data-testid="add-assignment-button">
                      <Plus className="h-4 w-4 ms-2" />إضافة سجل
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-lg">
                    <DialogHeader><DialogTitle>إضافة منسب جديد</DialogTitle></DialogHeader>
                    <div className="space-y-3 max-h-[60vh] overflow-y-auto pe-2">
                      <div><Label>الاسم</Label><Input value={newRecord.name} onChange={(e) => setNewRecord({ ...newRecord, name: e.target.value })} data-testid="add-name-input" /></div>
                      <div><Label>العنوان الوظيفي</Label><Input value={newRecord.job_title} onChange={(e) => setNewRecord({ ...newRecord, job_title: e.target.value })} /></div>
                      <div><Label>القسم</Label><Input value={newRecord.department} onChange={(e) => setNewRecord({ ...newRecord, department: e.target.value })} /></div>
                      <div><Label>الجهة المنسب إليها</Label><Input value={newRecord.assigned_to} onChange={(e) => setNewRecord({ ...newRecord, assigned_to: e.target.value })} /></div>
                      <div><Label>الأمر الإداري</Label><Input value={newRecord.administrative_order} onChange={(e) => setNewRecord({ ...newRecord, administrative_order: e.target.value })} /></div>
                      <div><Label>التاريخ</Label><Input type="date" value={newRecord.assignment_date} onChange={(e) => setNewRecord({ ...newRecord, assignment_date: e.target.value })} /></div>
                      <div><Label>الملاحظات</Label><Textarea value={newRecord.notes} onChange={(e) => setNewRecord({ ...newRecord, notes: e.target.value })} rows={3} /></div>
                      <Button onClick={handleAdd} className="w-full bg-rose-700 hover:bg-rose-800">إضافة</Button>
                    </div>
                  </DialogContent>
                </Dialog>
              )}
            </>
          }
        />

        <div className="no-print">
          <div className="relative max-w-md">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
            <Input type="text" placeholder="ابحث بالاسم أو الجهة المنسب إليها..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pe-10" data-testid="search-input" />
          </div>
        </div>

        <Card className="border-slate-200 print-area overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-l from-rose-100/70 to-slate-50 border-b-2 border-rose-200">
                <tr>
                  <th className="px-3 py-3.5 text-start text-xs font-bold text-slate-700 w-10">ت</th>
                  <th className="px-3 py-3.5 text-start text-xs font-bold text-slate-700">الاسم</th>
                  <th className="px-3 py-3.5 text-start text-xs font-bold text-slate-700">العنوان الوظيفي</th>
                  <th className="px-3 py-3.5 text-start text-xs font-bold text-slate-700">القسم</th>
                  <th className="px-3 py-3.5 text-start text-xs font-bold text-slate-700">الجهة المنسب إليها</th>
                  <th className="px-3 py-3.5 text-start text-xs font-bold text-slate-700">الأمر الإداري</th>
                  <th className="px-3 py-3.5 text-start text-xs font-bold text-slate-700 min-w-[120px]">التاريخ</th>
                  <th className="px-3 py-3.5 text-start text-xs font-bold text-slate-700 min-w-[150px]">الملاحظات</th>
                  {user?.role === 'admin' && (
                    <th className="px-3 py-3.5 text-start text-xs font-bold text-slate-700 no-print w-24">العمليات</th>
                  )}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-100">
                {paginatedAssignments.map((assignment, index) => (
                  <tr key={assignment.id} className={`hover:bg-rose-50/40 transition-colors ${index % 2 === 1 ? 'bg-slate-50/50' : ''}`} data-testid={`assignment-row-${index}`}>
                    <td className="px-3 py-3 text-sm text-slate-900">{(currentPage - 1) * PAGE_SIZE + index + 1}</td>
                    <td className="px-3 py-3 text-sm font-medium text-slate-900 whitespace-nowrap">{assignment.name}</td>
                    <td className="px-3 py-3 text-sm text-slate-700">{assignment.job_title}</td>
                    <td className="px-3 py-3 text-sm text-slate-700">{assignment.department}</td>
                    <td className="px-3 py-3 text-sm text-slate-700">{assignment.assigned_to}</td>
                    <td className="px-3 py-3 text-sm text-slate-700">{assignment.administrative_order || '-'}</td>
                    <td className="px-3 py-3 text-sm text-slate-700 whitespace-nowrap min-w-[120px]">{assignment.assignment_date || '-'}</td>
                    <td className="px-3 py-3 text-sm text-slate-600 min-w-[150px]">{assignment.notes || '-'}</td>
                    {user?.role === 'admin' && (
                      <td className="px-3 py-3 no-print">
                        <div className="flex gap-1.5">
                          <Button size="sm" className="h-8 w-8 p-0 bg-sky-600 hover:bg-sky-700 text-white shadow-sm" onClick={() => { setSelectedRecord({...assignment}); setEditDialogOpen(true); }} title="تعديل" data-testid={`edit-assignment-${index}-button`}>
                            <Edit className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="sm" className="h-8 w-8 p-0 bg-red-600 hover:bg-red-700 text-white shadow-sm" onClick={() => handleDelete(assignment.id)} title="حذف" data-testid={`delete-assignment-${index}-button`}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredAssignments.length === 0 && (
              <div className="text-center py-12 text-slate-500">لا توجد بيانات لهذا العام</div>
            )}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 no-print">
              <p className="text-sm text-slate-600">صفحة {currentPage} من {totalPages} ({filteredAssignments.length} سجل)</p>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" disabled={currentPage === 1} onClick={() => setCurrentPage(currentPage - 1)}>
                  <ChevronRight className="h-4 w-4" />السابق
                </Button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                  let page = totalPages <= 5 ? i + 1 : currentPage <= 3 ? i + 1 : currentPage >= totalPages - 2 ? totalPages - 4 + i : currentPage - 2 + i;
                  return (
                    <Button key={page} size="sm" variant={currentPage === page ? 'default' : 'outline'} className={currentPage === page ? 'bg-emerald-700' : ''} onClick={() => setCurrentPage(page)}>
                      {page}
                    </Button>
                  );
                })}
                <Button size="sm" variant="outline" disabled={currentPage === totalPages} onClick={() => setCurrentPage(currentPage + 1)}>
                  التالي<ChevronLeft className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </Card>

        {/* Edit Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>تعديل بيانات المنسب</DialogTitle></DialogHeader>
            {selectedRecord && (
              <div className="space-y-3 max-h-[60vh] overflow-y-auto pe-2">
                <div><Label>الاسم</Label><Input value={selectedRecord.name} onChange={(e) => setSelectedRecord({ ...selectedRecord, name: e.target.value })} /></div>
                <div><Label>العنوان الوظيفي</Label><Input value={selectedRecord.job_title} onChange={(e) => setSelectedRecord({ ...selectedRecord, job_title: e.target.value })} /></div>
                <div><Label>القسم</Label><Input value={selectedRecord.department} onChange={(e) => setSelectedRecord({ ...selectedRecord, department: e.target.value })} /></div>
                <div><Label>الجهة المنسب إليها</Label><Input value={selectedRecord.assigned_to} onChange={(e) => setSelectedRecord({ ...selectedRecord, assigned_to: e.target.value })} /></div>
                <div><Label>الأمر الإداري</Label><Input value={selectedRecord.administrative_order || ''} onChange={(e) => setSelectedRecord({ ...selectedRecord, administrative_order: e.target.value })} /></div>
                <div><Label>التاريخ</Label><Input type="date" value={selectedRecord.assignment_date || ''} onChange={(e) => setSelectedRecord({ ...selectedRecord, assignment_date: e.target.value })} /></div>
                <div><Label>الملاحظات</Label><Textarea value={selectedRecord.notes || ''} onChange={(e) => setSelectedRecord({ ...selectedRecord, notes: e.target.value })} rows={3} /></div>
                <Button onClick={handleEdit} className="w-full bg-emerald-700 hover:bg-emerald-800">حفظ التغييرات</Button>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
};

export default Assignments;
