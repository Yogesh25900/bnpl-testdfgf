import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export interface Crumb {
  label: string;
  to?: string;
}

interface BreadcrumbContextValue {
  crumbs: Crumb[];
  setCrumbs: (crumbs: Crumb[]) => void;
}

const BreadcrumbContext = createContext<BreadcrumbContextValue | undefined>(undefined);

export const BreadcrumbProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [crumbs, setCrumbs] = useState<Crumb[]>([]);

  const value = useMemo(() => ({ crumbs, setCrumbs }), [crumbs]);

  return <BreadcrumbContext.Provider value={value}>{children}</BreadcrumbContext.Provider>;
};

export const useBreadcrumbContext = (): BreadcrumbContextValue => {
  const ctx = useContext(BreadcrumbContext);
  if (!ctx) {
    throw new Error('useBreadcrumbContext must be used inside a <BreadcrumbProvider>');
  }
  return ctx;
};

/**
 * Set the breadcrumb trail for the current page. Pass a stable array — it is
 * serialised for the dependency check, so inline literals are safe.
 */
export const useBreadcrumbs = (crumbs: Crumb[]) => {
  const { setCrumbs } = useBreadcrumbContext();
  const key = JSON.stringify(crumbs);

  const apply = useCallback(() => setCrumbs(JSON.parse(key)), [key, setCrumbs]);

  useEffect(() => {
    apply();
    return () => setCrumbs([]);
  }, [apply, setCrumbs]);
};
