import React, { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { toast } from 'sonner';
import { Upload, Download, FileSpreadsheet } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const ImportExcel = () => {
  const { user } = useAuth();
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [backing, setBacking] = useState(false);

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  const handleUpload = async () => {
    if (!file) {
      toast.error('يرجى اختيار ملف');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const { data } = await axios.post(`${API_URL}/api/import/excel`, formData, {
        withCredentials: true,
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      toast.success(data.message);
      setFile(null);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'حدث خطأ في الاستيراد');
    } finally {
      setUploading(false);
    }
  };

  const handleBackup = async () => {
    setBacking(true);
    try {
      const { data } = await axios.get(`${API_URL}/api/export/backup`, {
        withCredentials: true
      });

      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `backup_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast.success('تم تصدير النسخة الاحتياطية بنجاح');
    } catch (error) {
      toast.error('حدث خطأ في التصدير');
    } finally {
      setBacking(false);
    }
  };

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-6" data-testid="import-page">
        <h1 className="text-3xl font-bold text-slate-900">استيراد ونسخ احتياطي للبيانات</h1>

        {/* Import Section */}
        <Card className="p-6 border-slate-200">
          <div className="flex items-start gap-4 mb-6">
            <div className="p-3 bg-emerald-100 rounded-lg">
              <Upload className="h-6 w-6 text-emerald-700" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 mb-2">استيراد من Excel</h2>
              <p className="text-slate-600">قم برفع ملف Excel يحتوي على بيانات الموظفين</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <Label htmlFor="file">اختر ملف Excel</Label>
              <Input
                id="file"
                type="file"
                accept=".xlsx,.xls"
                onChange={handleFileChange}
                className="mt-2"
                data-testid="file-input"
              />
              {file && (
                <p className="mt-2 text-sm text-emerald-700">الملف المختار: {file.name}</p>
              )}
            </div>

            <Button
              onClick={handleUpload}
              disabled={!file || uploading}
              className="w-full bg-emerald-700 hover:bg-emerald-800"
              data-testid="upload-button"
            >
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

        {/* Backup Section */}
        <Card className="p-6 border-slate-200">
          <div className="flex items-start gap-4 mb-6">
            <div className="p-3 bg-blue-100 rounded-lg">
              <Download className="h-6 w-6 text-blue-700" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 mb-2">نسخة احتياطية</h2>
              <p className="text-slate-600">قم بتصدير جميع بيانات النظام لحفظها</p>
            </div>
          </div>

          <Button
            onClick={handleBackup}
            disabled={backing}
            variant="outline"
            className="w-full border-slate-300"
            data-testid="backup-button"
          >
            <Download className="h-4 w-4 ms-2" />
            {backing ? 'جاري التصدير...' : 'تصدير نسخة احتياطية'}
          </Button>
        </Card>
      </div>
    </Layout>
  );
};

export default ImportExcel;