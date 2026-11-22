import React, { useState } from 'react';
import {
  MdCheckCircle,
  MdWarning,
  MdCancel,
  MdBookmarkAdd,
  MdBookmarkAdded,
  MdLaunch,
  MdCompareArrows,
  MdExpandMore,
  MdExpandLess,
  MdBookmark,
  MdOpenInNew,
} from 'react-icons/md';
import { VerdictBadge } from './VerdictBadge';
import type { ProductVerdict } from '@verdict/core';

interface VerdictCardProps {
  verdict: ProductVerdict;
  onSaveToBoard?: (verdict: ProductVerdict) => void;
  onCompare?: (verdict: ProductVerdict) => void;
  isSaved?: boolean;
  isCompared?: boolean;
  className?: string;
}

export function VerdictCard({
  verdict,
  onSaveToBoard,
  onCompare,
  isSaved = false,
  isCompared = false,
  className = '',
}: VerdictCardProps) {
  const [showBreakdown, setShowBreakdown] = useState(false);
  const { listing, claims, reviewSummary, trustScore, totalCost, overBudget, rationale } = verdict;
  const trustColor =
    trustScore.score >= 80
      ? 'var(--v-green)'
      : trustScore.score >= 60
      ? 'var(--v-yellow)'
      : 'var(--v-red)';

  return (
    <article className={`overflow-hidden rounded-[18px] border border-[#282A2C] bg-[#1E1F20] ${className}`}>
      <div className="px-4 py-4 sm:px-5 sm:py-5">
        <div className="flex items-start gap-3.5">
          <div className="relative w-[68px] h-[68px] shrink-0 overflow-hidden rounded-xl border border-[#282A2C] bg-[#131314]">
            <img src={listing.imageUrl} alt={listing.title} className="h-full w-full object-cover" loading="lazy" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex items-center gap-2 text-xs">
              <a href={listing.url} target="_blank" rel="noopener noreferrer" className="text-[#4285F4] hover:underline">
                {listing.seller}
              </a>
              <span className="text-[#8E918F]">•</span>
              <span className="truncate text-[#C4C7C5]">{listing.sellerDomain}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <a
                href={listing.url}
                target="_blank"
                rel="noopener noreferrer"
                className="line-clamp-2 text-[15px] font-semibold leading-snug text-[#E3E3E3] hover:text-[#8AB4F8] sm:text-base"
              >
                {listing.title}
              </a>
              <VerdictBadge verdict={verdict.verdict} className="shrink-0" />
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#C4C7C5] sm:text-[13px]">{rationale}</p>
            {overBudget && (
              <span className="mt-2 inline-flex rounded-full bg-[#FBBC04]/10 px-2 py-0.5 text-[10px] font-semibold text-[#FBBC04]">
                Over budget
              </span>
            )}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px] text-[#8E918F] sm:text-xs">
          <span>Item: <b className="text-[#C4C7C5]">${listing.price.toFixed(2)} {listing.currency}</b></span>
          <span>Shipping: <b className="text-[#C4C7C5]">{listing.shipping}</b></span>
          <span>Total: <b className="text-[#E3E3E3]">${totalCost.toFixed(2)}</b></span>
          <span>Returns: <b className="text-[#C4C7C5]">{listing.returnPolicy}</b></span>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3">
          <span className="text-xs font-semibold text-[#C4C7C5]">Claim vs. Evidence Check</span>
          <span className="text-xs text-[#8E918F]">Fit {trustScore.score}%</span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3 pb-1 text-[11px] text-[#8E918F] sm:grid-cols-4">
          <span>Requirement</span>
          <span>Listing Claim</span>
          <span className="hidden sm:block">Evidence Found</span>
          <span className="hidden text-right sm:block">Source</span>
        </div>

        <div className="border-t border-[#282A2C]">
          {claims.slice(0, 4).map((claim, idx) => (
            <div key={idx} className="grid grid-cols-1 gap-2 border-b border-[#282A2C] py-3 text-xs sm:grid-cols-4 sm:gap-3">
              <div className="flex items-center gap-2 font-medium text-[#E3E3E3]">
                {claim.status === 'pass' ? (
                  <MdCheckCircle size={16} className="shrink-0 text-[#34A853]" />
                ) : claim.status === 'warning' ? (
                  <MdWarning size={16} className="shrink-0 text-[#FBBC04]" />
                ) : (
                  <MdCancel size={16} className="shrink-0 text-[#EA4335]" />
                )}
                <span>{claim.requirement}</span>
              </div>
              <span className="text-[#C4C7C5]">{claim.claim}</span>
              <span className="text-[#C4C7C5]">{claim.evidence}</span>
              <div className="sm:text-right">
                {claim.sourceUrl ? (
                  <a href={claim.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#8AB4F8]">
                    Source <MdLaunch size={11} />
                  </a>
                ) : (
                  <span className="text-[#8E918F]">Verified</span>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <div className="h-2 w-2 shrink-0 rounded-sm bg-[#4285F4]" />
            <span className="text-xs text-[#C4C7C5]">Trust score</span>
            <b className="text-xs" style={{ color: trustColor }}>{trustScore.score}/100</b>
            <div className="hidden h-1.5 w-32 overflow-hidden rounded-full bg-[#282A2C] sm:block">
              <div className="h-full rounded-full" style={{ width: `${trustScore.score}%`, backgroundColor: trustColor }} />
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowBreakdown(!showBreakdown)}
            className="inline-flex items-center gap-1 text-xs text-[#C4C7C5] hover:text-white"
          >
            {showBreakdown ? 'Hide review breakdown' : 'Review breakdown'}
            {showBreakdown ? <MdExpandLess size={15} /> : <MdExpandMore size={15} />}
          </button>
        </div>

        {showBreakdown && (
          <div className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
            <div className="space-y-1.5">
              <div className="font-semibold text-[#34A853]">Top positives</div>
              {reviewSummary.topPros.slice(0, 3).map((item, i) => <p key={i} className="text-[#C4C7C5]">• {item}</p>)}
            </div>
            <div className="space-y-1.5">
              <div className="font-semibold text-[#FBBC04]">Top cautions</div>
              {reviewSummary.topCons.slice(0, 3).map((item, i) => <p key={i} className="text-[#C4C7C5]">• {item}</p>)}
            </div>
            <div className="space-y-1.5">
              <div className="font-semibold text-[#EA4335]">Recurring complaints</div>
              {(reviewSummary.recurringComplaints.length ? reviewSummary.recurringComplaints : ['No recurring defect reports']).slice(0, 3).map((item, i) => <p key={i} className="text-[#C4C7C5]">• {item}</p>)}
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-[#282A2C] bg-[#1A1A1C] px-4 py-3 text-xs sm:px-5">
        <div className="flex items-center gap-2">
          {onSaveToBoard && (
            <button
              type="button"
              onClick={() => onSaveToBoard(verdict)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 font-medium transition-colors ${
                isSaved ? 'bg-[#34A853] text-white' : 'bg-[#282A2C] text-[#C4C7C5] hover:text-white'
              }`}
            >
              {isSaved ? <MdBookmarkAdded size={16} /> : <MdBookmark size={16} />}
              {isSaved ? 'Saved to board' : 'Save to board'}
            </button>
          )}
          <a href={listing.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[#C4C7C5] hover:text-white">
            Open listing <MdOpenInNew size={14} />
          </a>
        </div>
        {onCompare && (
          <button
            type="button"
            onClick={() => onCompare(verdict)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 font-medium ${
              isCompared ? 'bg-[#4285F4] text-white' : 'text-[#C4C7C5] hover:bg-[#282A2C] hover:text-white'
            }`}
          >
            <MdCompareArrows size={16} />
            <span className="hidden sm:inline">{isCompared ? 'Comparing' : 'Compare'}</span>
          </button>
        )}
      </div>
    </article>
  );
}
