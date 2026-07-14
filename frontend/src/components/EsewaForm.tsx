import React, { useEffect } from 'react';
import { Loader } from 'lucide-react';

interface EsewaFormProps {
  paymentUrl: string;
  isSubmitting: boolean;
  formData: {
    amount: string;
    tax_amount: string;
    total_amount: string;
    transaction_uuid: string;
    product_code: string;
    product_service_charge: string;
    product_delivery_charge: string;
    success_url: string;
    failure_url: string;
    signed_field_names: string;
    signature: string;
  };
}

/**
 * eSewa Payment Form Component
 * 
 * This component renders an HTML form that submits directly to eSewa's payment gateway.
 * The form includes all required parameters with HMAC-SHA256 signature for security.
 * 
 * Form Flow:
 * 1. Component mounts and auto-submits the form
 * 2. User is redirected to eSewa payment page
 * 3. After payment, user is redirected back to success/failure URL
 */
export const EsewaForm: React.FC<EsewaFormProps> = ({ paymentUrl, isSubmitting, formData }) => {
  const formRef = React.useRef<HTMLFormElement>(null);

  // Auto-submit form when component mounts
  useEffect(() => {
    if (formRef.current && !isSubmitting) {
      // Small delay to ensure form is fully rendered
      const timer = setTimeout(() => {
        formRef.current?.submit();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [isSubmitting]);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-8 max-w-md w-full text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">Redirecting to eSewa...</h2>
        <p className="text-gray-600 mb-6">Please wait while we redirect you to the payment gateway</p>

        {/* Hidden form that submits to eSewa */}
        <form
          ref={formRef}
          action={paymentUrl}
          method="POST"
          className="hidden"
        >
          <input type="hidden" name="amount" value={formData.amount} />
          <input type="hidden" name="tax_amount" value={formData.tax_amount} />
          <input type="hidden" name="total_amount" value={formData.total_amount} />
          <input type="hidden" name="transaction_uuid" value={formData.transaction_uuid} />
          <input type="hidden" name="product_code" value={formData.product_code} />
          <input type="hidden" name="product_service_charge" value={formData.product_service_charge} />
          <input type="hidden" name="product_delivery_charge" value={formData.product_delivery_charge} />
          <input type="hidden" name="success_url" value={formData.success_url} />
          <input type="hidden" name="failure_url" value={formData.failure_url} />
          <input type="hidden" name="signed_field_names" value={formData.signed_field_names} />
          <input type="hidden" name="signature" value={formData.signature} />
        </form>

        {isSubmitting && (
          <button
            disabled
            className="mt-4 px-6 py-2 bg-gray-400 text-white rounded-lg font-medium cursor-not-allowed"
          >
            <span className="flex items-center justify-center gap-2">
              <Loader size={20} className="animate-spin" />
              Processing...
            </span>
          </button>
        )}

        <p className="text-xs text-gray-500 mt-4">
          If you are not redirected automatically, you can{' '}
          <button
            onClick={() => formRef.current?.submit()}
            className="text-blue-600 hover:underline font-medium"
          >
            click here
          </button>
        </p>
      </div>
    </div>
  );
};
