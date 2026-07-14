import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';
import { useBreadcrumbContext } from '@/context/BreadcrumbContext';

export const Breadcrumbs: React.FC = () => {
  const { crumbs } = useBreadcrumbContext();

  if (crumbs.length === 0) return null;

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm">
      <Link
        to="/admin"
        aria-label="Admin home"
        className="text-gray-400 transition hover:text-gray-600"
      >
        <Home className="h-4 w-4" />
      </Link>

      {crumbs.map((crumb, index) => {
        const isLast = index === crumbs.length - 1;
        return (
          <React.Fragment key={`${crumb.label}-${index}`}>
            <ChevronRight className="h-4 w-4 flex-shrink-0 text-gray-300" />
            {crumb.to && !isLast ? (
              <Link to={crumb.to} className="text-gray-500 transition hover:text-gray-900">
                {crumb.label}
              </Link>
            ) : (
              <span
                aria-current={isLast ? 'page' : undefined}
                className={isLast ? 'font-medium text-gray-900' : 'text-gray-500'}
              >
                {crumb.label}
              </span>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
};

export default Breadcrumbs;
