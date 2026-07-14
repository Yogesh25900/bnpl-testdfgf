import React from 'react';
import { resolveMediaUrl } from '@/api/client';

/**
 * Shared primitives for the admin screens. Keeping them here means the stat
 * tiles, tables, badges and page headers stay identical across pages instead of
 * each page re-deriving the same Tailwind strings.
 */

export const inputClass =
  'w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100';

export const cardClass = 'rounded-2xl border border-gray-200 bg-white shadow-sm';

export const PageHeader: React.FC<{
  title: string;
  subtitle?: string;
  eyebrow?: string;
  actions?: React.ReactNode;
}> = ({ title, subtitle, eyebrow, actions }) => (
  <div className="flex flex-wrap items-start justify-between gap-4">
    <div>
      {eyebrow && (
        <p className="text-[11px] font-semibold uppercase tracking-widest text-gray-400">
          {eyebrow}
        </p>
      )}
      <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
      {subtitle && <p className="mt-0.5 text-sm text-gray-500">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
  </div>
);

export const StatCard: React.FC<{
  label: string;
  value: React.ReactNode;
  icon: React.ReactNode;
  iconTone?: string;
  valueTone?: string;
  trend?: React.ReactNode;
}> = ({ label, value, icon, iconTone = 'bg-gray-100 text-gray-500', valueTone = 'text-gray-900', trend }) => (
  <div className={`${cardClass} p-5 transition hover:shadow-md`}>
    <div className="flex items-start justify-between gap-3">
      <div className={`rounded-xl p-3 ${iconTone}`}>{icon}</div>
      {trend}
    </div>
    <p className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-gray-400">{label}</p>
    <p className={`mt-1 text-2xl font-bold ${valueTone}`}>{value}</p>
  </div>
);

export const Th: React.FC<{ children?: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => (
  <th
    className={`px-5 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-400 ${className}`}
  >
    {children}
  </th>
);

export const Td: React.FC<{ children?: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => <td className={`px-5 py-4 align-middle ${className}`}>{children}</td>;

export const Badge: React.FC<{ tone: string; children: React.ReactNode }> = ({ tone, children }) => (
  <span
    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${tone}`}
  >
    {children}
  </span>
);

export const IconButton: React.FC<{
  label: string;
  onClick?: () => void;
  tone?: string;
  children: React.ReactNode;
}> = ({ label, onClick, tone = 'hover:bg-gray-50 hover:text-gray-900', children }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    title={label}
    className={`rounded-lg p-1.5 text-gray-400 transition ${tone}`}
  >
    {children}
  </button>
);

/** Deterministic colour for a letter tile, so the same name always looks the same. */
const TILE_TONES = [
  'bg-emerald-500',
  'bg-blue-500',
  'bg-purple-500',
  'bg-orange-500',
  'bg-pink-500',
  'bg-indigo-500',
];

export const Avatar: React.FC<{
  name?: string | null;
  src?: string | null;
  size?: 'sm' | 'md';
  square?: boolean;
}> = ({ name, src, size = 'md', square = false }) => {
  const dimension = size === 'sm' ? 'h-8 w-8 text-xs' : 'h-10 w-10 text-sm';
  const shape = square ? 'rounded-lg' : 'rounded-full';
  const label = (name || '?').trim();

  // Stored photos are server-relative ('/uploads/...'), which would otherwise
  // resolve against the frontend origin and 404. Fall back to the initials tile
  // if the image is missing on disk.
  const [broken, setBroken] = React.useState(false);
  const resolved = resolveMediaUrl(src);

  React.useEffect(() => setBroken(false), [resolved]);

  if (resolved && !broken) {
    return (
      <img
        src={resolved}
        alt=""
        onError={() => setBroken(true)}
        className={`${dimension} ${shape} flex-shrink-0 bg-gray-100 object-cover`}
      />
    );
  }

  const initials = label
    .split(' ')
    .map((part) => part[0])
    .filter(Boolean)
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const tone =
    TILE_TONES[
      Math.abs(label.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)) % TILE_TONES.length
    ];

  return (
    <span
      className={`${dimension} ${shape} ${tone} flex flex-shrink-0 items-center justify-center font-bold text-white`}
    >
      {initials || '?'}
    </span>
  );
};

export const Pagination: React.FC<{
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
  summary?: string;
}> = ({ page, pageCount, onChange, summary }) => {
  if (pageCount <= 1 && !summary) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
      <p className="text-sm text-gray-500">{summary}</p>

      <div className="flex items-center gap-1.5">
        <button
          onClick={() => onChange(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
          className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-sm text-gray-500 transition hover:bg-gray-50 disabled:opacity-40"
        >
          ‹
        </button>

        {Array.from({ length: pageCount }, (_, i) => i + 1).map((p) => (
          <button
            key={p}
            onClick={() => onChange(p)}
            aria-current={p === page ? 'page' : undefined}
            className={`h-8 w-8 rounded-lg text-sm font-semibold transition ${
              p === page
                ? 'bg-gray-900 text-white'
                : 'border border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}
          >
            {p}
          </button>
        ))}

        <button
          onClick={() => onChange(page + 1)}
          disabled={page >= pageCount}
          aria-label="Next page"
          className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-sm text-gray-500 transition hover:bg-gray-50 disabled:opacity-40"
        >
          ›
        </button>
      </div>
    </div>
  );
};

export const EmptyRow: React.FC<{ colSpan: number; message: string }> = ({ colSpan, message }) => (
  <tr>
    <td colSpan={colSpan} className="px-5 py-14 text-center text-sm text-gray-500">
      {message}
    </td>
  </tr>
);

export const formatNpr = (value: number) => `NPR ${Number(value || 0).toLocaleString()}`;

export const formatDate = (value: string) =>
  new Date(value).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
