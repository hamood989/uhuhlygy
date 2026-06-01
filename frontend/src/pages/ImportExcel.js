import React, { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import PageHeader, { THEMES } from '../components/PageHeader';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { toast } from 'sonner';
import { Upload, Download, FileSpreadsheet, RotateCcw, FileJson, DatabaseBackup, Scroll, Wallet } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const ImportExcel = () => {
  const { user } = useAuth();
  const [file, setFile] = useState(null);
  const [pwFile, setPwFile] = useState(null);
  const [dwFile, setDwFile] = useState(null);
  const [restoreFile, setRestoreFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadingPw, setUploadingPw] = useState(false);
  const [uploadingDw, setUploadingDw] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [backingJson, setBackingJson] = useState(false);
  const [backingExcel, setBackingExcel] = useState(false);

  const handleUpload = async () => {
    if (!file) { toast.error('يرجى اختيار ملف'); return; }
    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    try {
      const { data } = await axios.post(`${API_URL}/api/import/excel`, formData, {
        withCredentials: true,
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success(data.message);
      setFile(null);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'حدث خطأ في الاستيراد');
    } finally {
      setUploading(false);
    }
  };

  const handleUploadPw = async () => {
    if (!pwFile) { toast.error('يرجى اختيار ملف'); return; }
    setUploadingPw(true);
    const formData = new FormData();
    formData.append('file', pwFile);
    try {
      const { data } = await axios.post(`${API_URL}/api/import/pledges-warnings`, formData, {
        withCredentials: true,
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success(data.message);
      setPwFile(null);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'حدث خطأ في الاستيراد');
    } finally {
      setUploadingPw(false);
    }
  };

  const handleUploadDw = async () => {
    if (!dwFile) { toast.error('يرجى اختيار ملف'); return; }
    setUploadingDw(true);
    const formData = new FormData();
    formData.append('file', dwFile);
    try {
      const { data } = await axios.post(`${API_URL}/api/import/daily-wages`, formData, {
        withCredentials: true,
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success(data.message);
      setDwFile(null);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'حدث خطأ في الاستيراد');
    } finally {
      setUploadingDw(false);
    }
  };

  const handleRestore = async () => {
    if (!restoreFile) { toast.error('يرجى اختيار ملف النسخة الاحتياطية'); return; }
    if (!window.confirm('سيتم استبدال جميع البيانات الحالية بمحتوى النسخة الاحتياطية. هل أنت متأكد؟')) return;
    setRestoring(true);
    const formData = new FormData();
    formData.append('file', restoreFile);
    try {
      const { data } = await axios.post(`${API_URL}/api/import/restore`, formData, {
        withCredentials: true,
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success(data.message);
      setRestoreFile(null);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'حدث خطأ في الاستعادة');
    } finally {
      setRestoring(false);
    }
  };

  const handleBackupJson = async () => {
    setBackingJson(true);
    try {
      const { data } = await axios.get(`${API_URL}/api/export/backup`, { withCredentials: true });
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `backup_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('تم تصدير النسخة الاحتياطية بصيغة JSON');
    } catch (error) {
      toast.error('حدث خطأ في التصدير');
    } finally {
      setBackingJson(false);
    }
  };

  const handleBackupExcel = async () => {
    setBackingExcel(true);
    try {
      const response = await axios.get(`${API_URL}/api/export/backup?format=excel`, {
        withCredentials: true,
        responseType: 'blob'
      });
      const blob = new Blob([response.data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `backup_${new Date().toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('تم تصدير النسخة الاحتياطية بصيغة Excel مرتبة حسب القسم');
    } catch (error) {
      toast.error('حدث خطأ في تصدير Excel');
    } finally {
      setBackingExcel(false);
    }
  };

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-6" data-testid="import-page">
        <PageHeader
          title="استيراد ونسخ احتياطي للبيانات"
          subtitle="استيراد بيانات من Excel، تصدير نسخ احتياطية، أو استعادة البيانات"
          icon={DatabaseBackup}
          gradient={THEMES.slate}
        />

        {/* Import Excel Section */}
        <Card className="p-6 border-slate-200 shadow-sm">
          <div className="flex items-start gap-4 mb-6">
            <div className="p-3 bg-emerald-100 rounded-lg">
              <Upload className="h-6 w-6 text-emerald-700" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 mb-1">استيراد من Excel</h2>
              <p className="text-slate-600 text-sm">قم برفع ملف Excel يحتوي على بيانات الموظفين</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <Label htmlFor="file">اختر ملف Excel</Label>
              <Input
                id="file"
                type="file"
                accept=".xlsx,.xls"
                onChange={(e) => setFile(e.target.files[0])}
                className="mt-2"
                data-testid="file-input"
              />
              {file && <p className="mt-2 text-sm text-emerald-700">الملف المختار: {file.name}</p>}
            </div>
            <Button
              onClick={handleUpload}
              disabled={!file || uploading}
              className="w-full bg-emerald-700 hover:bg-emerald-800 text-white shadow-sm"
              data-testid="upload-button"
            >
              <Upload className="h-4 w-4 ms-2" />
              {uploading ? 'جاري الرفع...' : 'رفع واستيراد'}
            </Button>
          </div>

          <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <h3 className="text-sm font-bold text-blue-900 mb-2">متطلبات الملف:</h3>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• العمود 1: اسم الموظف</li>
              <li>• العمود 2: العنوان الوظيفي</li>
              <li>• العمود 3: العمل الحالي</li>
              <li>• العمود 4: القسم (الأول، الثاني، ...، الطمر، شعبة)</li>
              <li>• العمود 5 (اختياري): الملاحظات</li>
            </ul>
          </div>
        </Card>

        {/* Import Pledges & Warnings Section */}
        <Card className="p-6 border-slate-200 shadow-sm">
          <div className="flex items-start gap-4 mb-6">
            <div className="p-3 bg-indigo-100 rounded-lg">
              <Scroll className="h-6 w-6 text-indigo-700" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 mb-1">استيراد التعهدات والإنذارات</h2>
              <p className="text-slate-600 text-sm">ملف Excel يحتوي على ورقتين: "التعهدات" و"الانذارات"</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <Label htmlFor="pw-file">اختر ملف Excel</Label>
              <Input
                id="pw-file"
                type="file"
                accept=".xlsx,.xls"
                onChange={(e) => setPwFile(e.target.files[0])}
                className="mt-2"
                data-testid="pw-file-input"
              />
              {pwFile && <p className="mt-2 text-sm text-indigo-700">الملف المختار: {pwFile.name}</p>}
            </div>
            <Button
              onClick={handleUploadPw}
              disabled={!pwFile || uploadingPw}
              className="w-full bg-indigo-700 hover:bg-indigo-800 text-white shadow-sm"
              data-testid="upload-pw-button"
            >
              <Upload className="h-4 w-4 ms-2" />
              {uploadingPw ? 'جاري الرفع...' : 'رفع التعهدات والإنذارات'}
            </Button>
          </div>

          <div className="mt-4 p-3 bg-indigo-50 border border-indigo-200 rounded-lg">
            <p className="text-xs text-indigo-900 leading-relaxed">
              <strong>هيكل الورقتين:</strong><br />
              • <strong>التعهدات</strong>: ت | الاسم | رقم التعهد | التاريخ | رقم الهاتف | الملاحظات<br />
              • <strong>الإنذارات</strong>: ت | الاسم | الأمر الإداري | التاريخ | الملاحظات
            </p>
          </div>
        </Card>

        {/* Import Daily Wages Section */}
        <Card className="p-6 border-slate-200 shadow-sm">
          <div className="flex items-start gap-4 mb-6">
            <div className="p-3 bg-teal-100 rounded-lg">
              <Wallet className="h-6 w-6 text-teal-700" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 mb-1">استيراد الأجور اليومية</h2>
              <p className="text-slate-600 text-sm">ملف Excel يحتوي على أوراق: قسم1...قسم10 + ورقة "انهاء خدمات"</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <Label htmlFor="dw-file">اختر ملف Excel</Label>
              <Input
                id="dw-file"
                type="file"
                accept=".xlsx,.xls"
                onChange={(e) => setDwFile(e.target.files[0])}
                className="mt-2"
                data-testid="dw-file-input"
              />
              {dwFile && <p className="mt-2 text-sm text-teal-700">الملف المختار: {dwFile.name}</p>}
            </div>
            <Button
              onClick={handleUploadDw}
              disabled={!dwFile || uploadingDw}
              className="w-full bg-teal-700 hover:bg-teal-800 text-white shadow-sm"
              data-testid="upload-dw-button"
            >
              <Upload className="h-4 w-4 ms-2" />
              {uploadingDw ? 'جاري الرفع...' : 'رفع الأجور اليومية'}
            </Button>
          </div>

          <div className="mt-4 p-3 bg-teal-50 border border-teal-200 rounded-lg">
            <p className="text-xs text-teal-900 leading-relaxed">
              <strong>أوراق متوقعة:</strong> قسم1 إلى قسم10 (لكل ورقة: الاسم | الصفة | العمل الحالي | رقم الهوية | القسم | عدد الأيام | المبلغ الكلي | الملاحظات | تاريخ التشغيل) + ورقة "انهاء خدمات" مع تاريخ إنهاء الخدمة.
            </p>
          </div>
        </Card>

        {/* Backup Section */}
        <Card className="p-6 border-slate-200 shadow-sm">
          <div className="flex items-start gap-4 mb-6">
            <div className="p-3 bg-amber-100 rounded-lg">
              <Download className="h-6 w-6 text-amber-700" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 mb-1">تصدير نسخة احتياطية</h2>
              <p className="text-slate-600 text-sm">قم بتصدير جميع بيانات النظام لحفظها على جهازك</p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <Button
              onClick={handleBackupExcel}
              disabled={backingExcel}
              className="w-full bg-emerald-700 hover:bg-emerald-800 text-white shadow-sm"
              data-testid="backup-excel-button"
            >
              <FileSpreadsheet className="h-4 w-4 ms-2" />
              {backingExcel ? 'جاري التصدير...' : 'تصدير Excel (مرتب حسب القسم)'}
            </Button>
            <Button
              onClick={handleBackupJson}
              disabled={backingJson}
              className="w-full bg-sky-700 hover:bg-sky-800 text-white shadow-sm"
              data-testid="backup-json-button"
            >
              <FileJson className="h-4 w-4 ms-2" />
              {backingJson ? 'جاري التصدير...' : 'تصدير JSON (قابل للاستعادة)'}
            </Button>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            ملاحظة: ملف Excel للعرض والطباعة، وملف JSON يُستخدم لاستعادة البيانات لاحقاً.
          </p>
        </Card>

        {/* Restore Section */}
        <Card className="p-6 border-slate-200 shadow-sm">
          <div className="flex items-start gap-4 mb-6">
            <div className="p-3 bg-rose-100 rounded-lg">
              <RotateCcw className="h-6 w-6 text-rose-700" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 mb-1">استعادة من نسخة احتياطية</h2>
              <p className="text-slate-600 text-sm">رفع ملف JSON لاستعادة البيانات (سيتم استبدال البيانات الحالية)</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <Label htmlFor="restore-file">اختر ملف JSON</Label>
              <Input
                id="restore-file"
                type="file"
                accept=".json"
                onChange={(e) => setRestoreFile(e.target.files[0])}
                className="mt-2"
                data-testid="restore-file-input"
              />
              {restoreFile && <p className="mt-2 text-sm text-rose-700">الملف المختار: {restoreFile.name}</p>}
            </div>
            <Button
              onClick={handleRestore}
              disabled={!restoreFile || restoring}
              className="w-full bg-rose-600 hover:bg-rose-700 text-white shadow-sm"
              data-testid="restore-button"
            >
              <RotateCcw className="h-4 w-4 ms-2" />
              {restoring ? 'جاري الاستعادة...' : 'استعادة البيانات'}
            </Button>
          </div>

          <div className="mt-4 p-3 bg-rose-50 border border-rose-200 rounded-lg">
            <p className="text-xs text-rose-800">
              <strong>تنبيه:</strong> استعادة النسخة الاحتياطية ستقوم باستبدال جميع البيانات الحالية بمحتوى الملف.
            </p>
          </div>
        </Card>
      </div>
    </Layout>
  );
};

export default ImportExcel;
