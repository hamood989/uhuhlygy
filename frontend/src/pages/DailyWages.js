import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import PageHeader, { THEMES } from '../components/PageHeader';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card } from '../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { toast } from 'sonner';
import { Plus, Edit, Trash2, Printer, Search, Wallet, UserX, Users as UsersIcon, ChevronLeft, ChevronRight } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;
const PAGE_SIZE = 30;

const DEPARTMENTS = [
  { key: 'الأول', label: 'القسم الأول', shortLabel: '1' },
  { key: 'الثاني', label: 'القسم الثاني', shortLabel: '2' },
  { key: 'الثالث', label: 'القسم الثالث', shortLabel: '3' },
  { key: 'الرابع', label: 'القسم الرابع', shortLabel: '4' },
  { key: 'الخامس', label: 'القسم الخامس', shortLabel: '5' },
  { key: 'السادس', label: 'القسم السادس', shortLabel: '6' },
  { key: 'السابع', label: 'القسم السابع', shortLabel: '7' },
  { key: 'الثامن', label: 'القسم الثامن', shortLabel: '8' },
  { key: 'التاسع', label: 'القسم التاسع', shortLabel: '9' },
  { key: 'العاشر', label: 'القسم العاشر', shortLabel: '10' },
];

const emptyWage = {
  name: '', position: '', current_work: '', national_id: '',
  department: '', days_count: '', total_amount: '', start_date: '',
  notes: '', category: 'active', termination_date: ''
};

