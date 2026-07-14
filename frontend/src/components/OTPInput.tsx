import React, { useRef, useState, useEffect } from 'react';

interface OTPInputProps {
  length?: number;
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
}

export const OTPInput: React.FC<OTPInputProps> = ({
  length = 6,
  value,
  onChange,
  onComplete,
}) => {
  const inputRefs = useRef<(HTMLInputElement | null)[]>(Array(length).fill(null));
  const [values, setValues] = useState<string[]>(value.split('').concat(Array(length).fill('')).slice(0, length));

  useEffect(() => {
    setValues(value.split('').concat(Array(length).fill('')).slice(0, length));
  }, [value, length]);

  const handleChange = (index: number, newValue: string) => {
    // Only allow digits
    if (!/^\d*$/.test(newValue)) return;

    const newValues = [...values];
    newValues[index] = newValue;
    setValues(newValues);

    const otpValue = newValues.join('');
    onChange(otpValue);

    // Auto-focus next input
    if (newValue && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }

    // Call onComplete when all fields are filled
    if (otpValue.length === length && onComplete) {
      onComplete(otpValue);
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (!values[index] && index > 0) {
        inputRefs.current[index - 1]?.focus();
      }
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text');
    const digits = pastedData.replace(/\D/g, '').slice(0, length);

    const newValues = digits.split('');
    setValues(newValues.concat(Array(length).fill('')).slice(0, length));

    const otpValue = newValues.join('');
    onChange(otpValue);

    if (otpValue.length === length && onComplete) {
      onComplete(otpValue);
    }

    // Focus last filled input
    if (digits.length > 0) {
      inputRefs.current[Math.min(digits.length - 1, length - 1)]?.focus();
    }
  };

  return (
    <div className="flex gap-2 justify-center">
      {Array(length)
        .fill(null)
        .map((_, index) => (
          <input
            key={index}
            ref={(el) => (inputRefs.current[index] = el)}
            type="text"
            inputMode="numeric"
            maxLength={1}
            value={values[index] || ''}
            onChange={(e) => handleChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            onPaste={handlePaste}
            className="w-12 h-12 text-center text-2xl font-bold border-2 border-gray-300 rounded-lg focus:border-primary-600 focus:outline-none transition"
          />
        ))}
    </div>
  );
};
