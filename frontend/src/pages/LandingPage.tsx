import { useNavigate } from "react-router-dom";

import previewImage from "../assets/images/preview.webp";
import sajiloLogo from "../assets/logo/sajilo-kista-logo.png";

const style = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
  @import url('https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap');

  * { font-family: 'Inter', sans-serif; }

  .material-symbols-outlined {
    font-family: 'Material Symbols Outlined';
    font-weight: normal;
    font-style: normal;
    font-size: 24px;
    line-height: 1;
    letter-spacing: normal;
    text-transform: none;
    display: inline-block;
    white-space: nowrap;
    word-wrap: normal;
    direction: ltr;
    -webkit-font-smoothing: antialiased;
  }
  .fill-icon { font-variation-settings: 'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 24; }

  .glass-card {
    background: rgba(255,255,255,0.85);
    backdrop-filter: blur(16px);
    border: 1px solid rgba(255,255,255,0.4);
    box-shadow: 0 12px 40px 0 rgba(0,53,39,0.08);
  }
  .hero-gradient {
    background:
      radial-gradient(circle at 70% 30%, rgba(52,211,153,0.16) 0%, transparent 50%),
      radial-gradient(circle at 10% 90%, rgba(52,211,153,0.08) 0%, transparent 40%);
  }
  @keyframes floating {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-15px); }
  }
  .animate-floating { animation: floating 5s ease-in-out infinite; }
  .animate-floating-delay { animation: floating 5s ease-in-out infinite; animation-delay: 0.5s; }
  .animate-floating-delay2 { animation: floating 5s ease-in-out infinite; animation-delay: 1.5s; }
  .kishta-card {
    box-shadow: 0px 10px 25px -5px rgba(51,65,85,0.05);
    border: 1px solid #eef2f6;
  }
