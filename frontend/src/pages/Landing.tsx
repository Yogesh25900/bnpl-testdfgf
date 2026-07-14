import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Wallet, ShoppingBag, ShieldCheck, Zap, TrendingUp, ChevronRight, CheckCircle2, ShoppingCart } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

// --- Preloader Component ---
const Preloader = ({ onComplete }: { onComplete: () => void }) => {
  useEffect(() => {
    const timer = setTimeout(onComplete, 2500);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center bg-sajilo-canvas"
      exit={{ opacity: 0, scale: 1.05 }}
      transition={{ duration: 0.5, ease: "easeInOut" }}
    >
      <div className="relative flex flex-col items-center justify-center">
        <AnimatePresence mode="wait">
          {/* Phase 1: Wallet Top-up */}
          <motion.div
            key="wallet"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.5 }}
            className="absolute"
          >
            <div className="relative w-24 h-24 border-4 border-sajilo-navy rounded-xl overflow-hidden bg-white">
              {/* Wallet Icon safely placed at the top center */}
              <div className="absolute top-3 w-full flex justify-center z-10">
                <Wallet className="w-8 h-8 text-sajilo-navy" />
              </div>

              {/* Green Fill Animation rising from the bottom */}
              <motion.div
                className="absolute bottom-0 w-full bg-sajilo-emerald/30 z-0"
                initial={{ height: "0%" }}
                animate={{ height: "50%" }}
                transition={{ duration: 1, ease: "easeInOut" }}
              />
              <motion.div
                className="absolute bottom-0 w-full bg-sajilo-emerald z-0 border-t-2 border-sajilo-emeraldDark"
                initial={{ height: "0%" }}
                animate={{ height: "40%" }}
                transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
              />
            </div>
          </motion.div>


        </AnimatePresence>
      </div>
    </motion.div>
  );
};

