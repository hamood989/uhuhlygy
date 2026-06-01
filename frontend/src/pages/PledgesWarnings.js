import React, { useState, useEffect } from 'react';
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
import { Plus, Edit, Trash2, Printer, Search, FileText, AlertTriangle, Scroll } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const emptyPledge = { name: '', pledge_number: '', date: '', phone: '', notes: '' };
const emptyWarning = { name: '', administrative_order: '', date: '', notes: '' };

const PledgesWarnings = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [pledges, setPledges] = useState([]);
  const [warnings, setWarnings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pledgeSearch, setPledgeSearch] = useState('');
  const [warningSearch, setWarningSearch] = useState('');

  const [pledgeDialog, setPledgeDialog] = useState(false);
  const [warningDialog, setWarningDialog] = useState(false);
  const [editingPledge, setEditingPledge] = useState(null);
  const [editingWarning, setEditingWarning] = useState(null);
  const [pledgeForm, setPledgeForm] = useState(emptyPledge);
  const [warningForm, setWarningForm] = useState(emptyWarning);

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [p, w] = await Promise.all([
        axios.get(`${API_URL}/api/pledges`, { withCredentials: true }),
        axios.get(`${API_URL}/api/warnings`, { withCredentials: true })
      ]);
      setPledges(p.data || []);
      setWarnings(w.data || []);
    } catch (err) {
      toast.error('فشل تحميل البيانات');
    } finally { setLoading(false); }
  };

  const filteredPledges = pledges.filter(p =>
    !pledgeSearch || p.name?.includes(pledgeSearch) || String(p.pledge_number || '').includes(pledgeSearch)
  );
  const filteredWarnings = warnings.filter(w =>
    !warningSearch || w.name?.includes(warningSearch) || String(w.administrative_order || '').includes(warningSearch)
  );

  // ===== Pledges =====
  const openAddPledge = () => { setEditingPledge(null); setPledgeForm(emptyPledge); setPledgeDialog(true); };
  const openEditPledge = (p) => { setEditingPledge(p); setPledgeForm({ ...p }); setPledgeDialog(true); };

  const savePledge = async () => {
    if (!pledgeForm.name?.trim()) { toast.error('الاسم مطلوب'); return; }
    try {
      if (editingPledge) {
        await axios.put(`${API_URL}/api/pledges/${editingPledge.id}`, pledgeForm, { withCredentials: true });
        toast.success('تم تحديث التعهد');
      } else {
        await axios.post(`${API_URL}/api/pledges`, pledgeForm, { withCredentials: true });
        toast.success('تم إضافة التعهد');
      }
      setPledgeDialog(false);
      fetchAll();
    } catch (e) { toast.error('فشل الحفظ'); }
  };

  const deletePledge = async (id) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا التعهد؟')) return;
    try {
      await axios.delete(`${API_URL}/api/pledges/${id}`, { withCredentials: true });
      toast.success('تم الحذف');
      fetchAll();
    } catch (e) { toast.error('فشل الحذف'); }
  };

  // ===== Warnings =====
  const openAddWarning = () => { setEditingWarning(null); setWarningForm(emptyWarning); setWarningDialog(true); };
  const openEditWarning = (w) => { setEditingWarning(w); setWarningForm({ ...w }); setWarningDialog(true); };

  const saveWarning = async () => {
    if (!warningForm.name?.trim()) { toast.error('الاسم مطلوب'); return; }
    try {
      if (editingWarning) {
        await axios.put(`${API_URL}/api/warnings/${editingWarning.id}`, warningForm, { withCredentials: true });
        toast.success('تم تحديث الإنذار');
      } else {
        await axios.post(`${API_URL}/api/warnings`, warningForm, { withCredentials: true });
        toast.success('تم إضافة الإنذار');
      }
      setWarningDialog(false);
      fetchAll();
    } catch (e) { toast.error('فشل الحفظ'); }
  };

  const deleteWarning = async (id) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا الإنذار؟')) return;
    try {
      await axios.delete(`${API_URL}/api/warnings/${id}`, { withCredentials: true });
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

  return (
    <Layout>
      <div className="space-y-6" data-testid="pledges-warnings-page">
        <PageHeader
          title="التعهدات والإنذارات"
          subtitle={`${pledges.length} تعهد • ${warnings.length} إنذار`}
          icon={Scroll}
          gradient={THEMES.indigo}
          actions={
            <Button onClick={() => window.print()} className="bg-white/15 hover:bg-white/25 text-white border border-white/20 backdrop-blur-sm shadow-sm" data-testid="print-button">
              <Printer className="h-4 w-4 ms-2" />طباعة
            </Button>
          }
        />

        {/* ===== PLEDGES SECTION ===== */}
        <Card className="overflow-hidden border-slate-200 shadow-sm print-area">
          <div className="bg-gradient-to-l from-emerald-700 to-emerald-600 px-6 py-4 flex items-center justify-between text-white shadow-inner">
            <div className="flex items-center gap-3">
              <div className="bg-white/15 p-2 rounded-lg ring-1 ring-white/20">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold" style={{ fontFamily: 'Cairo, sans-serif' }}>التعهدات</h2>
                <p className="text-emerald-50 text-xs">إجمالي السجلات: {filteredPledges.length}</p>
              </div>
            </div>
            {isAdmin && (
              <Button onClick={openAddPledge} className="bg-white text-emerald-800 hover:bg-emerald-50 shadow-sm no-print" data-testid="add-pledge-button">
                <Plus className="h-4 w-4 ms-2" />إضافة تعهد
              </Button>
            )}
          </div>

          <div className="p-4 no-print border-b border-slate-100">
            <div className="relative max-w-md">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="ابحث بالاسم أو رقم التعهد..."
                value={pledgeSearch}
                onChange={(e) => setPledgeSearch(e.target.value)}
                className="pe-10"
                data-testid="pledge-search-input"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-l from-emerald-100/60 to-slate-50 border-b-2 border-emerald-200">
                <tr>
                  <th className="px-3 py-3.5 text-start text-xs font-bold text-slate-700 w-10">ت</th>
                  <th className="px-3 py-3.5 text-start text-xs font-bold text-slate-700 min-w-[200px]">الاسم الكامل</th>
                  <th className="px-3 py-3.5 text-start text-xs font-bold text-slate-700">رقم التعهد</th>
                  <th className="px-3 py-3.5 text-start text-xs font-bold text-slate-700">التاريخ</th>
                  <th className="px-3 py-3.5 text-start text-xs font-bold text-slate-700">رقم الهاتف</th>
                  <th className="px-3 py-3.5 text-start text-xs font-bold text-slate-700 min-w-[150px]">الملاحظات</th>
                  {isAdmin && <th className="px-3 py-3.5 text-start text-xs font-bold text-slate-700 no-print w-20">العمليات</th>}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-100">
                {filteredPledges.map((p, i) => (
                  <tr key={p.id} className={`hover:bg-emerald-50/40 transition-colors ${i % 2 === 1 ? 'bg-slate-50/50' : ''}`} data-testid={`pledge-row-${i}`}>
                    <td className="px-3 py-3 text-sm text-slate-600">{i + 1}</td>
                    <td className="px-3 py-3 text-sm font-medium text-slate-900 whitespace-nowrap">{p.name}</td>
                    <td className="px-3 py-3 text-sm text-slate-700">{p.pledge_number || '-'}</td>
                    <td className="px-3 py-3 text-sm text-slate-700 whitespace-nowrap">{p.date || '-'}</td>
                    <td className="px-3 py-3 text-sm text-slate-700 ltr-numbers" dir="ltr">{p.phone || '-'}</td>
                    <td className="px-3 py-3 text-sm text-slate-600">{p.notes || '-'}</td>
                    {isAdmin && (
                      <td className="px-3 py-3 no-print">
                        <div className="flex gap-1.5">
                          <Button size="sm" className="h-8 w-8 p-0 bg-sky-600 hover:bg-sky-700 text-white shadow-sm" onClick={() => openEditPledge(p)} title="تعديل" data-testid={`edit-pledge-${i}-button`}>
                            <Edit className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="sm" className="h-8 w-8 p-0 bg-red-600 hover:bg-red-700 text-white shadow-sm" onClick={() => deletePledge(p.id)} title="حذف" data-testid={`delete-pledge-${i}-button`}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredPledges.length === 0 && (
              <div className="text-center py-10 text-slate-500">لا توجد تعهدات</div>
            )}
          </div>
        </Card>

        {/* ===== WARNINGS SECTION ===== */}
        <Card className="overflow-hidden border-slate-200 shadow-sm print-area">
          <div className="bg-gradient-to-l from-rose-700 to-rose-600 px-6 py-4 flex items-center justify-between text-white shadow-inner">
            <div className="flex items-center gap-3">
              <div className="bg-white/15 p-2 rounded-lg ring-1 ring-white/20">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold" style={{ fontFamily: 'Cairo, sans-serif' }}>الإنذارات</h2>
                <p className="text-rose-50 text-xs">إجمالي السجلات: {filteredWarnings.length}</p>
              </div>
            </div>
            {isAdmin && (
              <Button onClick={openAddWarning} className="bg-white text-rose-800 hover:bg-rose-50 shadow-sm no-print" data-testid="add-warning-button">
                <Plus className="h-4 w-4 ms-2" />إضافة إنذار
              </Button>
            )}
          </div>

          <div className="p-4 no-print border-b border-slate-100">
            <div className="relative max-w-md">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="ابحث بالاسم أو الأمر الإداري..."
                value={warningSearch}
                onChange={(e) => setWarningSearch(e.target.value)}
                className="pe-10"
                data-testid="warning-search-input"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-l from-rose-100/60 to-slate-50 border-b-2 border-rose-200">
                <tr>
                  <th className="px-3 py-3.5 text-start text-xs font-bold text-slate-700 w-10">ت</th>
                  <th className="px-3 py-3.5 text-start text-xs font-bold text-slate-700 min-w-[200px]">الاسم الكامل</th>
                  <th className="px-3 py-3.5 text-start text-xs font-bold text-slate-700">الأمر الإداري</th>
                  <th className="px-3 py-3.5 text-start text-xs font-bold text-slate-700">التاريخ</th>
                  <th className="px-3 py-3.5 text-start text-xs font-bold text-slate-700 min-w-[150px]">الملاحظات</th>
                  {isAdmin && <th className="px-3 py-3.5 text-start text-xs font-bold text-slate-700 no-print w-20">العمليات</th>}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-100">
                {filteredWarnings.map((w, i) => (
                  <tr key={w.id} className={`hover:bg-rose-50/40 transition-colors ${i % 2 === 1 ? 'bg-slate-50/50' : ''}`} data-testid={`warning-row-${i}`}>
                    <td className="px-3 py-3 text-sm text-slate-600">{i + 1}</td>
                    <td className="px-3 py-3 text-sm font-medium text-slate-900 whitespace-nowrap">{w.name}</td>
                    <td className="px-3 py-3 text-sm text-slate-700">{w.administrative_order || '-'}</td>
                    <td className="px-3 py-3 text-sm text-slate-700 whitespace-nowrap">{w.date || '-'}</td>
                    <td className="px-3 py-3 text-sm text-slate-600">{w.notes || '-'}</td>
                    {isAdmin && (
                      <td className="px-3 py-3 no-print">
                        <div className="flex gap-1.5">
                          <Button size="sm" className="h-8 w-8 p-0 bg-sky-600 hover:bg-sky-700 text-white shadow-sm" onClick={() => openEditWarning(w)} title="تعديل" data-testid={`edit-warning-${i}-button`}>
                            <Edit className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="sm" className="h-8 w-8 p-0 bg-red-600 hover:bg-red-700 text-white shadow-sm" onClick={() => deleteWarning(w.id)} title="حذف" data-testid={`delete-warning-${i}-button`}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredWarnings.length === 0 && (
              <div className="text-center py-10 text-slate-500">لا توجد إنذارات</div>
            )}
          </div>
        </Card>
      </div>

      {/* Pledge Dialog */}
      <Dialog open={pledgeDialog} onOpenChange={setPledgeDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingPledge ? 'تعديل تعهد' : 'إضافة تعهد جديد'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div><Label>الاسم الكامل *</Label><Input value={pledgeForm.name} onChange={(e) => setPledgeForm({ ...pledgeForm, name: e.target.value })} data-testid="pledge-name-input" /></div>
            <div><Label>رقم التعهد</Label><Input value={pledgeForm.pledge_number} onChange={(e) => setPledgeForm({ ...pledgeForm, pledge_number: e.target.value })} /></div>
            <div><Label>التاريخ</Label><Input type="date" value={pledgeForm.date} onChange={(e) => setPledgeForm({ ...pledgeForm, date: e.target.value })} /></div>
            <div><Label>رقم الهاتف</Label><Input value={pledgeForm.phone} onChange={(e) => setPledgeForm({ ...pledgeForm, phone: e.target.value })} dir="ltr" /></div>
            <div><Label>الملاحظات</Label><Textarea value={pledgeForm.notes} onChange={(e) => setPledgeForm({ ...pledgeForm, notes: e.target.value })} rows={3} /></div>
            <Button onClick={savePledge} className="w-full bg-emerald-700 hover:bg-emerald-800" data-testid="save-pledge-button">
              {editingPledge ? 'حفظ التعديلات' : 'إضافة'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Warning Dialog */}
      <Dialog open={warningDialog} onOpenChange={setWarningDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingWarning ? 'تعديل إنذار' : 'إضافة إنذار جديد'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div><Label>الاسم الكامل *</Label><Input value={warningForm.name} onChange={(e) => setWarningForm({ ...warningForm, name: e.target.value })} data-testid="warning-name-input" /></div>
            <div><Label>الأمر الإداري</Label><Input value={warningForm.administrative_order} onChange={(e) => setWarningForm({ ...warningForm, administrative_order: e.target.value })} /></div>
            <div><Label>التاريخ</Label><Input type="date" value={warningForm.date} onChange={(e) => setWarningForm({ ...warningForm, date: e.target.value })} /></div>
            <div><Label>الملاحظات</Label><Textarea value={warningForm.notes} onChange={(e) => setWarningForm({ ...warningForm, notes: e.target.value })} rows={3} /></div>
            <Button onClick={saveWarning} className="w-full bg-rose-700 hover:bg-rose-800" data-testid="save-warning-button">
              {editingWarning ? 'حفظ التعديلات' : 'إضافة'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Layout>
  );
};

export default PledgesWarnings;
