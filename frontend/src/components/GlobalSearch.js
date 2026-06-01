import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Search, X, Building2, Briefcase, ArrowRightLeft, UserPlus, Users, FileText, AlertTriangle } from 'lucide-react';
import { Input } from './ui/input';

const API_URL = process.env.REACT_APP_BACKEND_URL;

const arabicDepartmentNames = {
  'القسم 1': 'القسم الأول', 'القسم 2': 'القسم الثاني', 'القسم 3': 'القسم الثالث',
  'القسم 4': 'القسم الرابع', 'القسم 5': 'القسم الخامس', 'القسم 6': 'القسم السادس',
  'القسم 7': 'القسم السابع', 'القسم 8': 'القسم الثامن', 'القسم 9': 'القسم التاسع',
  'القسم 10': 'القسم العاشر', 'القسم 11': 'القسم الشرقي', 'القسم 12': 'القسم البلدي الثاني عشر',
};

const idForDepartment = (dept) => {
  for (let i = 1; i <= 12; i++) if (dept === `القسم ${i}`) return String(i);
  if (dept && dept.includes('الطمر')) return 'landfill';
  return null;
};

const GlobalSearch = () => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!query || query.trim().length < 2) {
      setResults(null);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const { data } = await axios.get(`${API_URL}/api/search`, {
          params: { q: query.trim() },
          withCredentials: true,
        });
        setResults(data);
      } catch (err) {
        setResults(null);
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => clearTimeout(debounceRef.current);
  }, [query]);

  const renderEmployeeLink = (emp) => {
    if (emp.category === 'division') return '/division-staff';
    if (emp.category === 'landfill') return '/department/landfill';
    const id = idForDepartment(emp.department);
    return id ? `/department/${id}` : '/';
  };

  const total = results?.total || 0;
  const hasQuery = query.trim().length >= 2;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden" data-testid="global-search">
      {/* Header */}
      <div className="px-6 py-5 border-b border-slate-100 bg-gradient-to-l from-emerald-50/60 to-transparent">
        <div className="flex items-center gap-3 mb-1">
          <div className="bg-emerald-600 text-white rounded-lg p-2 shadow-sm">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900" style={{ fontFamily: 'Cairo, sans-serif' }}>
              البحث الشامل عن موظف
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">ابحث في الأقسام، الطمر، الكادر، المنقولين، والمنسبين</p>
          </div>
        </div>
      </div>

      {/* Search input */}
      <div className="p-6 pb-4">
        <div className="relative">
          <Search className="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400 pointer-events-none" />
          <Input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="أدخل الاسم أو العنوان الوظيفي..."
            className="ps-12 pe-12 h-14 text-base border-slate-200 focus-visible:ring-emerald-500 rounded-xl bg-slate-50/50"
            data-testid="global-search-input"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
              data-testid="global-search-clear"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {hasQuery && (
          <div className="mt-3 flex items-center justify-between text-xs">
            <span className="text-slate-500">
              {loading ? 'جاري البحث...' : results ? `${total} نتيجة` : ''}
            </span>
          </div>
        )}
      </div>

      {/* Results */}
      {hasQuery && results && (
        <div className="max-h-[480px] overflow-y-auto border-t border-slate-100" data-testid="global-search-results">
          {total === 0 && !loading && (
            <div className="px-6 py-10 text-center">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-slate-100 mb-3">
                <Search className="h-5 w-5 text-slate-400" />
              </div>
              <p className="text-slate-600 font-medium">لا توجد نتائج مطابقة</p>
              <p className="text-xs text-slate-400 mt-1">جرّب كلمات مفتاحية أخرى</p>
            </div>
          )}

          {results.employees?.length > 0 && (
            <ResultSection
              title="الموظفين في الأقسام"
              icon={Building2}
              accent="emerald"
              count={results.employees.length}
            >
              {results.employees.map((emp, i) => (
                <Link
                  to={renderEmployeeLink(emp)}
                  key={`emp-${emp.id || i}`}
                  className="block px-6 py-3 hover:bg-emerald-50/60 transition-colors border-b border-slate-50 last:border-0 group"
                  data-testid={`search-result-employee-${i}`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900 truncate group-hover:text-emerald-700 transition-colors">
                        {emp.name}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">{emp.job_title}</p>
                    </div>
                    <Badge color="emerald">
                      {emp.category === 'division'
                        ? 'كادر الشعبة'
                        : arabicDepartmentNames[emp.department] || emp.department}
                    </Badge>
                  </div>
                </Link>
              ))}
            </ResultSection>
          )}

          {results.transfers?.length > 0 && (
            <ResultSection
              title="المنقولين"
              icon={ArrowRightLeft}
              accent="violet"
              count={results.transfers.length}
            >
              {results.transfers.map((t, i) => (
                <Link
                  to={`/transfers/${t.year}`}
                  key={`t-${t.id || i}`}
                  className="block px-6 py-3 hover:bg-violet-50/60 transition-colors border-b border-slate-50 last:border-0 group"
                  data-testid={`search-result-transfer-${i}`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900 truncate group-hover:text-violet-700 transition-colors">
                        {t.name}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        {t.job_title} • منقول إلى {t.transferred_to}
                      </p>
                    </div>
                    <Badge color="violet">منقولين {t.year}</Badge>
                  </div>
                </Link>
              ))}
            </ResultSection>
          )}

          {results.assignments?.length > 0 && (
            <ResultSection
              title="المنسبين"
              icon={UserPlus}
              accent="rose"
              count={results.assignments.length}
            >
              {results.assignments.map((a, i) => (
                <Link
                  to={`/assignments/${a.year}`}
                  key={`a-${a.id || i}`}
                  className="block px-6 py-3 hover:bg-rose-50/60 transition-colors border-b border-slate-50 last:border-0 group"
                  data-testid={`search-result-assignment-${i}`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900 truncate group-hover:text-rose-700 transition-colors">
                        {a.name}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        {a.job_title} • منسب إلى {a.assigned_to}
                      </p>
                    </div>
                    <Badge color="rose">منسبين {a.year}</Badge>
                  </div>
                </Link>
              ))}
            </ResultSection>
          )}

          {results.pledges?.length > 0 && (
            <ResultSection
              title="التعهدات"
              icon={FileText}
              accent="emerald"
              count={results.pledges.length}
            >
              {results.pledges.map((p, i) => (
                <Link
                  to="/pledges-warnings"
                  key={`p-${p.id || i}`}
                  className="block px-6 py-3 hover:bg-emerald-50/60 transition-colors border-b border-slate-50 last:border-0 group"
                  data-testid={`search-result-pledge-${i}`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900 truncate group-hover:text-emerald-700 transition-colors">
                        {p.name}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        رقم التعهد: {p.pledge_number || '-'} {p.date && `• ${p.date}`}
                      </p>
                    </div>
                    <Badge color="emerald">تعهد</Badge>
                  </div>
                </Link>
              ))}
            </ResultSection>
          )}

          {results.warnings?.length > 0 && (
            <ResultSection
              title="الإنذارات"
              icon={AlertTriangle}
              accent="rose"
              count={results.warnings.length}
            >
              {results.warnings.map((w, i) => (
                <Link
                  to="/pledges-warnings"
                  key={`w-${w.id || i}`}
                  className="block px-6 py-3 hover:bg-rose-50/60 transition-colors border-b border-slate-50 last:border-0 group"
                  data-testid={`search-result-warning-${i}`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900 truncate group-hover:text-rose-700 transition-colors">
                        {w.name}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        الأمر الإداري: {w.administrative_order || '-'} {w.date && `• ${w.date}`}
                      </p>
                    </div>
                    <Badge color="rose">إنذار</Badge>
                  </div>
                </Link>
              ))}
            </ResultSection>
          )}
        </div>
      )}

      {!hasQuery && (
        <div className="px-6 py-10 text-center bg-slate-50/40">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-emerald-100 mb-4 shadow-inner">
            <Search className="h-6 w-6 text-emerald-700" />
          </div>
          <p className="text-slate-700 font-semibold">ابدأ البحث للعثور على موظف</p>
          <p className="text-xs text-slate-500 mt-1.5 max-w-md mx-auto leading-relaxed">
            اكتب جزءاً من الاسم أو العنوان الوظيفي. النتائج تشمل جميع الأقسام، وحدة الطمر، كادر الشعبة، المنقولين والمنسبين.
          </p>
        </div>
      )}
    </div>
  );
};

const accentBg = {
  emerald: 'bg-emerald-50 text-emerald-700',
  violet: 'bg-violet-50 text-violet-700',
  rose: 'bg-rose-50 text-rose-700',
};

const ResultSection = ({ title, icon: Icon, accent, count, children }) => (
  <div>
    <div className={`sticky top-0 z-10 px-6 py-2 flex items-center justify-between text-xs font-bold border-b border-slate-100 backdrop-blur ${accentBg[accent]}`}>
      <div className="flex items-center gap-2">
        <Icon className="h-3.5 w-3.5" />
        <span>{title}</span>
      </div>
      <span className="opacity-70">{count}</span>
    </div>
    {children}
  </div>
);

const badgeColors = {
  emerald: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  violet: 'bg-violet-100 text-violet-800 border-violet-200',
  rose: 'bg-rose-100 text-rose-800 border-rose-200',
};

const Badge = ({ color, children }) => (
  <span className={`shrink-0 inline-flex items-center px-2.5 py-0.5 rounded-full text-[10.5px] font-medium border ${badgeColors[color]}`}>
    {children}
  </span>
);

export default GlobalSearch;
