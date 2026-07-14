import React from 'react';
import { ToastContainer, toast, ToastOptions } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const baseOptions: ToastOptions = {
  position: 'top-right',
  autoClose: 3500,
  hideProgressBar: true,
  closeOnClick: true,
  pauseOnHover: true,
  draggable: false,
  theme: 'light',
};

/**
 * Mount once at the app root. Individual screens raise toasts via `appToast`.
 */
export const AppToast: React.FC = () => (
  <ToastContainer
    {...baseOptions}
    newestOnTop
    limit={3}
    toastClassName="rounded-2xl border border-gray-200 bg-white shadow-sm text-sm text-gray-900"
  />
);

const merge = (options?: ToastOptions): ToastOptions => ({ ...baseOptions, ...options });

const extractMessage = (error: unknown, fallback: string): string => {
  const err = error as any;
  return err?.response?.data?.message ?? err?.apiMessage ?? err?.message ?? fallback;
};

export const appToast = {
  success: (message: string, options?: ToastOptions) => toast.success(message, merge(options)),
  error: (message: string, options?: ToastOptions) => toast.error(message, merge(options)),
  info: (message: string, options?: ToastOptions) => toast.info(message, merge(options)),
  warn: (message: string, options?: ToastOptions) => toast.warn(message, merge(options)),

  /** Surface an API failure without each caller re-deriving the message. */
  apiError: (
    error: unknown,
    fallback = 'Something went wrong. Please try again.',
    options?: ToastOptions,
  ) => toast.error(extractMessage(error, fallback), merge(options)),
};

// Alias kept so both naming styles used across the app resolve to one impl.
export const notify = appToast;

export default AppToast;
