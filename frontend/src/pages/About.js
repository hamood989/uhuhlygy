import React from 'react';
import Layout from '../components/Layout';
import PageHeader, { THEMES } from '../components/PageHeader';
import { Card } from '../components/ui/card';
import { Info } from 'lucide-react';

const About = () => {
  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-6" data-testid="about-page">
        <PageHeader
          title="عن النظام"
          subtitle="معلومات حول منصة إدارة بيانات شعبة البيئة"
          icon={Info}
          gradient={THEMES.emerald}
        />

        <Card className="p-8 border-slate-200">
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold text-emerald-700 mb-3">المنصة الرقمية الرسمية لإدارة بيانات شعبة البيئة</h2>
              <p className="text-slate-700 leading-relaxed">
                تنظيم وأرشفة بيانات الموظفين وتوزيعهم على الأقسام 1-12 ووحدة الطمر، بيئة عمل داخلية آمنة.
              </p>
            </div>

            <div className="border-t border-slate-200 pt-6">
              <h2 className="text-xl font-bold text-emerald-700 mb-3">الرؤية والأهداف</h2>
              <ul className="space-y-3 text-slate-700">
                <li className="flex items-start gap-3">
                  <span className="inline-block w-2 h-2 rounded-full bg-emerald-600 mt-2"></span>
                  <span><strong>التحول الرقمي:</strong> نقل إدارة البيانات من النظام الورقي إلى النظام الرقمي المتطور</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="inline-block w-2 h-2 rounded-full bg-emerald-600 mt-2"></span>
                  <span><strong>تسهيل حصر الكوادر:</strong> إتاحة نظام سهل لإحصاء وتصنيف الموظفين</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="inline-block w-2 h-2 rounded-full bg-emerald-600 mt-2"></span>
                  <span><strong>قاعدة بيانات مركزية:</strong> توفير مرجع موحد لجميع بيانات الموظفين للمتابعة والتحليل</span>
                </li>
              </ul>
            </div>

            <div className="border-t border-slate-200 pt-6">
              <h2 className="text-xl font-bold text-emerald-700 mb-3">التطوير الفني</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
                <div>
                  <p className="text-sm text-slate-600 mb-1">المطور</p>
                  <p className="text-slate-900 font-medium">محمد عبد الرحمن</p>
                </div>
                <div>
                  <p className="text-sm text-slate-600 mb-1">الحقوق</p>
                  <p className="text-slate-900 font-medium">جميع الحقوق التقنية محفوظة للشعبة © 2026</p>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-6">
              <h2 className="text-xl font-bold text-emerald-700 mb-3">اتصل بنا</h2>
              <p className="text-slate-700">
                <strong>الهاتف:</strong> 07513239261
              </p>
            </div>
          </div>
        </Card>
      </div>
    </Layout>
  );
};

export default About;