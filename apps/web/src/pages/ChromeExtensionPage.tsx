import React from 'react';
import { useNavigate } from 'react-router';
import {
  MdExtension,
  MdCheckCircle,
  MdOutlineShield,
  MdFlashOn,
} from 'react-icons/md';

export function ChromeExtensionPage() {
  const navigate = useNavigate();

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-[#131314]">
      {/* Top Header Bar */}
      <header className="h-[52px] min-h-[52px] border-b border-[#1E1F20] px-4 sm:px-6 flex items-center justify-between shrink-0 select-none bg-[#131314] z-10">
        <div className="flex items-center gap-2">
          <MdExtension size={19} className="text-[#8AB4F8]" />
          <h2 className="text-sm font-medium text-[#E3E3E3]">Chrome Extension (MV3)</h2>
        </div>
      </header>

      {/* Main Body */}
      <div className="flex-1 overflow-y-auto p-5 sm:p-8 lg:p-10 space-y-8">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="border-b border-[#1E1F20] pb-6 space-y-2.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-[#4285F4]/15 border border-[#4285F4]/25 text-[#8AB4F8]">
              <MdExtension size={14} />
              <span>Manifest V3 Side Panel</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#E3E3E3]">
              Verdict Companion Extension
            </h1>
            <p className="text-sm text-[#C4C7C5] max-w-2xl leading-relaxed">
              Audit seller claims, fake reviews, and hidden materials live while browsing Amazon, Etsy, or brand storefronts with the Verdict Chrome Side Panel.
            </p>
          </div>

          {/* Feature Highlights Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            <div className="p-5 sm:p-6 rounded-3xl bg-[#1E1F20] border border-[#282A2C] space-y-3 shadow-sm">
              <div className="w-10 h-10 rounded-2xl bg-[#131314] border border-[#282A2C] flex items-center justify-center text-[#8AB4F8]">
                <MdOutlineShield size={22} />
              </div>
              <h3 className="font-semibold text-sm text-[#E3E3E3]">
                Live Claim Verification
              </h3>
              <p className="text-xs text-[#8E918F] leading-relaxed">
                Extracts JSON-LD specs, material disclosures, and return policies right in the DOM before you checkout.
              </p>
            </div>

            <div className="p-5 sm:p-6 rounded-3xl bg-[#1E1F20] border border-[#282A2C] space-y-3 shadow-sm">
              <div className="w-10 h-10 rounded-2xl bg-[#131314] border border-[#282A2C] flex items-center justify-center text-[#34A853]">
                <MdFlashOn size={22} />
              </div>
              <h3 className="font-semibold text-sm text-[#E3E3E3]">
                On-Device Gemini Nano
              </h3>
              <p className="text-xs text-[#8E918F] leading-relaxed">
                Audits claims with zero server latency using Chrome W3C Prompt API built directly into your browser.
              </p>
            </div>

            <div className="p-5 sm:p-6 rounded-3xl bg-[#1E1F20] border border-[#282A2C] space-y-3 shadow-sm">
              <div className="w-10 h-10 rounded-2xl bg-[#131314] border border-[#282A2C] flex items-center justify-center text-[#9B72CB]">
                <MdCheckCircle size={22} />
              </div>
              <h3 className="font-semibold text-sm text-[#E3E3E3]">
                Context-Menu Search
              </h3>
              <p className="text-xs text-[#8E918F] leading-relaxed">
                Right-click any product photo across the web to launch instant reverse visual verification.
              </p>
            </div>
          </div>

          {/* Installation Instructions Card */}
          <div className="p-6 sm:p-8 rounded-3xl bg-[#1E1F20] border border-[#282A2C] space-y-5 shadow-sm">
            <h3 className="text-base font-semibold text-[#E3E3E3]">
              Developer Installation Guide
            </h3>
            <div className="space-y-4 text-xs sm:text-sm text-[#C4C7C5]">
              <div className="flex items-start gap-3.5">
                <span className="w-6 h-6 rounded-full bg-[#131314] border border-[#282A2C] flex items-center justify-center font-bold text-xs text-[#8AB4F8] shrink-0 mt-0.5">
                  1
                </span>
                <div className="space-y-1">
                  <p className="font-medium text-[#E3E3E3]">
                    Open Chrome Extensions Manager
                  </p>
                  <p className="text-xs text-[#8E918F]">
                    Navigate to <code className="px-2 py-0.5 rounded-md bg-[#131314] border border-[#282A2C] text-[#8AB4F8] font-mono">chrome://extensions</code> and toggle Developer mode on (top right).
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <span className="w-6 h-6 rounded-full bg-[#131314] border border-[#282A2C] flex items-center justify-center font-bold text-xs text-[#8AB4F8] shrink-0 mt-0.5">
                  2
                </span>
                <div className="space-y-1">
                  <p className="font-medium text-[#E3E3E3]">
                    Load Unpacked Extension
                  </p>
                  <p className="text-xs text-[#8E918F]">
                    Click &ldquo;Load unpacked&rdquo; and select the build directory: <code className="px-2 py-0.5 rounded-md bg-[#131314] border border-[#282A2C] text-[#8AB4F8] font-mono">apps/extension/dist</code>.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <span className="w-6 h-6 rounded-full bg-[#131314] border border-[#282A2C] flex items-center justify-center font-bold text-xs text-[#8AB4F8] shrink-0 mt-0.5">
                  3
                </span>
                <div className="space-y-1">
                  <p className="font-medium text-[#E3E3E3]">
                    Open Side Panel
                  </p>
                  <p className="text-xs text-[#8E918F]">
                    Pin the Verdict icon in your extensions toolbar and click it to open the verification sidepanel on any shopping page.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
