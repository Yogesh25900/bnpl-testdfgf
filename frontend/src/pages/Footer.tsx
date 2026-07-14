import Logo from './Logo';
import { 
  Mail,
  Phone,
  MapPin
} from 'lucide-react';

import { 
  FaFacebook,
  FaInstagram,
  FaLinkedin,
  FaXTwitter
} from "react-icons/fa6";
export default function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Company Info */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <svg width="36" height="36" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect width="40" height="40" rx="8" fill="#10B981"/>
                <path d="M12 20C12 15.5817 15.5817 12 20 12C24.4183 12 28 15.5817 28 20C28 24.4183 24.4183 28 20 28" stroke="white" strokeWidth="2.5" strokeLinecap="round"/>
                <circle cx="20" cy="20" r="3" fill="white"/>
                <path d="M15 25L12 28L15 31" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <line x1="12" y1="28" x2="20" y2="28" stroke="white" strokeWidth="2" strokeLinecap="round"/>
              </svg>
              <div className="flex flex-col">
                <span className="font-bold text-lg text-white leading-none">Sajilo Kishta</span>
                <span className="text-xs text-gray-400">Easy Instalments</span>
              </div>
            </div>
            <p className="text-sm text-gray-400">
              Nepal's easiest way to buy now and pay later. Shop your favorite products with simple instalments.
            </p>
            <div className="flex space-x-4">
              <a href="#" className="hover:text-green-500 transition-colors">
                <FaFacebook  size={20} />
              </a>
              <a href="#" className="hover:text-green-500 transition-colors">
                <FaXTwitter  size={20} />
              </a>
              <a href="#" className="hover:text-green-500 transition-colors">
                <FaLinkedin  size={20} />
              </a>
              <a href="#" className="hover:text-green-500 transition-colors">
                <FaInstagram  size={20} />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-white font-semibold mb-4">Quick Links</h3>
            <ul className="space-y-2 text-sm">
              <li><a href="#" className="hover:text-green-500 transition-colors">About Us</a></li>
              <li><a href="#" className="hover:text-green-500 transition-colors">How It Works</a></li>
              <li><a href="#" className="hover:text-green-500 transition-colors">Features</a></li>
              <li><a href="#" className="hover:text-green-500 transition-colors">Pricing</a></li>
              <li><a href="#" className="hover:text-green-500 transition-colors">FAQs</a></li>
            </ul>
          </div>

          {/* For Business */}
          <div>
            <h3 className="text-white font-semibold mb-4">For Business</h3>
            <ul className="space-y-2 text-sm">
              <li><a href="#" className="hover:text-green-500 transition-colors">Merchant Partners</a></li>
              <li><a href="#" className="hover:text-green-500 transition-colors">Business Solutions</a></li>
              <li><a href="#" className="hover:text-green-500 transition-colors">Integration</a></li>
              <li><a href="#" className="hover:text-green-500 transition-colors">Case Studies</a></li>
              <li><a href="#" className="hover:text-green-500 transition-colors">Partner with Us</a></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-white font-semibold mb-4">Contact Us</h3>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2">
                <MapPin size={18} className="mt-0.5 flex-shrink-0" />
                <span>Kathmandu, Nepal</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone size={18} className="flex-shrink-0" />
                <span>+977 1234567890</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail size={18} className="flex-shrink-0" />
                <span>support@sajilokishta.com</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-8 border-t border-gray-800">
          <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
            <p className="text-sm text-gray-400">
              © 2026 Sajilo Kishta. All rights reserved.
            </p>
            <div className="flex space-x-6 text-sm">
              <a href="#" className="hover:text-green-500 transition-colors">Privacy Policy</a>
              <a href="#" className="hover:text-green-500 transition-colors">Terms of Service</a>
              <a href="#" className="hover:text-green-500 transition-colors">Cookie Policy</a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
