import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card } from '../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Label } from '../components/ui/label';
import { toast } from 'sonner';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { Plus, Edit, Trash2, Printer, Search } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const DAYS = [
  { key: 'saturday', label: 'السبت' },
  { key: 'sunday', label: 'الأحد' },
  { key: 'monday', label: 'الاثنين' },
  { key: 'tuesday', label: 'الثلاثاء' },
  { key: 'wednesday', label: 'الأربعاء' },
  { key: 'thursday', label: 'الخميس' },
  { key: 'friday', label: 'الجمعة' },
];

const SHIFT_OPTIONS = [
  { value: '', label: 'عطلة' },
  { value: 'نهاري', label: 'نهاري' },
  { value: 'مسائي', label: 'مسائي' },
  { value: 'شفت كامل', label: 'شفت كامل' },
  { value: 'شفت كامل+استعلامات', label: 'شفت كامل+استعلامات' },
];

const getShiftStyle = (shift) => {
  if (!shift) return 'bg-slate-50 text-slate-400';
  if (shift === 'نهاري') return 'bg-emerald-100 text-emerald-800 font-medium';
  if (shift === 'مسائي') return 'bg-indigo-100 text-indigo-800 font-medium';
  if (shift.includes('شفت كامل')) return 'bg-amber-100 text-amber-800 font-medium';
  return 'bg-slate-100 text-slate-700';
};

const getShiftDot = (shift) => {
  if (!shift) return '';
  if (shift === 'نهاري') return 'bg-emerald-500';
  if (shift === 'مسائي') return 'bg-indigo-500';
  if (shift.includes('شفت كامل')) return 'bg-amber-500';
  return 'bg-slate-400';
};

