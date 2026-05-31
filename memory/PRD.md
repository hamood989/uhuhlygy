# نظام إدارة بيانات شعبة البيئة - PRD

## المشكلة الأصلية
بناء موقع إلكتروني لنظام إدارة بيانات شعبة البيئة يعمل على Intranet (بدون إنترنت)، يتضمن إدارة 12 قسم + وحدة طمر + كادر شعبة + منقولين ومنسبين + جدول حراس.

## الأشخاص المستهدفين
- مدير النظام (Admin): كامل الصلاحيات
- المستخدم العادي (User): استعراض وبحث فقط

## المتطلبات الأساسية
- تسجيل دخول بصلاحيات
- لوحة تحكم مع إحصائيات
- إدارة 12 قسم + طمر + كادر
- إدارة المنقولين والمنسبين (2026-2030)
- جدول الحراس مع تلوين الورديات
- CRUD كامل للموظفين
- بحث ونقل موظفين
- استيراد Excel وتصدير نسخ احتياطية (Excel/JSON)
- استعادة من نسخة JSON
- طباعة
- واجهة عربية RTL

## ما تم تنفيذه
- [x] نظام مصادقة JWT مع صلاحيتين (admin/user) - 2026-04-05
- [x] لوحة تحكم مع إحصائيات - 2026-04-05
- [x] صفحات 12 قسم + وحدة طمر + كادر شعبة - 2026-04-05
- [x] صفحات المنقولين والمنسبين حسب السنوات - 2026-04-05
- [x] جداول بيانات مع CRUD كامل وطباعة - 2026-04-05
- [x] جدول الحراس مع ورديات ملوّنة - 2026-05-31
- [x] بحث ونقل موظفين - 2026-04-05
- [x] استيراد ملفات Excel - 2026-04-05
- [x] نشر محلي على Windows (BAT scripts) IP ثابت - 2026-05-31
- [x] إزالة المخطط من لوحة التحكم - 2026-05-31
- [x] نسخة احتياطية Excel مجمّعة حسب القسم - 2026-05-31
- [x] **إصلاح: نقل الموظف يحافظ على قيمة "العمل الحالي" الأصلية** - 2026-05-31
- [x] استبدال شعار خارجي بشعار محلي `/logo.png` (يدعم العمل دون إنترنت) - 2026-05-31
- [x] تحسينات UI/UX: أزرار CRUD بألوان مميزة (تعديل=أزرق، نقل=كهرماني، حذف=أحمر، طباعة=رمادي) - 2026-05-31
- [x] صفحة Import محدّثة: تصدير Excel + تصدير JSON + استعادة JSON - 2026-05-31
- [x] اختبار شامل للـ Backend (18/18 ناجحة) - 2026-05-31

## API Endpoints الرئيسية
- POST /api/auth/login, GET /api/auth/me, POST /api/auth/logout
- GET /api/stats
- CRUD: /api/employees, /api/transfers, /api/assignments, /api/guards
- POST /api/employees/move (يحافظ على current_work)
- POST /api/import/excel
- GET /api/export/backup (افتراضي JSON، ?format=excel)
- POST /api/import/restore (استعادة من JSON)

## مخططات DB
- users: {username, password_hash, role}
- employees: {name, job_title, current_work, notes, department, category}
- transfers: {name, job_title, current_work, department, transferred_to, year, administrative_order, transfer_date, notes}
- assignments: {name, job_title, department, assigned_to, year, administrative_order, assignment_date, notes}
- guards: {name, department, schedule: {saturday..friday}}

## بيانات الاختبار
- Admin: admin / 123
- User: moh / 1436

## P1 - مهام مستقبلية
- استعادة بيانات المستخدم من ملف JSON (بانتظار رفع المستخدم للملف)
- (اختياري) تقسيم server.py إلى وحدات: auth/employees/exports
- (اختياري) جعل /api/import/restore عملية ذرية (transaction)

## P2 - تحسينات
- تصدير PDF للجداول
- تسجيل نشاطات المستخدمين (audit log)
- نسخ احتياطية مجدولة تلقائياً
