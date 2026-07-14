import React from 'react';

interface PhoneInputProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  error?: string;
}

export const PhoneInput: React.FC<PhoneInputProps> = ({ value, onChange, disabled = false, error }) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target.value;
    // Remove all non-digits
    const digitsOnly = input.replace(/\D/g, '');
    // Keep only last 10 digits
    const last10 = digitsOnly.slice(-10);
    onChange(last10);
  };

  // Format display with +977
  const displayValue = value ? `+977${value}` : '+977';

  return (
    <div className="w-full">
      <label className="block text-sm font-medium text-gray-700 mb-2">Phone Number</label>
      <div className="relative">
        <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-600 font-semibold">
          +977
        </span>
        <input
          type="tel"
          inputMode="numeric"
          placeholder="Enter 10-digit number"
          value={value}
          onChange={handleChange}
          disabled={disabled}
          maxLength={10}
          className={`w-full pl-16 pr-4 py-2.5 border-2 rounded-lg focus:outline-none transition ${
            error
              ? 'border-red-500 focus:border-red-600'
              : 'border-gray-300 focus:border-primary-600'
          } ${disabled ? 'bg-gray-100 cursor-not-allowed' : ''}`}
        />
      </div>
      {error && <p className="text-red-500 text-sm mt-1">{error}</p>}
      <p className="text-gray-500 text-xs mt-1">Formatted: {displayValue}</p>
    </div>
  );
};
