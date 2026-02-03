import React from 'react';
import { useNavigate } from 'react-router-dom';

const Terms = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#0f0f1a] text-white p-6 md:p-12">
      <div className="max-w-3xl mx-auto bg-[#1a1a2e] border border-white/10 rounded-[2rem] p-8 shadow-2xl">
        
        {/* HEADER */}
        <div className="flex items-center gap-4 mb-8">
          <button 
            onClick={() => navigate(-1)} 
            className="p-2 bg-white/5 rounded-full hover:bg-white/10 transition-all text-gray-400"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
            </svg>
          </button>
          <h1 className="text-2xl font-black italic tracking-tighter uppercase">Terms of Service</h1>
        </div>

        {/* CONTENT */}
        <div className="space-y-6 text-gray-300 text-sm leading-relaxed overflow-y-auto max-h-[70vh] pr-4 custom-scrollbar">
          <section>
            <h2 className="text-white font-bold text-lg mb-2 uppercase tracking-wide">1. Acceptance of Terms</h2>
            <p>By creating an account on PuConnect, you agree to follow these rules. If you do not agree, please do not use the platform.</p>
          </section>

          <section>
            <h2 className="text-white font-bold text-lg mb-2 uppercase tracking-wide">2. User Conduct</h2>
            <p>You are responsible for what you post. Harassment, hate speech, or sharing illegal content will result in an immediate ban from the platform.</p>
          </section>

          <section>
            <h2 className="text-white font-bold text-lg mb-2 uppercase tracking-wide">3. Content Ownership</h2>
            <p>You own the text and photos you post. However, by posting on PuConnect, you grant us a license to display that content to other users on the platform.</p>
          </section>

          <section>
            <h2 className="text-white font-bold text-lg mb-2 uppercase tracking-wide">4. Account Security</h2>
            <p>You are responsible for keeping your password safe. We are not liable for any loss resulting from unauthorized access to your account.</p>
          </section>

          <section>
            <h2 className="text-white font-bold text-lg mb-2 uppercase tracking-wide">5. Termination</h2>
            <p>We (the Admin) reserve the right to delete any post or ban any user at our discretion to maintain the safety of the PuConnect community.</p>
          </section>

          <div className="pt-6 border-t border-white/5 text-center text-gray-500 italic">
            Last Updated: February 2026
          </div>
        </div>
      </div>
    </div>
  );
};

export default Terms;