const DailyWages = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('الأول'); // dept key or 'terminated'
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyWage);

  useEffect(() => { fetchAll(); }, []);
  useEffect(() => { setPage(1); }, [activeTab, search]);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const { data } = await axios.get(`${API_URL}/api/daily-wages`, { withCredentials: true });
      setItems(data || []);
    } catch (err) {
      toast.error('فشل تحميل البيانات');
    } finally { setLoading(false); }
  };

  // Filter by active tab
  const tabItems = useMemo(() => {
    if (activeTab === 'terminated') {
      return items.filter(it => it.category === 'terminated');
    }
    return items.filter(it => it.category !== 'terminated' && it.department === activeTab);
  }, [items, activeTab]);

  const filtered = useMemo(() => {
    if (!search) return tabItems;
    const q = search.trim();
    return tabItems.filter(it =>
      it.name?.includes(q) ||
      it.current_work?.includes(q) ||
      it.national_id?.includes(q) ||
      it.position?.includes(q)
    );
  }, [tabItems, search]);

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const counts = useMemo(() => {
    const c = { terminated: 0 };
    DEPARTMENTS.forEach(d => { c[d.key] = 0; });
    items.forEach(it => {
      if (it.category === 'terminated') c.terminated += 1;
      else if (c[it.department] !== undefined) c[it.department] += 1;
    });
    return c;
  }, [items]);

  // CRUD
  const openAdd = () => {
    const dept = activeTab === 'terminated' ? '' : activeTab;
    setEditing(null);
    setForm({ ...emptyWage, department: dept, category: activeTab === 'terminated' ? 'terminated' : 'active' });
    setDialogOpen(true);
  };

  const openEdit = (it) => {
    setEditing(it);
    setForm({ ...emptyWage, ...it });
    setDialogOpen(true);
  };

  const save = async () => {
    if (!form.name?.trim()) { toast.error('الاسم مطلوب'); return; }
    try {
      if (editing) {
        await axios.put(`${API_URL}/api/daily-wages/${editing.id}`, form, { withCredentials: true });
        toast.success('تم التحديث');
      } else {
        await axios.post(`${API_URL}/api/daily-wages`, form, { withCredentials: true });
        toast.success('تم الإضافة');
      }
      setDialogOpen(false);
      fetchAll();
    } catch (e) { toast.error('فشل الحفظ'); }
  };

  const remove = async (id) => {
    if (!window.confirm('هل أنت متأكد من الحذف؟')) return;
    try {
      await axios.delete(`${API_URL}/api/daily-wages/${id}`, { withCredentials: true });
      toast.success('تم الحذف');
      fetchAll();
    } catch (e) { toast.error('فشل الحذف'); }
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

  const isTerminated = activeTab === 'terminated';

  return (
    <Layout>
      <div className="space-y-6" data-testid="daily-wages-page">
        <PageHeader
          title="الأجور اليومية"
          subtitle={`${items.filter(i => i.category !== 'terminated').length} عامل نشط • ${counts.terminated} منتهي الخدمة`}
          icon={Wallet}
          gradient={THEMES.teal}
          actions={
            <Button onClick={() => window.print()} className="bg-white/15 hover:bg-white/25 text-white border border-white/20 backdrop-blur-sm shadow-sm" data-testid="print-button">
              <Printer className="h-4 w-4 ms-2" />طباعة
            </Button>
          }
        />

        {/* Department Tabs */}
        <Card className="p-3 border-slate-200 shadow-sm no-print">
          <div className="flex flex-wrap gap-2">
            {DEPARTMENTS.map(d => {
              const active = activeTab === d.key;
              return (
                <button
                  key={d.key}
                  onClick={() => setActiveTab(d.key)}
                  data-testid={`tab-${d.key}`}
                  className={`group flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                    active
                      ? 'bg-sky-100 text-sky-900 ring-1 ring-sky-200 shadow-sm'
                      : 'bg-slate-50 text-slate-600 hover:bg-sky-50 hover:text-sky-700'
                  }`}
                >
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold ${
                    active ? 'bg-sky-500 text-white' : 'bg-white text-slate-500 group-hover:bg-sky-200 group-hover:text-sky-800'
                  }`}>{d.shortLabel}</span>
                  <span>{d.label}</span>
                  <span className={`text-[11px] px-1.5 py-0.5 rounded-full ${active ? 'bg-sky-200 text-sky-900' : 'bg-slate-200 text-slate-600'}`}>
                    {counts[d.key] || 0}
                  </span>
                </button>
              );
            })}
            <button
              onClick={() => setActiveTab('terminated')}
              data-testid="tab-terminated"
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                activeTab === 'terminated'
                  ? 'bg-rose-100 text-rose-900 ring-1 ring-rose-200 shadow-sm'
                  : 'bg-slate-50 text-slate-600 hover:bg-rose-50 hover:text-rose-700'
              }`}
            >
              <UserX className="h-4 w-4" />
              <span>إنهاء الخدمات</span>
              <span className={`text-[11px] px-1.5 py-0.5 rounded-full ${activeTab === 'terminated' ? 'bg-rose-200 text-rose-900' : 'bg-slate-200 text-slate-600'}`}>
                {counts.terminated}
              </span>
            </button>
          </div>
        </Card>

        {/* Content Card */}
        <Card className="overflow-hidden border-slate-200 shadow-sm print-area">
          <div className={`px-6 py-4 flex items-center justify-between border-b border-slate-100 ${isTerminated ? 'bg-gradient-to-l from-rose-50 to-white' : 'bg-gradient-to-l from-sky-50 to-white'}`}>
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg ${isTerminated ? 'bg-rose-100 text-rose-700' : 'bg-sky-100 text-sky-700'}`}>
                {isTerminated ? <UserX className="h-5 w-5" /> : <UsersIcon className="h-5 w-5" />}
              </div>
              <div>
                <h2 className={`text-lg font-bold ${isTerminated ? 'text-rose-900' : 'text-sky-900'}`} style={{ fontFamily: 'Cairo, sans-serif' }}>
                  {isTerminated ? 'إنهاء الخدمات' : DEPARTMENTS.find(d => d.key === activeTab)?.label}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">إجمالي السجلات: {filtered.length}</p>
              </div>
            </div>
            {isAdmin ? (
              <div className="flex gap-2">
                <Button onClick={() => window.print()} className="bg-slate-700 hover:bg-slate-800 text-white shadow-sm no-print" data-testid="print-section-button">
                  <Printer className="h-4 w-4 ms-2" />طباعة هذا القسم
                </Button>
                <Button onClick={openAdd} className={`shadow-sm no-print ${isTerminated ? 'bg-rose-600 hover:bg-rose-700 text-white' : 'bg-sky-600 hover:bg-sky-700 text-white'}`} data-testid="add-wage-button">
                  <Plus className="h-4 w-4 ms-2" />{isTerminated ? 'إضافة منتهي' : 'إضافة عامل'}
                </Button>
              </div>
            ) : (
              <Button onClick={() => window.print()} className="bg-slate-700 hover:bg-slate-800 text-white shadow-sm no-print" data-testid="print-section-button">
                <Printer className="h-4 w-4 ms-2" />طباعة هذا القسم
              </Button>
            )}
          </div>

          <div className="p-4 no-print border-b border-slate-100 bg-slate-50/40">
            <div className="relative max-w-md">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="ابحث بالاسم، العمل، رقم الهوية..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pe-10 bg-white"
                data-testid="wage-search-input"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className={`border-b-2 ${isTerminated ? 'bg-rose-50/60 border-rose-200' : 'bg-sky-50/60 border-sky-200'}`}>
                <tr>
                  <th className="px-3 py-3 text-start text-xs font-bold text-slate-700 w-10">ت</th>
                  <th className="px-3 py-3 text-start text-xs font-bold text-slate-700 min-w-[200px]">الاسم الرباعي</th>
                  <th className="px-3 py-3 text-start text-xs font-bold text-slate-700">الصفة</th>
                  <th className="px-3 py-3 text-start text-xs font-bold text-slate-700">العمل الحالي</th>
                  <th className="px-3 py-3 text-start text-xs font-bold text-slate-700">رقم الهوية</th>
                  <th className="px-3 py-3 text-start text-xs font-bold text-slate-700">القسم</th>
                  {!isTerminated && (
                    <>
                      <th className="px-3 py-3 text-start text-xs font-bold text-slate-700">عدد الأيام</th>
                      <th className="px-3 py-3 text-start text-xs font-bold text-slate-700">المبلغ الكلي</th>
                    </>
                  )}
                  <th className="px-3 py-3 text-start text-xs font-bold text-slate-700 whitespace-nowrap">{isTerminated ? 'تاريخ المباشرة' : 'تاريخ التشغيل'}</th>
                  {isTerminated && <th className="px-3 py-3 text-start text-xs font-bold text-slate-700 whitespace-nowrap">تاريخ إنهاء الخدمة</th>}
                  {!isTerminated && <th className="px-3 py-3 text-start text-xs font-bold text-slate-700 min-w-[120px]">الملاحظات</th>}
                  {isAdmin && <th className="px-3 py-3 text-start text-xs font-bold text-slate-700 no-print w-24">العمليات</th>}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-100">
                {paginated.map((it, i) => {
                  const idx = (page - 1) * PAGE_SIZE + i + 1;
                  return (
                    <tr key={it.id} className={`${isTerminated ? 'hover:bg-rose-50/40' : 'hover:bg-sky-50/40'} transition-colors ${i % 2 === 1 ? 'bg-slate-50/40' : ''}`} data-testid={`wage-row-${i}`}>
                      <td className="px-3 py-2.5 text-sm text-slate-600">{idx}</td>
                      <td className="px-3 py-2.5 text-sm font-medium text-slate-900 whitespace-nowrap">{it.name}</td>
                      <td className="px-3 py-2.5 text-sm text-slate-700 whitespace-nowrap">{it.position || '-'}</td>
                      <td className="px-3 py-2.5 text-sm text-slate-700">{it.current_work || '-'}</td>
                      <td className="px-3 py-2.5 text-sm text-slate-700 ltr-numbers" dir="ltr">{it.national_id || '-'}</td>
                      <td className="px-3 py-2.5 text-sm text-slate-700 whitespace-nowrap">{it.department || '-'}</td>
                      {!isTerminated && (
                        <>
                          <td className="px-3 py-2.5 text-sm text-slate-700">{it.days_count || '-'}</td>
                          <td className="px-3 py-2.5 text-sm text-slate-700">{it.total_amount || '-'}</td>
                        </>
                      )}
                      <td className="px-3 py-2.5 text-sm text-slate-700 whitespace-nowrap">{it.start_date || '-'}</td>
                      {isTerminated && <td className="px-3 py-2.5 text-sm text-rose-700 font-medium whitespace-nowrap">{it.termination_date || '-'}</td>}
                      {!isTerminated && <td className="px-3 py-2.5 text-sm text-slate-600">{it.notes || '-'}</td>}
                      {isAdmin && (
                        <td className="px-3 py-2.5 no-print">
                          <div className="flex gap-1.5">
                            <Button size="sm" className="h-8 w-8 p-0 bg-sky-600 hover:bg-sky-700 text-white shadow-sm" onClick={() => openEdit(it)} title="تعديل" data-testid={`edit-wage-${i}-button`}>
                              <Edit className="h-3.5 w-3.5" />
                            </Button>
                            <Button size="sm" className="h-8 w-8 p-0 bg-red-600 hover:bg-red-700 text-white shadow-sm" onClick={() => remove(it.id)} title="حذف" data-testid={`delete-wage-${i}-button`}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filtered.length === 0 && (
              <div className="text-center py-12 text-slate-500">لا توجد سجلات</div>
            )}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 no-print bg-slate-50/40">
              <p className="text-sm text-slate-600">صفحة {page} من {totalPages} ({filtered.length} سجل)</p>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>
                  <ChevronRight className="h-4 w-4" />السابق
                </Button>
                <Button size="sm" variant="outline" disabled={page === totalPages} onClick={() => setPage(page + 1)}>
                  التالي<ChevronLeft className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? 'تعديل سجل' : (form.category === 'terminated' ? 'إضافة منتهي خدمة' : 'إضافة عامل جديد')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div><Label>الاسم الرباعي *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} data-testid="wage-name-input" /></div>
            <div><Label>الصفة</Label><Input value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} placeholder="مثل: اجر يومي2024" /></div>
            <div><Label>العمل الحالي</Label><Input value={form.current_work} onChange={(e) => setForm({ ...form, current_work: e.target.value })} /></div>
            <div><Label>رقم الهوية</Label><Input value={form.national_id} onChange={(e) => setForm({ ...form, national_id: e.target.value })} dir="ltr" /></div>
            <div>
              <Label>القسم</Label>
              <Select value={form.department} onValueChange={(v) => setForm({ ...form, department: v })}>
                <SelectTrigger><SelectValue placeholder="اختر القسم" /></SelectTrigger>
                <SelectContent>
                  {DEPARTMENTS.map(d => <SelectItem key={d.key} value={d.key}>{d.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            {form.category !== 'terminated' && (
              <div className="grid grid-cols-2 gap-3">
                <div><Label>عدد الأيام</Label><Input value={form.days_count} onChange={(e) => setForm({ ...form, days_count: e.target.value })} /></div>
                <div><Label>المبلغ الكلي</Label><Input value={form.total_amount} onChange={(e) => setForm({ ...form, total_amount: e.target.value })} /></div>
              </div>
            )}
            <div><Label>{form.category === 'terminated' ? 'تاريخ المباشرة' : 'تاريخ التشغيل'}</Label><Input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} /></div>
            {form.category === 'terminated' && (
              <div><Label>تاريخ إنهاء الخدمة</Label><Input type="date" value={form.termination_date} onChange={(e) => setForm({ ...form, termination_date: e.target.value })} /></div>
            )}
            <div><Label>الملاحظات</Label><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} /></div>
            <Button onClick={save} className={`w-full text-white shadow-sm ${form.category === 'terminated' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-sky-600 hover:bg-sky-700'}`} data-testid="save-wage-button">
              {editing ? 'حفظ التعديلات' : 'إضافة'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Layout>
  );
};

export default DailyWages;