// --- Main Landing Page Component ---
export const LandingPage = () => {
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-sajilo-canvas font-sans overflow-x-hidden">
      <AnimatePresence>
        {loading && <Preloader onComplete={() => setLoading(false)} />}
      </AnimatePresence>

      {/* Navigation (Simple) */}
      <nav className="fixed top-0 w-full bg-sajilo-canvas/80 backdrop-blur-md z-40 border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-sajilo-emerald rounded-lg flex items-center justify-center">
              <span className="text-white font-bold font-display text-xl">S</span>
            </div>
            <span className="text-xl font-display font-bold text-sajilo-navy">Sajilo Kishta</span>
          </div>
          <motion.button
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => navigate('/login')}
            className="px-5 py-2 bg-white text-sajilo-navy font-medium rounded-full shadow-sm hover:shadow border border-gray-100 transition-all"
          >
            Login
          </motion.button>
        </div>
      </nav>

      <main className="pt-24 pb-20">
        {/* Hero Section */}
        <section className="max-w-6xl mx-auto px-6 pt-12 pb-20 lg:pt-24 lg:pb-32 flex flex-col lg:flex-row items-center gap-12">
          <div className="flex-1 text-center lg:text-left">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={!loading ? { opacity: 1, y: 0 } : {}}
              transition={{ delay: 0.2, duration: 0.6 }}
            >
              <h1 className="text-5xl lg:text-7xl font-display font-bold text-sajilo-navy leading-tight mb-6">
                Top Up. Shop. <span className="text-sajilo-emerald">Split.</span>
              </h1>
              <p className="text-lg text-gray-600 mb-8 max-w-xl mx-auto lg:mx-0">
                Nepal's easiest way to buy now and pay later. Top up your wallet, shop your favorite products in our app, and split your bill into simple installments.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
                <div className="relative w-full sm:w-auto">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-medium">+977</span>
                  <input
                    type="tel"
                    placeholder="Mobile Number"
                    className="w-full sm:w-64 pl-16 pr-4 py-4 rounded-full border border-gray-200 focus:outline-none focus:border-sajilo-emerald focus:ring-2 focus:ring-sajilo-emerald/20 transition-all text-lg"
                  />
                </div>
                <motion.button
                  whileHover={{ y: -2, boxShadow: "0 10px 25px -5px rgba(16, 185, 129, 0.4)" }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => navigate('/register')}
                  className="w-full sm:w-auto px-8 py-4 bg-sajilo-emerald text-white rounded-full font-semibold text-lg flex items-center justify-center gap-2"
                >
                  Get Started <ChevronRight className="w-5 h-5" />
                </motion.button>
              </div>
            </motion.div>
          </div>

          <div className="flex-1 relative w-full max-w-md lg:max-w-full">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={!loading ? { opacity: 1, scale: 1 } : {}}
              transition={{ delay: 0.4, duration: 0.6, type: "spring" }}
              className="relative aspect-[4/5] bg-gradient-to-tr from-sajilo-emerald/10 to-sajilo-mango/10 rounded-[2.5rem] p-6 flex flex-col items-center justify-center border border-white shadow-2xl"
            >
              {/* Simulated Phone UI */}
              <div className="w-full max-w-[280px] bg-white rounded-[2rem] shadow-xl overflow-hidden border-4 border-gray-100">
                <div className="bg-sajilo-navy text-white p-6 text-center">
                  <div className="w-12 h-12 bg-white/10 rounded-full flex items-center justify-center mx-auto mb-3">
                    <ShoppingCart className="w-6 h-6 text-sajilo-emerald" />
                  </div>
                  <h3 className="font-display font-medium text-lg text-white">Checkout</h3>
                  <p className="text-3xl font-bold mt-1 text-white">Rs. 15,000</p>
                </div>
                <div className="p-6 bg-gray-50">
                  <p className="text-sm text-gray-500 mb-3 text-center font-medium">Choose your plan</p>
                  <div className="space-y-3">
                    <div className="bg-white p-3 rounded-xl border-2 border-sajilo-emerald shadow-sm flex justify-between items-center">
                      <div>
                        <p className="font-bold text-sajilo-navy">3 Months</p>
                        <p className="text-sm text-gray-500">Rs. 5,000 / mo</p>
                      </div>
                      <CheckCircle2 className="text-sajilo-emerald w-6 h-6" />
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-gray-100 opacity-60 flex justify-between items-center">
                      <div>
                        <p className="font-bold text-gray-700">6 Months</p>
                        <p className="text-sm text-gray-500">Rs. 2,500 / mo</p>
                      </div>
                    </div>
                  </div>
                  <button className="w-full mt-4 py-3 bg-sajilo-navy text-white rounded-xl font-medium">
                    Confirm & Pay
                  </button>
                </div>
              </div>

              {/* Floating Element */}
              <motion.div
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                className="absolute -right-6 bottom-12 bg-white p-4 rounded-2xl shadow-xl flex items-center gap-3 border border-gray-100"
              >
                <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                  <ShoppingBag className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-800">Payment Success!</p>
                  <p className="text-xs text-gray-500">Item is yours.</p>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </section>

        {/* How It Works */}
        <section className="bg-white py-24 border-y border-gray-100">
          <div className="max-w-6xl mx-auto px-6">
            <div className="text-center mb-16">
              <h2 className="text-3xl lg:text-4xl font-display font-bold text-sajilo-navy mb-4">How it works</h2>
              <p className="text-gray-500 max-w-2xl mx-auto text-lg">Three simple steps to take your favorite items home today.</p>
            </div>

            <div className="grid md:grid-cols-3 gap-12">
              {[
                { icon: Wallet, title: "1. Top Up Wallet", desc: "Load your Sajilo Wallet securely using eSewa, Khalti, or your mobile banking app." },
                { icon: ShoppingCart, title: "2. Shop In-App", desc: "Browse our curated marketplace for electronics, furniture, and everyday essentials." },
                { icon: Zap, title: "3. Select EMI & Pay", desc: "Choose your 3, 6, or 9 month installment plan at checkout and get instant approval." }
              ].map((step, i) => (
                <motion.div
                  key={i}
                  whileHover={{ y: -5 }}
                  className="flex flex-col items-center text-center p-6 rounded-3xl bg-gray-50 border border-gray-100 transition-all hover:shadow-lg"
                >
                  <div className="w-16 h-16 bg-sajilo-emerald/10 text-sajilo-emerald rounded-2xl flex items-center justify-center mb-6">
                    <step.icon className="w-8 h-8" />
                  </div>
                  <h3 className="text-xl font-bold text-sajilo-navy mb-3">{step.title}</h3>
                  <p className="text-gray-600">{step.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Trust Section */}
        <section className="bg-sajilo-navy py-24 text-white">
          <div className="max-w-6xl mx-auto px-6">
            <div className="grid lg:grid-cols-2 gap-16 items-center">
              <div>
                <h2 className="text-3xl lg:text-5xl font-display font-bold mb-6 leading-tight text-white">
                  Built on <span className="text-sajilo-emerald">Trust</span>.<br />
                  Designed for Nepal.
                </h2>
                <p className="text-gray-400 text-lg mb-8">
                  We believe financial services should be transparent, secure, and easy to understand. No hidden traps, just simple installments.
                </p>
                <div className="space-y-6">
                  {[
                    { icon: ShieldCheck, title: "Bank-Level Security", desc: "256-bit encryption for all your data and transactions." },
                    { icon: CheckCircle2, title: "Zero Hidden Fees", desc: "What you see is exactly what you pay. Period." },
                  ].map((item, i) => (
                    <div key={i} className="flex gap-4 items-start">
                      <div className="mt-1 w-10 h-10 rounded-full bg-sajilo-emerald/20 flex items-center justify-center flex-shrink-0">
                        <item.icon className="w-5 h-5 text-sajilo-emerald" />
                      </div>
                      <div>
                        <h4 className="font-bold text-xl mb-1">{item.title}</h4>
                        <p className="text-gray-400">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="relative">
                <div className="absolute inset-0 bg-sajilo-emerald/20 blur-[100px] rounded-full" />
                <div className="relative bg-white/10 border border-white/20 p-8 rounded-[2rem] backdrop-blur-sm">
                  <div className="flex items-center gap-4 mb-8 pb-8 border-b border-white/10">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-r from-green-400 to-emerald-500" />
                    <div>
                      <p className="font-bold text-white">Verified User</p>
                      <p className="text-sm text-gray-300">KYC Completed</p>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="h-4 bg-white/10 rounded-full w-3/4" />
                    <div className="h-4 bg-white/10 rounded-full w-1/2" />
                    <div className="h-4 bg-white/10 rounded-full w-5/6" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Vendor Section */}
        <section className="py-24 max-w-6xl mx-auto px-6">
          <div className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-[3rem] p-10 lg:p-16 border border-gray-200 flex flex-col lg:flex-row items-center gap-12">
            <div className="flex-1">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-sajilo-mango/10 text-amber-600 rounded-full font-medium mb-6">
                <TrendingUp className="w-4 h-4" /> For Businesses
              </div>
              <h2 className="text-3xl lg:text-4xl font-display font-bold text-sajilo-navy mb-4">
                Grow your business with Sajilo.
              </h2>
              <p className="text-gray-600 text-lg mb-8">
                Join our network of 5,000+ merchants. Increase your average order value by letting customers pay in installments, while you get paid instantly upfront.
              </p>
              <button className="px-6 py-3 bg-sajilo-navy text-white rounded-full font-medium hover:bg-sajilo-navy/90 transition-colors">
                Become a Merchant
              </button>
            </div>
            <div className="flex-1 w-full relative">
              <div className="absolute inset-0 bg-white shadow-2xl rounded-3xl transform rotate-3" />
              <div className="relative bg-white shadow-xl rounded-3xl p-8 border border-gray-100">
                <div className="flex justify-between items-center mb-6">
                  <p className="font-bold text-gray-500">Today's Sales</p>
                  <span className="text-green-500 bg-green-50 px-3 py-1 rounded-full text-sm font-bold">+42%</span>
                </div>
                <p className="text-4xl font-bold text-sajilo-navy mb-8">Rs. 1,24,500</p>
                {/* Fake Bar Chart */}
                <div className="flex items-end gap-3 h-32">
                  {[40, 60, 45, 80, 55, 95, 75].map((h, i) => (
                    <div key={i} className="flex-1 bg-sajilo-emerald/20 rounded-t-sm relative group cursor-pointer hover:bg-sajilo-emerald transition-colors" style={{ height: `${h}%` }}>
                      {/* Tooltip on hover */}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

      </main>

      {/* Sticky Bottom CTA for Mobile */}
      <div className="fixed bottom-0 left-0 w-full p-4 bg-white border-t border-gray-200 lg:hidden z-40 pb-safe">
        <button
          onClick={() => navigate('/register')}
          className="w-full py-4 bg-sajilo-emerald text-white rounded-full font-bold shadow-lg"
        >
          Get Started
        </button>
      </div>

    </div>
  );
};