const GuardsSchedule = () => {
  const { user } = useAuth();
  const [guards, setGuards] = useState([]);
  const [filteredGuards, setFilteredGuards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedGuard, setSelectedGuard] = useState(null);
  const [newGuard, setNewGuard] = useState({
    name: '', department: '',
    schedule: { saturday: '', sunday: '', monday: '', tuesday: '', wednesday: '', thursday: '', friday: '' }
  });

  useEffect(() => { fetchGuards(); }, []);

  useEffect(() => {
    if (searchTerm) {
      setFilteredGuards(guards.filter(g =>
        g.name.includes(searchTerm) || g.department.includes(searchTerm)
      ));
    } else {
      setFilteredGuards(guards);
    }
  }, [searchTerm, guards]);

  const fetchGuards = async () => {
    try {
      const { data } = await axios.get(`${API_URL}/api/guards`, { withCredentials: true });
      setGuards(data);
      setFilteredGuards(data);
    } catch (error) {
      toast.error('حدث خطأ في جلب البيانات');
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async () => {
    try {
      await axios.post(`${API_URL}/api/guards`, newGuard, { withCredentials: true });
      toast.success('تم إضافة الحارس بنجاح');
      setAddDialogOpen(false);
      setNewGuard({ name: '', department: '', schedule: { saturday: '', sunday: '', monday: '', tuesday: '', wednesday: '', thursday: '', friday: '' } });
      fetchGuards();
    } catch (error) {
      toast.error('حدث خطأ في الإضافة');
    }
  };

  const handleEdit = async () => {
    try {
      await axios.put(`${API_URL}/api/guards/${selectedGuard.id}`, {
        name: selectedGuard.name,
        department: selectedGuard.department,
        schedule: selectedGuard.schedule
      }, { withCredentials: true });
      toast.success('تم تحديث البيانات بنجاح');
      setEditDialogOpen(false);
      fetchGuards();
    } catch (error) {
      toast.error('حدث خطأ في التحديث');
    }
  };

  const handleDelete = async (guardId) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا الحارس؟')) return;
    try {
      await axios.delete(`${API_URL}/api/guards/${guardId}`, { withCredentials: true });
      toast.success('تم حذف الحارس بنجاح');
      fetchGuards();
    } catch (error) {
      toast.error('حدث خطأ في الحذف');
    }
  };

  // Group guards by department
  const groupedGuards = filteredGuards.reduce((acc, guard) => {
    const dept = guard.department || 'بدون قسم';
    if (!acc[dept]) acc[dept] = [];
    acc[dept].push(guard);
    return acc;
  }, {});

  const ShiftSelector = ({ value, onChange, dayLabel }) => (
    <Select value={value || 'empty'} onValueChange={(v) => onChange(v === 'empty' ? '' : v)}>
      <SelectTrigger className="h-9 text-sm">
        <SelectValue placeholder="اختر" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="empty">عطلة</SelectItem>
        <SelectItem value="نهاري">نهاري</SelectItem>
        <SelectItem value="مسائي">مسائي</SelectItem>
        <SelectItem value="شفت كامل">شفت كامل</SelectItem>
        <SelectItem value="شفت كامل+استعلامات">شفت كامل+استعلامات</SelectItem>
      </SelectContent>
    </Select>
  );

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
      <div className="space-y-6" data-testid="guards-page">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 no-print">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">جدول الحراس</h1>
            <p className="text-slate-600 mt-1">إجمالي الحراس: {filteredGuards.length}</p>
            {/* Legend */}
            <div className="flex gap-4 mt-3 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
                <span className="text-sm text-slate-600">نهاري</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-indigo-500"></span>
                <span className="text-sm text-slate-600">مسائي</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-amber-500"></span>
                <span className="text-sm text-slate-600">شفت كامل</span>
              </div>
            </div>
          </div>
          <div className="flex gap-3">
            <Button onClick={() => window.print()} className="bg-slate-700 hover:bg-slate-800 text-white shadow-sm" data-testid="print-button">
              <Printer className="h-4 w-4 ms-2" />طباعة
            </Button>
            {user?.role === 'admin' && (
              <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-emerald-700 hover:bg-emerald-800" data-testid="add-guard-button">
                    <Plus className="h-4 w-4 ms-2" />إضافة حارس
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
                  <DialogHeader><DialogTitle>إضافة حارس جديد</DialogTitle></DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label>الاسم الكامل</Label>
                      <Input value={newGuard.name} onChange={(e) => setNewGuard({ ...newGuard, name: e.target.value })} data-testid="add-guard-name" />
                    </div>
                    <div>
                      <Label>القسم</Label>
                      <Input value={newGuard.department} onChange={(e) => setNewGuard({ ...newGuard, department: e.target.value })} />
                    </div>
                    <div className="border-t pt-4">
                      <Label className="text-base font-bold mb-3 block">توزيع الدوام</Label>
                      <div className="grid grid-cols-2 gap-3">
                        {DAYS.map(day => (
                          <div key={day.key}>
                            <Label className="text-sm">{day.label}</Label>
                            <ShiftSelector
                              value={newGuard.schedule[day.key]}
                              onChange={(v) => setNewGuard({
                                ...newGuard,
                                schedule: { ...newGuard.schedule, [day.key]: v }
                              })}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                    <Button onClick={handleAdd} className="w-full bg-emerald-700 hover:bg-emerald-800">إضافة</Button>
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
            <Input type="text" placeholder="ابحث بالاسم أو القسم..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pe-10" data-testid="search-input" />
          </div>
        </div>

        {/* Tables by Department */}
        {Object.entries(groupedGuards).map(([dept, deptGuards]) => (
          <Card key={dept} className="border-slate-200 print-area overflow-hidden">
            <div className="bg-emerald-800 px-6 py-3">
              <h2 className="text-lg font-bold text-white">{dept} ({deptGuards.length} حارس)</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-3 text-start text-xs font-bold text-slate-700 w-10">ت</th>
                    <th className="px-3 py-3 text-start text-xs font-bold text-slate-700 min-w-[160px]">الاسم الكامل</th>
                    {DAYS.map(day => (
                      <th key={day.key} className="px-2 py-3 text-center text-xs font-bold text-slate-700 min-w-[90px]">{day.label}</th>
                    ))}
                    {user?.role === 'admin' && (
                      <th className="px-3 py-3 text-center text-xs font-bold text-slate-700 no-print w-20">العمليات</th>
                    )}
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-100">
                  {deptGuards.map((guard, index) => (
                    <tr key={guard.id} className="hover:bg-slate-50 transition-colors" data-testid={`guard-row-${guard.id}`}>
                      <td className="px-3 py-2.5 text-sm text-slate-600">{index + 1}</td>
                      <td className="px-3 py-2.5 text-sm font-medium text-slate-900 whitespace-nowrap">{guard.name}</td>
                      {DAYS.map(day => {
                        const shift = guard.schedule?.[day.key] || '';
                        return (
                          <td key={day.key} className="px-1 py-2">
                            <div className={`text-center text-xs rounded-lg py-1.5 px-1 ${getShiftStyle(shift)}`}>
                              {shift ? (
                                <div className="flex items-center justify-center gap-1">
                                  <span className={`w-1.5 h-1.5 rounded-full ${getShiftDot(shift)}`}></span>
                                  <span>{shift}</span>
                                </div>
                              ) : (
                                <span className="text-slate-300">-</span>
                              )}
                            </div>
                          </td>
                        );
                      })}
                      {user?.role === 'admin' && (
                        <td className="px-3 py-2.5 no-print">
                          <div className="flex gap-1.5 justify-center">
                            <Button size="sm" className="h-7 w-7 p-0 bg-sky-600 hover:bg-sky-700 text-white shadow-sm" onClick={() => { setSelectedGuard({...guard}); setEditDialogOpen(true); }} title="تعديل">
                              <Edit className="h-3 w-3" />
                            </Button>
                            <Button size="sm" className="h-7 w-7 p-0 bg-red-600 hover:bg-red-700 text-white shadow-sm" onClick={() => handleDelete(guard.id)} title="حذف">
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        ))}

        {filteredGuards.length === 0 && (
          <div className="text-center py-12 text-slate-500">لا توجد بيانات</div>
        )}

        {/* Edit Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader><DialogTitle>تعديل بيانات الحارس</DialogTitle></DialogHeader>
            {selectedGuard && (
              <div className="space-y-4">
                <div>
                  <Label>الاسم الكامل</Label>
                  <Input value={selectedGuard.name} onChange={(e) => setSelectedGuard({ ...selectedGuard, name: e.target.value })} />
                </div>
                <div>
                  <Label>القسم</Label>
                  <Input value={selectedGuard.department} onChange={(e) => setSelectedGuard({ ...selectedGuard, department: e.target.value })} />
                </div>
                <div className="border-t pt-4">
                  <Label className="text-base font-bold mb-3 block">توزيع الدوام</Label>
                  <div className="grid grid-cols-2 gap-3">
                    {DAYS.map(day => (
                      <div key={day.key}>
                        <Label className="text-sm">{day.label}</Label>
                        <ShiftSelector
                          value={selectedGuard.schedule?.[day.key]}
                          onChange={(v) => setSelectedGuard({
                            ...selectedGuard,
                            schedule: { ...selectedGuard.schedule, [day.key]: v }
                          })}
                        />
                      </div>
                    ))}
                  </div>
                </div>
                <Button onClick={handleEdit} className="w-full bg-emerald-700 hover:bg-emerald-800">حفظ التغييرات</Button>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
};

export default GuardsSchedule;