`;

const Icon = ({ name, className = "", fill = false }: { name: string; className?: string; fill?: boolean }) => (
  <span
    className={`material-symbols-outlined ${fill ? "fill-icon" : ""} ${className}`}
  >
    {name}
  </span>
);

export default function SajiloKishta() {
  const navigate = useNavigate();

  return (
    <>
      <style>{style}</style>
      <div className="bg-[#f8f9ff] text-[#0d1c2f] antialiased hero-gradient min-h-screen">
        <Header onLogin={() => navigate("/login")} onSignup={() => navigate("/register")} />
        <main>
          <HeroSection />
          <TrustedBrands />
          <FeaturesGrid />
          <MerchantSection />
          <HowItWorks />
          <CTASection />
        </main>
        <Footer />
      </div>
    </>
  );
}

function Header({ onLogin, onSignup }: { onLogin: () => void; onSignup: () => void }) {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-[#f8f9ff]/80 backdrop-blur-md">
      <nav className="flex justify-between items-center w-full px-16 py-4 max-w-[1280px] mx-auto">
        <div className="text-2xl font-semibold text-[#003527] flex items-center gap-2.5">
          <img
            src={sajiloLogo}
            alt="Sajilo Kishta"
            className="h-10 w-10 rounded-xl object-contain"
          />
          Sajilo Kishta
        </div>
        <div className="hidden md:flex items-center gap-8">
          {["Features", "How It Works", "For Business", "Contact"].map((item, i) => (
            <a
              key={item}
              href="#"
              className={`text-sm font-medium transition-colors duration-200 ${
                i === 1
                  ? "text-[#003527] border-b-2 border-[#003527] pb-1"
                  : "text-[#404944] hover:text-[#003527]"
              }`}
            >
              {item}
            </a>
          ))}
        </div>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onLogin}
            className="text-[#404944] hover:text-[#003527] text-sm font-medium transition-colors"
          >
            Login
          </button>
          <button
            type="button"
            onClick={onSignup}
            className="bg-[#064e3b] text-white px-6 py-2 rounded-full text-sm font-medium hover:bg-[#003527] transition-all active:scale-95"
          >
            Signup
          </button>
        </div>
      </nav>
    </header>
  );
}

function HeroSection() {
  return (
    <section className="pt-40 pb-32 overflow-hidden">
      <div className="max-w-[1280px] mx-auto px-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-center">
          <div className="lg:col-span-6 relative z-10">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#34D399]/15 text-[#34D399] text-xs font-bold mb-6">
              <Icon name="verified" className="text-[16px]" />
              Nepal's #1 Buy Now Pay Later Platform
            </span>
            <h1 className="text-5xl font-bold text-[#003527] mb-6 leading-[1.1] tracking-tight">
              Shop Now, <br />
              <span className="text-[#34D399]">Pay in Easy Instalments</span>
            </h1>
            <p className="text-lg text-[#404944] mb-10 max-w-lg leading-relaxed">
              Transform your shopping experience with Sajilo Kishta. Buy what
              you love today and split payments into simple, interest-free
              instalments.
            </p>
            <div className="flex flex-wrap gap-4 mb-10">
              <button className="bg-[#003527] text-white px-8 py-4 rounded-xl font-bold text-base hover:shadow-xl hover:shadow-[#003527]/10 transition-all active:scale-95">
                Get Started Free
              </button>
              <button className="border border-[#bfc9c3] text-[#003527] px-8 py-4 rounded-xl font-bold text-base hover:bg-white transition-all">
                Learn More
              </button>
            </div>
            <div className="flex gap-8">
              {["No Hidden Fees", "Instant Approval"].map((text) => (
                <div
                  key={text}
                  className="flex items-center gap-2 text-[#404944] text-sm font-medium"
                >
                  <Icon name="check_circle" fill className="text-[#34D399]" />
                  {text}
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 relative">
            <div className="relative w-full aspect-[4/3] max-w-[600px] mx-auto">
              <div className="absolute inset-0 rounded-[40px] overflow-hidden shadow-2xl">
                <img
                  alt="Premium Electronics"
                  className="w-full h-full object-cover"
                  src={previewImage}
                />
                <div className="absolute inset-0 bg-gradient-to-tr from-[#003527]/10 to-transparent" />
              </div>

              {/* Credit Card Float */}
              <div
                className="absolute -top-6 -right-4 glass-card p-6 rounded-3xl w-72 shadow-2xl animate-floating-delay"
              >
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#404944]/70 mb-1">
                      Total Credit Line
                    </p>
                    <p className="text-2xl font-bold text-[#003527]">
                      Rs. 50,000
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-[#34D399]/10 flex items-center justify-center text-[#34D399]">
                    <Icon name="account_balance_wallet" className="text-[20px]" />
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="h-1.5 w-full bg-[#e6eeff] rounded-full overflow-hidden">
                    <div className="h-full bg-[#34D399] w-3/4 rounded-full" />
                  </div>
                  <div className="flex justify-between text-[10px] font-bold uppercase tracking-wider text-[#404944]">
                    <span>Used: Rs. 12k</span>
                    <span>Available: Rs. 38k</span>
                  </div>
                </div>
              </div>

              {/* Payment Calculator Float */}
              <div className="absolute -bottom-10 -left-6 glass-card p-6 rounded-3xl w-64 shadow-2xl animate-floating">
                <p className="text-xs font-bold text-[#003527] mb-4">
                  Payment Calculator
                </p>
                <div className="space-y-2 mb-4">
                  <div className="p-3 rounded-xl bg-[#34D399]/8 border border-[#34D399]/25 flex justify-between items-center">
                    <div>
                      <span className="block text-[12px] font-bold text-[#003527]">
                        3 Months
                      </span>
                      <span className="text-[10px] text-[#404944]">
                        Rs. 8,333/mo
                      </span>
                    </div>
                    <span className="text-[11px] font-bold text-[#34D399] bg-white px-2 py-0.5 rounded">
                      0% Int.
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-white/50 flex justify-between items-center opacity-60">
                    <div>
                      <span className="block text-[12px] font-semibold">
                        6 Months
                      </span>
                      <span className="text-[10px]">Rs. 4,166/mo</span>
                    </div>
                    <span className="text-[11px] font-bold opacity-40">
                      2% Int.
                    </span>
                  </div>
                </div>
                <button className="w-full bg-[#003527] text-white py-3 rounded-xl text-[12px] font-bold hover:bg-[#34D399] transition-colors">
                  Select Plan
                </button>
              </div>

              {/* Secure Merchant Badge */}
              <div className="absolute top-1/2 -right-12 glass-card py-3 px-4 rounded-2xl shadow-xl flex items-center gap-3 animate-floating-delay2">
                <div className="w-8 h-8 rounded-full bg-[#34D399] flex items-center justify-center text-white">
                  <Icon name="verified" className="text-[18px]" />
                </div>
                <span className="text-[12px] font-bold text-[#003527]">
                  Secure Merchant
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function TrustedBrands() {
  return (
    <section className="max-w-[1280px] mx-auto px-16 py-12 border-y border-[#bfc9c3]/30">
      <div className="flex flex-col md:flex-row items-center justify-between gap-8">
        <p className="text-sm font-bold text-[#003527]/60 uppercase tracking-widest">
          Trusted by over 500+ Top Brands
        </p>
        <div className="flex flex-wrap justify-center gap-10 opacity-30 grayscale hover:grayscale-0 transition-all duration-500">
          {["SAMSUNG", "APPLE", "DELL", "SONY", "MI"].map((brand) => (
            <span key={brand} className="font-black text-xl tracking-tighter">
              {brand}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

function FeaturesGrid() {
  const features = [
    {
      icon: "bolt",
      bg: "bg-[#006c49]/10",
      text: "text-[#006c49]",
      hoverBg: "group-hover:bg-[#006c49]",
      title: "Instant Approval",
      desc: "Paperless verification process that takes less than 3 minutes. Just your Nagarikta and a selfie for instant credit.",
    },
    {
      icon: "shield_check",
      bg: "bg-[#003527]/5",
      text: "text-[#003527]",
      hoverBg: "group-hover:bg-[#003527]",
      title: "Bank-Grade Security",
      desc: "Your data is protected with 256-bit encryption and multi-factor authentication for every transaction.",
    },
    {
      icon: "payments",
      bg: "bg-[#006c49]/10",
      text: "text-[#006c49]",
      hoverBg: "group-hover:bg-[#006c49]",
      title: "Zero Hidden Fees",
      desc: "What you see is what you pay. No surprise charges, documentation fees, or hidden costs ever.",
    },
  ];

  return (
    <section className="py-32 bg-[#eff4ff]/30">
      <div className="max-w-[1280px] mx-auto px-16">
        <div className="text-center mb-20">
          <h2 className="text-[32px] font-bold text-[#003527] mb-4">
            Why Choose Sajilo Kishta?
          </h2>
          <p className="text-base text-[#404944] max-w-2xl mx-auto">
            Experience the future of shopping with flexible payment options
            designed for the modern lifestyle in Nepal.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {features.map((f) => (
            <div
              key={f.title}
              className="bg-white p-10 rounded-[32px] kishta-card hover:-translate-y-2 transition-all group"
            >
              <div
                className={`w-14 h-14 rounded-2xl ${f.bg} flex items-center justify-center ${f.text} mb-8 ${f.hoverBg} group-hover:text-white transition-all`}
              >
                <Icon name={f.icon} fill className="text-[28px]" />
              </div>
              <h3 className="text-2xl font-bold text-[#003527] mb-4">
                {f.title}
              </h3>
              <p className="text-base text-[#404944] leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function MerchantSection() {
  return (
    <section className="max-w-[1280px] mx-auto px-16 py-24">
      <div className="relative w-full min-h-[450px] rounded-[48px] overflow-hidden group shadow-2xl bg-[#003527]">
        <div className="absolute inset-0 bg-gradient-to-br from-[#003527] via-[#064e3b] to-[#006c49] opacity-90" />
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full blur-3xl -mr-20 -mt-20" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-[#006c49]/20 rounded-full blur-2xl -ml-10 -mb-10" />
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center h-full p-12 lg:p-20">
          <div className="text-white">
            <span className="inline-block px-4 py-1.5 rounded-full bg-white/10 text-white text-xs font-bold mb-6 backdrop-blur-md">
              For Businesses
            </span>
            <h2 className="text-[48px] font-bold mb-6 leading-tight">
              Manage Your Business Like a Pro
            </h2>
            <p className="text-lg opacity-80 mb-10 max-w-lg">
              Offer installment options to your customers and see your sales
              grow by up to 30%. Easy API integration for any e-commerce
              platform or physical store.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <button className="bg-[#006c49] text-white px-8 py-4 rounded-xl font-bold text-base hover:bg-white hover:text-[#003527] transition-all shadow-lg shadow-black/20">
                Become a Partner Merchant
              </button>
              <button className="border border-white/30 text-white px-8 py-4 rounded-xl font-bold text-base hover:bg-white/10 transition-all backdrop-blur-sm">
                View Documentation
              </button>
            </div>
          </div>
          <div className="hidden lg:block relative">
            <div className="glass-card bg-white/10 border-white/20 p-8 rounded-[32px] shadow-2xl backdrop-blur-2xl">
              <div className="flex justify-between items-center mb-8 border-b border-white/10 pb-6">
                <span className="text-white font-bold">Store Performance</span>
                <span className="text-[#6cf8bb] font-bold">+40% Growth</span>
              </div>
              <div className="flex items-end gap-3 h-40 mb-8">
                {[
                  "h-[40%] bg-white/10",
                  "h-[60%] bg-white/10",
                  "h-[35%] bg-white/20",
                  "h-[90%] bg-[#6cf8bb]",
                  "h-[70%] bg-white/30",
                  "h-[50%] bg-white/20",
                ].map((cls, i) => (
                  <div key={i} className={`w-full ${cls} rounded-lg`} />
                ))}
              </div>
              <div className="grid grid-cols-2 gap-6">
                {[
                  { label: "Total Orders", value: "847" },
                  { label: "New Customers", value: "234" },
                ].map((stat) => (
                  <div key={stat.label} className="p-4 rounded-2xl bg-white/5">
                    <p className="text-white/60 text-[10px] uppercase font-bold mb-1">
                      {stat.label}
                    </p>
                    <p className="text-white text-xl font-bold">{stat.value}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    {
      icon: "person_check",
      step: "1",
      title: "Instant Credit Check",
      desc: "Complete your KYC in minutes and get your credit limit approved instantly.",
    },
    {
      icon: "shopping_bag",
      step: "2",
      title: "Shop Your Favorites",
      desc: "Choose from 500+ partner stores and select Sajilo Kishta at checkout.",
    },
    {
      icon: "event_repeat",
      step: "3",
      title: "Pay in Easy Instalments",
      desc: "Split your payment into 3, 6, or 12 monthly interest-free instalments.",
    },
  ];

  return (
    <section className="py-32 overflow-hidden">
      <div className="max-w-[1280px] mx-auto px-16">
        <div className="text-center mb-20">
          <span className="text-[#006c49] font-bold text-xs uppercase tracking-widest block mb-4">
            Step-by-Step Guide
          </span>
          <h2 className="text-[32px] font-bold text-[#003527] mb-4">
            Three Simple Steps to Get Started
          </h2>
          <p className="text-base text-[#404944] max-w-xl mx-auto">
            Getting your favorite products has never been this easy. Follow
            these steps and start shopping today.
          </p>
        </div>
        <div className="relative">
          <div className="hidden md:block absolute top-24 left-1/4 right-1/4 h-[2px] bg-gradient-to-r from-transparent via-[#bfc9c3]/30 to-transparent -z-10" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            {steps.map((s) => (
              <div
                key={s.step}
                className="flex flex-col items-center text-center group"
              >
                <div className="w-20 h-20 rounded-full glass-card flex items-center justify-center text-[#006c49] mb-8 border-2 border-[#006c49]/20 relative group-hover:scale-110 transition-transform">
                  <Icon name={s.icon} fill className="text-3xl" />
                  <div className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-[#003527] text-white text-xs font-bold flex items-center justify-center border-4 border-[#f8f9ff]">
                    {s.step}
                  </div>
                </div>
                <h3 className="text-2xl font-bold text-[#003527] mb-4">
                  {s.title}
                </h3>
                <p className="text-base text-[#404944] leading-relaxed">
                  {s.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function CTASection() {
  return (
    <section className="pb-32 px-16 max-w-[1280px] mx-auto">
      <div className="bg-[#064e3b] rounded-[40px] p-12 md:p-24 text-center relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-64 h-64 bg-[#006c49]/10 rounded-full blur-3xl -mr-20 -mt-20" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full blur-2xl -ml-10 -mb-10" />
        <div className="relative z-10">
          <h2 className="text-[48px] font-bold text-white mb-6">
            Ready to Start Shopping Smarter?
          </h2>
          <p className="text-lg text-white/80 mb-12 max-w-2xl mx-auto">
            Join 50,000+ happy customers and experience the easiest way to shop
            in Nepal.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <button className="bg-[#006c49] text-white px-10 py-5 rounded-2xl font-bold text-base hover:bg-white hover:text-[#003527] transition-all shadow-xl shadow-black/20 min-w-[200px]">
              Get Started Free
            </button>
            <button className="border-2 border-white/30 text-white px-10 py-5 rounded-2xl font-bold text-base hover:bg-white/10 transition-all backdrop-blur-sm min-w-[200px]">
              Contact Sales
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="bg-[#e6eeff] border-t border-[#bfc9c3]">
      <div className="w-full py-12 px-16 max-w-[1280px] mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start gap-12 mb-16">
          <div className="max-w-xs">
            <div className="text-xl font-bold text-[#003527] flex items-center gap-2 mb-6">
              <Icon name="payments" fill className="text-[#34D399]" />
              Sajilo Kishta
            </div>
            <p className="text-[#404944] text-base leading-relaxed">
              Making premium living accessible for every Nepali with flexible,
              zero-interest payment plans.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-12">
            {[
              {
                heading: "Company",
                links: ["About Us", "Careers", "Press Kit"],
              },
              {
                heading: "Legal",
                links: ["Privacy Policy", "Terms of Service", "Cookie Policy"],
              },
              {
                heading: "Support",
                links: ["Help Center", "Merchant FAQ", "Contact Us"],
              },
            ].map((col) => (
              <div key={col.heading} className="space-y-4">
                <p className="font-bold text-[#003527]">{col.heading}</p>
                {col.links.map((link) => (
                  <a
                    key={link}
                    href="#"
                    className="block text-[#404944] hover:text-[#006c49] text-sm"
                  >
                    {link}
                  </a>
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="pt-8 border-t border-[#bfc9c3] flex flex-col md:flex-row justify-between items-center gap-6">
          <p className="text-xs text-[#404944]">
            © 2024 Sajilo Kishta. All rights reserved.
          </p>
          <div className="flex gap-4">
            {["public", "chat"].map((icon) => (
              <a
                key={icon}
                href="#"
                className="w-10 h-10 rounded-full border border-[#bfc9c3] flex items-center justify-center text-[#404944] hover:bg-[#003527] hover:text-white transition-all"
              >
                <Icon name={icon} />
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}