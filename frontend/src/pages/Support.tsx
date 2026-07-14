import React, { useState } from 'react';
import { HelpCircle, MessageSquare, Mail, Phone, ChevronDown, Send, Clock, CheckCircle2 } from 'lucide-react';

export const SupportPage: React.FC = () => {
  const [expandedFaq, setExpandedFaq] = useState<number | null>(0);
  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
    category: 'general',
  });
  const [formSubmitted, setFormSubmitted] = useState(false);

  const faqs = [
    {
      id: 1,
      question: 'How do I apply for a BNPL loan?',
      answer:
        'You can apply for a BNPL loan directly through our app by completing your KYC verification. Simply go to the Shop section, select an item, choose the EMI option during checkout, and follow the application process. Your approval status will be shown immediately.',
    },
    {
      id: 2,
      question: 'What is the maximum credit limit available?',
      answer:
        'Your credit limit depends on various factors including your income, credit score, repayment history, and KYC status. New users typically start with a limit of Rs. 10,000 to Rs. 50,000 and can increase it through consistent repayment behavior. Visit your Profile to check your current limit.',
    },
    {
      id: 3,
      question: 'How do I pay my EMI installments?',
      answer:
        'You can pay your EMI through multiple methods: 1) Direct payment through our app, 2) Bank transfer to our account, 3) Digital wallets (Esewa, Fonepay), 4) Auto-debit from your bank account. All payments are processed instantly and reflected in your account.',
    },
    {
      id: 4,
      question: 'What happens if I miss an EMI payment?',
      answer:
        'If you miss an EMI payment, you will receive reminders via email and SMS. A late fee of 2% per month will be charged on the overdue amount. We recommend setting up auto-debit to ensure timely payments. Contact our support team if you face difficulty in paying.',
    },
    {
      id: 5,
      question: 'Can I withdraw my wallet balance?',
      answer:
        'Yes, you can withdraw your wallet balance to your registered bank account anytime. Go to the Balance Withdrawal section, select your bank account, enter the amount, and initiate the withdrawal. Withdrawals are processed within 2-3 business days. A processing fee of 1% + Rs. 10 is charged.',
    },
    {
      id: 6,
      question: 'How do I return a product?',
      answer:
        'You can initiate a return within 7 days of delivery through the My Orders section. Click on the order, select "Return Product", and follow the return process. Once approved, we\'ll send you a return label and arrange pickup. Refunds are processed within 5-7 business days.',
    },
    {
      id: 7,
      question: 'What is KYC and why is it required?',
      answer:
        'KYC (Know Your Customer) is the verification process required by financial regulations. It involves confirming your identity and address through official documents. Completing KYC helps you unlock higher credit limits, access more products, and ensures account security.',
    },
    {
      id: 8,
      question: 'How is my credit score calculated?',
      answer:
        'Your credit score is based on: payment history (35%), credit utilization (30%), length of account (15%), new credit inquiries (10%), and credit mix (10%). Maintaining timely payments and low credit utilization improves your score.',
    },
  ];

  const supportChannels = [
    {
      icon: MessageSquare,
      title: 'Live Chat',
      description: 'Chat with our support team',
      details: 'Available 24/7',
      action: 'Start Chat',
    },
    {
      icon: Mail,
      title: 'Email Support',
      description: 'support@sajilokishta.com',
      details: 'Response within 24 hours',
      action: 'Send Email',
    },
    {
      icon: Phone,
      title: 'Phone Support',
      description: 'Call us for urgent issues',
      details: '+977 1 4123456 (Mon-Fri 9AM-6PM)',
      action: 'Call Now',
    },
  ];

  const recentTickets = [
    {
      id: 'TKT-2024-001',
      subject: 'Payment not reflected',
      status: 'resolved',
      date: '2024-05-14',
      priority: 'high',
    },
    {
      id: 'TKT-2024-002',
      subject: 'Order delivery delay',
      status: 'in-progress',
      date: '2024-05-15',
      priority: 'normal',
    },
    {
      id: 'TKT-2024-003',
      subject: 'KYC verification support',
      status: 'resolved',
      date: '2024-05-10',
      priority: 'normal',
    },
  ];

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    setFormSubmitted(true);
    setTimeout(() => {
      setFormSubmitted(false);
      setContactForm({
        name: '',
        email: '',
        subject: '',
        message: '',
        category: 'general',
      });
    }, 3000);
  };

  const getStatusBadge = (status: string) => {
    const styles = 'px-2.5 py-1 rounded-full text-xs font-medium';
    switch (status) {
      case 'resolved':
        return `${styles} bg-green-100 text-green-800`;
      case 'in-progress':
        return `${styles} bg-blue-100 text-blue-800`;
      case 'open':
        return `${styles} bg-yellow-100 text-yellow-800`;
      default:
        return `${styles} bg-gray-100 text-gray-800`;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <HelpCircle className="w-8 h-8 text-blue-600" />
            <h1 className="text-3xl font-bold text-gray-900">Help & Support</h1>
          </div>
          <p className="text-gray-600">Get answers to common questions and contact our support team</p>
        </div>

        {/* Support Channels */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {supportChannels.map((channel, idx) => {
            const Icon = channel.icon;
            return (
              <div key={idx} className="bg-white rounded-lg shadow p-6 hover:shadow-md transition">
                <div className="flex items-start gap-4 mb-4">
                  <div className="p-3 bg-blue-100 rounded-lg">
                    <Icon className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{channel.title}</h3>
                    <p className="text-sm text-gray-600">{channel.description}</p>
                  </div>
                </div>
                <p className="text-sm text-gray-500 mb-4">{channel.details}</p>
                <button className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium text-sm transition">
                  {channel.action}
                </button>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* FAQs */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-2xl font-semibold text-gray-900">Frequently Asked Questions</h2>
              </div>
              <div className="divide-y divide-gray-200">
                {faqs.map((faq) => (
                  <div
                    key={faq.id}
                    className="border-b border-gray-200 last:border-b-0"
                  >
                    <button
                      onClick={() => setExpandedFaq(expandedFaq === faq.id ? null : faq.id)}
                      className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition text-left"
                    >
                      <h3 className="font-medium text-gray-900">{faq.question}</h3>
                      <ChevronDown
                        className={`w-5 h-5 text-gray-400 transition-transform ${
                          expandedFaq === faq.id ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {expandedFaq === faq.id && (
                      <div className="px-6 pb-4">
                        <p className="text-gray-600 text-sm leading-relaxed">{faq.answer}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Contact Form & Tickets */}
          <div className="lg:col-span-1 space-y-6">
            {/* Contact Form */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Contact Us</h3>

              {formSubmitted && (
                <div className="mb-4 bg-green-50 border border-green-200 rounded-lg p-4 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="font-semibold text-green-900 text-sm">Message Sent!</p>
                    <p className="text-green-700 text-xs">
                      We'll respond within 24 hours
                    </p>
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmitForm} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Category
                  </label>
                  <select
                    value={contactForm.category}
                    onChange={(e) =>
                      setContactForm({ ...contactForm, category: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                  >
                    <option value="general">General Inquiry</option>
                    <option value="payment">Payment Issue</option>
                    <option value="order">Order Issue</option>
                    <option value="kyc">KYC Issue</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Name
                  </label>
                  <input
                    type="text"
                    value={contactForm.name}
                    onChange={(e) =>
                      setContactForm({ ...contactForm, name: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                    placeholder="Your name"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={contactForm.email}
                    onChange={(e) =>
                      setContactForm({ ...contactForm, email: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                    placeholder="your@email.com"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Subject
                  </label>
                  <input
                    type="text"
                    value={contactForm.subject}
                    onChange={(e) =>
                      setContactForm({ ...contactForm, subject: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                    placeholder="Issue subject"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Message
                  </label>
                  <textarea
                    value={contactForm.message}
                    onChange={(e) =>
                      setContactForm({ ...contactForm, message: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm resize-none"
                    placeholder="Describe your issue..."
                    rows={4}
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 rounded-lg transition flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  Send Message
                </button>
              </form>
            </div>

            {/* Recent Tickets */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Support Tickets</h3>
              <div className="space-y-3">
                {recentTickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className="p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <p className="text-sm font-medium text-gray-900">{ticket.subject}</p>
                      <span className={getStatusBadge(ticket.status)}>
                        {ticket.status.replace('-', ' ')}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500">{ticket.id} • {ticket.date}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
