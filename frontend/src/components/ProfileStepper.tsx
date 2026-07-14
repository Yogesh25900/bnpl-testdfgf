import React from 'react';

interface Step {
  id: number;
  name: string;
  description: string;
  completed: boolean;
  current: boolean;
}

interface ProfileStepperProps {
  steps: Step[];
}

export const ProfileStepper: React.FC<ProfileStepperProps> = ({ steps }) => {
  return (
    <div className="w-full">
      {/* Desktop stepper */}
      <div className="hidden md:flex items-center justify-between">
        {steps.map((step, index) => (
          <React.Fragment key={step.id}>
            <div className="flex flex-col items-center flex-1">
              {/* Step circle */}
              <div
                className={`relative flex items-center justify-center w-16 h-16 rounded-full font-semibold text-lg transition-all duration-300 transform hover:scale-110 ${
                  step.completed
                    ? 'bg-gradient-to-br from-emerald-400 to-emerald-600 text-white shadow-lg'
                    : step.current
                    ? 'bg-gradient-to-br from-blue-400 to-blue-600 text-white shadow-lg ring-4 ring-blue-200'
                    : 'bg-gray-200 text-gray-600'
                }`}
              >
                {step.completed ? (
                  <svg
                    className="w-8 h-8"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={3}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                ) : (
                  step.id
                )}
              </div>

              {/* Step label */}
              <div className="mt-3 text-center">
                <p
                  className={`font-semibold text-sm transition-colors duration-300 ${
                    step.completed || step.current
                      ? 'text-gray-900'
                      : 'text-gray-500'
                  }`}
                >
                  {step.name}
                </p>
                <p className="text-xs text-gray-500 mt-1">{step.description}</p>
              </div>
            </div>

            {/* Connector line */}
            {index < steps.length - 1 && (
              <div
                className={`flex-1 h-1 mx-2 rounded-full transition-all duration-300 ${
                  step.completed
                    ? 'bg-gradient-to-r from-emerald-400 to-emerald-600'
                    : 'bg-gray-300'
                }`}
              />
            )}
          </React.Fragment>
        ))}
      </div>

      {/* Mobile stepper */}
      <div className="md:hidden space-y-4">
        {steps.map((step) => (
          <div key={step.id} className="flex items-start">
            {/* Step circle */}
            <div
              className={`flex-shrink-0 flex items-center justify-center w-12 h-12 rounded-full font-semibold text-base transition-all duration-300 ${
                step.completed
                  ? 'bg-gradient-to-br from-emerald-400 to-emerald-600 text-white shadow-md'
                  : step.current
                  ? 'bg-gradient-to-br from-blue-400 to-blue-600 text-white shadow-md ring-2 ring-blue-200'
                  : 'bg-gray-200 text-gray-600'
              }`}
            >
              {step.completed ? (
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={3}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              ) : (
                step.id
              )}
            </div>

            {/* Step info */}
            <div className="ml-4 flex-1 pt-1">
              <p
                className={`font-semibold text-sm transition-colors duration-300 ${
                  step.completed || step.current ? 'text-gray-900' : 'text-gray-600'
                }`}
              >
                {step.name}
              </p>
              <p className="text-xs text-gray-500 mt-1">{step.description}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
