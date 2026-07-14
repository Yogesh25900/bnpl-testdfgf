interface FlowNodeProps {
  children: React.ReactNode;
  type?: 'start' | 'end' | 'process' | 'decision';
  className?: string;
}

function FlowNode({ children, type = 'process', className = '' }: FlowNodeProps) {
  const baseClasses = "px-6 py-3 text-center min-w-[200px] shadow-md";

  const typeClasses = {
    start: "bg-green-500 text-white rounded-full font-semibold",
    end: "bg-red-500 text-white rounded-full font-semibold",
    process: "bg-blue-500 text-white rounded-lg",
    decision: "bg-yellow-500 text-white transform rotate-45 w-48 h-48 flex items-center justify-center"
  };

  if (type === 'decision') {
    return (
      <div className={`${baseClasses} ${typeClasses[type]} ${className}`}>
        <div className="transform -rotate-45 text-sm">{children}</div>
      </div>
    );
  }

  return (
    <div className={`${baseClasses} ${typeClasses[type]} ${className}`}>
      {children}
    </div>
  );
}

function FlowArrow({ label, direction = 'down' }: { label?: string; direction?: 'down' | 'side' }) {
  if (direction === 'side') {
    return (
      <div className="flex items-center gap-2 px-4">
        <div className="h-0.5 bg-gray-400 flex-1"></div>
        {label && <span className="text-xs text-gray-600 font-medium">{label}</span>}
        <div className="w-0 h-0 border-l-8 border-l-gray-400 border-t-4 border-t-transparent border-b-4 border-b-transparent"></div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-1 py-2">
      <div className="w-0.5 h-8 bg-gray-400"></div>
      {label && <span className="text-xs text-gray-600 font-medium bg-white px-2">{label}</span>}
      <div className="w-0 h-0 border-t-8 border-t-gray-400 border-l-4 border-l-transparent border-r-4 border-r-transparent"></div>
    </div>
  );
}

export default function FlowChart() {
  return (
    <div className="w-full h-full overflow-auto bg-gray-50 p-8">
      <div className="flex flex-col items-center max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-800 mb-8">Sajilo Kishta User Flow</h1>

        <FlowNode type="start">Start</FlowNode>
        <FlowArrow />

        <FlowNode>User visits Sajilo Kishta</FlowNode>
        <FlowArrow />

        <FlowNode>Sign Up / Login</FlowNode>
        <FlowArrow />

        <FlowNode type="decision">New User?</FlowNode>

        <div className="flex gap-8 w-full max-w-4xl mt-8">
          <div className="flex-1 flex flex-col items-center">
            <div className="text-sm font-semibold text-green-600 mb-2">Yes</div>
            <FlowNode>Enter Details</FlowNode>
            <FlowArrow />
            <FlowNode>Verify Account</FlowNode>
            <FlowArrow />
            <FlowNode type="decision">Account Verified?</FlowNode>
            <div className="mt-4">
              <div className="text-sm font-semibold text-green-600 mb-2">Yes</div>
              <FlowNode>Login to Account</FlowNode>
            </div>
          </div>

          <div className="flex-1 flex flex-col items-center">
            <div className="text-sm font-semibold text-red-600 mb-2">No</div>
            <FlowNode>Login</FlowNode>
            <FlowArrow />
            <FlowNode>Enter Credentials</FlowNode>
            <FlowArrow />
            <FlowNode>Authentication Success</FlowNode>
          </div>
        </div>

        <div className="my-8 text-center text-gray-500">
          <div className="flex items-center justify-center gap-4">
            <div className="w-32 h-0.5 bg-gray-300"></div>
            <span className="text-sm">Merge</span>
            <div className="w-32 h-0.5 bg-gray-300"></div>
          </div>
        </div>

        <FlowNode>Browse Products</FlowNode>
        <FlowArrow />

        <FlowNode>Select Product</FlowNode>
        <FlowArrow />

        <FlowNode>View Product + BNPL Option</FlowNode>
        <FlowArrow />

        <FlowNode type="decision">Choose Instalment Plan?</FlowNode>
        <FlowArrow />

        <FlowNode>Select EMI Plan</FlowNode>
        <FlowArrow />

        <FlowNode>View EMI Breakdown (Total + Interest)</FlowNode>
        <FlowArrow />

        <FlowNode type="decision">Confirm Purchase?</FlowNode>
        <FlowArrow />

        <FlowNode>Proceed to Payment</FlowNode>
        <FlowArrow />

        <FlowNode type="decision">Payment Successful?</FlowNode>

        <div className="flex gap-8 w-full max-w-4xl mt-8">
          <div className="flex-1 flex flex-col items-center">
            <div className="text-sm font-semibold text-green-600 mb-2">Yes</div>
            <FlowNode className="bg-green-600">Payment Success</FlowNode>
            <FlowArrow />
            <FlowNode>Go to Dashboard</FlowNode>
            <FlowArrow />
            <FlowNode>Track Payments & History</FlowNode>
            <FlowArrow />
            <FlowNode>Receive Reminder Notification</FlowNode>
          </div>

          <div className="flex-1 flex flex-col items-center">
            <div className="text-sm font-semibold text-red-600 mb-2">No</div>
            <FlowNode className="bg-red-600">Payment Failed</FlowNode>
            <FlowArrow />
            <FlowNode>Retry Payment</FlowNode>
          </div>
        </div>

        <div className="my-8">
          <FlowArrow />
        </div>

        <FlowNode type="end">End</FlowNode>
      </div>
    </div>
  );
}
