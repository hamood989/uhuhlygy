import React from 'react';

/**
 * Elegant page header with gradient background, decorative blobs, icon and meta.
 * Props:
 *  - title: string
 *  - subtitle: string | node
 *  - icon: lucide icon component
 *  - gradient: tailwind gradient classes (e.g. 'from-emerald-900 via-emerald-700 to-emerald-600')
 *  - actions: right-side actions (buttons)
 */
const PageHeader = ({ title, subtitle, icon: Icon, gradient = 'from-emerald-900 via-emerald-700 to-emerald-600', actions }) => {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl p-7 lg:p-8 text-white shadow-lg bg-gradient-to-br ${gradient} no-print`}
      data-testid="page-header"
    >
      {/* Decorative blobs */}
      <div className="absolute -top-12 -left-12 w-48 h-48 bg-white/10 rounded-full blur-xl" />
      <div className="absolute -bottom-16 -right-10 w-64 h-64 bg-white/5 rounded-full blur-2xl" />
      <div className="absolute top-1/2 right-1/3 w-32 h-32 bg-white/5 rounded-full blur-xl" />

      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-center gap-4">
          {Icon && (
            <div className="bg-white/15 backdrop-blur-sm rounded-2xl p-3 ring-1 ring-white/20 shadow-inner">
              <Icon className="h-8 w-8 text-white" />
            </div>
          )}
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold tracking-tight" style={{ fontFamily: 'Cairo, sans-serif' }}>
              {title}
            </h1>
            {subtitle && (
              <p className="text-white/85 text-sm lg:text-base mt-1.5">{subtitle}</p>
            )}
          </div>
        </div>
        {actions && <div className="flex flex-wrap gap-2 lg:gap-3">{actions}</div>}
      </div>
    </div>
  );
};

// Predefined gradient themes for pages
export const THEMES = {
  emerald: 'from-emerald-900 via-emerald-700 to-emerald-600',
  blue: 'from-blue-900 via-blue-700 to-sky-500',
  indigo: 'from-indigo-900 via-indigo-700 to-violet-600',
  violet: 'from-violet-900 via-purple-700 to-fuchsia-600',
  rose: 'from-rose-900 via-pink-700 to-rose-500',
  amber: 'from-amber-900 via-orange-600 to-amber-500',
  teal: 'from-teal-900 via-cyan-700 to-teal-500',
  slate: 'from-slate-900 via-slate-700 to-slate-600',
};

// Map department id -> theme
export const getDepartmentTheme = (id) => {
  const idNum = parseInt(id);
  if (id === 'landfill') return THEMES.amber;
  if (idNum >= 1 && idNum <= 4) return THEMES.blue;
  if (idNum >= 5 && idNum <= 8) return THEMES.indigo;
  if (idNum >= 9 && idNum <= 12) return THEMES.violet;
  return THEMES.emerald;
};

export default PageHeader;
