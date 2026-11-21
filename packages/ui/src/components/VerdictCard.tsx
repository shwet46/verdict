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
  MdThumbUp,
  MdThumbDown,
  MdReportProblem,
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
  className,
}: VerdictCardProps) {
  const [showDetails, setShowDetails] = useState(false);
  const [showReviews, setShowReviews] = useState(false);

  const { listing, claims, reviewSummary, trustScore, totalCost, overBudget, rationale } = verdict;

  const trustColor =
    trustScore.score >= 80
      ? 'var(--v-green)'
      : trustScore.score >= 60
      ? 'var(--v-yellow)'
      : 'var(--v-red)';

  return (
    <div
      className={`rounded-2xl border border-[var(--v-outline)]25 overflow-hidden transition-all duration-200 hover:border-[var(--v-outline)]40 shadow-sm ${className || ''}`}
      style={{ backgroundColor: 'var(--v-surface)' }}
    >
      {/* Top Header: Image + Basic Info + Verdict Badge */}
      <div className="p-4 sm:p-5 flex flex-col sm:flex-row gap-4">
        {/* Product Image */}
        <div className="relative shrink-0 w-full sm:w-36 h-36 rounded-xl overflow-hidden bg-[var(--v-surface-high)] border border-[var(--v-outline)]15">
          <img
            src={listing.imageUrl}
            alt={listing.title}
            className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
          {overBudget && (
            <span
              className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-semibold text-white shadow"
              style={{ backgroundColor: 'var(--v-yellow)' }}
            >
              Over budget
            </span>
          )}
        </div>

        {/* Info Column */}
        <div className="flex-1 min-w-0 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-2 mb-1.5">
              <a
                href={listing.url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-base text-[var(--v-text-primary)] hover:text-[var(--v-blue)] transition-colors line-clamp-2"
              >
                {listing.title}
              </a>
              <VerdictBadge verdict={verdict.verdict} className="shrink-0" />
            </div>

            {/* Seller & Pricing Info */}
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--v-text-secondary)] mb-2">
              <a
                href={listing.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium hover:text-[var(--v-blue)]"
              >
                <span>{listing.seller}</span>
                <span className="text-[var(--v-text-muted)]">({listing.sellerDomain})</span>
                <MdLaunch size={11} className="opacity-70" />
              </a>
              <span className="text-[var(--v-text-muted)]">•</span>
              <span className="font-bold text-sm text-[var(--v-text-primary)]">
                ${listing.price.toFixed(2)} {listing.currency}
              </span>
              <span className="text-[var(--v-text-muted)]">•</span>
              <span>{listing.shipping}</span>
            </div>

            {/* 1-Sentence Adjudication Rationale */}
            <p className="text-xs text-[var(--v-text-secondary)] leading-relaxed italic border-l-2 border-[var(--v-blue)] pl-2.5 py-0.5 mb-2">
              &ldquo;{rationale}&rdquo;
            </p>
          </div>

          {/* Quick Metrics Bar: Calculated Total + Trust Score Progress */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--v-outline)]15">
            <div className="text-xs">
              <span className="text-[var(--v-text-muted)]">Total Cost: </span>
              <span className="font-semibold text-[var(--v-text-primary)]">
                ${totalCost.toFixed(2)}
              </span>
              <span className="text-[10px] text-[var(--v-text-muted)] ml-1">({listing.returnPolicy})</span>
            </div>

            {/* Trust Score Progress */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-[var(--v-text-muted)]">Trust Score:</span>
              <div className="w-20 h-2 rounded-full bg-[var(--v-surface-highest)] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${trustScore.score}%`, backgroundColor: trustColor }}
                />
              </div>
              <span className="text-xs font-bold" style={{ color: trustColor }}>
                {trustScore.score}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="px-4 py-2.5 bg-[var(--v-surface-high)] flex items-center justify-between gap-2 text-xs border-t border-[var(--v-outline)]15">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowDetails(!showDetails)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-[var(--v-surface-highest)] text-[var(--v-text-secondary)] hover:text-[var(--v-text-primary)] transition-colors font-medium"
          >
            <span>Claims Check ({claims.length})</span>
            {showDetails ? <MdExpandLess size={16} /> : <MdExpandMore size={16} />}
          </button>

          <button
            type="button"
            onClick={() => setShowReviews(!showReviews)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-[var(--v-surface-highest)] text-[var(--v-text-secondary)] hover:text-[var(--v-text-primary)] transition-colors font-medium"
          >
            <span>Reviews ({reviewSummary.sampleSize})</span>
            {showReviews ? <MdExpandLess size={16} /> : <MdExpandMore size={16} />}
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {onCompare && (
            <button
              type="button"
              onClick={() => onCompare(verdict)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                isCompared
                  ? 'bg-[var(--v-blue)] text-white'
                  : 'hover:bg-[var(--v-surface-highest)] text-[var(--v-text-secondary)] hover:text-[var(--v-text-primary)]'
              }`}
              title="Compare with other products"
            >
              <MdCompareArrows size={16} />
              <span className="hidden sm:inline">Compare</span>
            </button>
          )}

          {onSaveToBoard && (
            <button
              type="button"
              onClick={() => onSaveToBoard(verdict)}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                isSaved
                  ? 'bg-[var(--v-green)] text-white'
                  : 'bg-[var(--v-surface-highest)] hover:bg-[var(--v-blue)] text-[var(--v-text-primary)] hover:text-white'
              }`}
              title={isSaved ? 'Saved to board' : 'Save to board'}
            >
              {isSaved ? <MdBookmarkAdded size={15} /> : <MdBookmarkAdd size={15} />}
              <span>{isSaved ? 'Saved' : 'Save'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Expandable Section 1: Claim-vs-Evidence Table */}
      {showDetails && (
        <div className="p-4 border-t border-[var(--v-outline)]15 bg-[var(--v-surface)] space-y-3">
          <div className="text-xs font-semibold text-[var(--v-text-muted)] uppercase tracking-wider">
            Requirement Claims vs. Verified Evidence
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--v-outline)]20 text-[var(--v-text-muted)]">
                  <th className="pb-2 font-medium w-8">Status</th>
                  <th className="pb-2 font-medium">Requirement</th>
                  <th className="pb-2 font-medium">Seller Claim</th>
                  <th className="pb-2 font-medium">Verified Evidence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--v-outline)]15">
                {claims.map((claim, idx) => {
                  return (
                    <tr key={idx} className="hover:bg-[var(--v-surface-high)] transition-colors">
                      <td className="py-2.5 pr-2 align-top">
                        {claim.status === 'pass' && (
                          <MdCheckCircle size={16} className="text-[var(--v-green)]" title="Verified Pass" />
                        )}
                        {claim.status === 'warning' && (
                          <MdWarning size={16} className="text-[var(--v-yellow)]" title="Unverified Warning" />
                        )}
                        {claim.status === 'fail' && (
                          <MdCancel size={16} className="text-[var(--v-red)]" title="Failed Requirement" />
                        )}
                      </td>
                      <td className="py-2.5 pr-3 align-top font-medium text-[var(--v-text-primary)]">
                        {claim.requirement}
                      </td>
                      <td className="py-2.5 pr-3 align-top text-[var(--v-text-secondary)]">
                        {claim.claim}
                      </td>
                      <td className="py-2.5 align-top text-[var(--v-text-secondary)]">
                        <div>{claim.evidence}</div>
                        {claim.sourceUrl && (
                          <a
                            href={claim.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[10px] text-[var(--v-blue)] hover:underline mt-0.5"
                          >
                            <span>source</span>
                            <MdLaunch size={9} />
                          </a>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Trust Score Heuristics Explanation */}
          <div className="p-3 rounded-xl bg-[var(--v-surface-high)] text-xs text-[var(--v-text-secondary)] space-y-1">
            <div className="font-medium text-[var(--v-text-primary)]">
              Trust Score Breakdown ({trustScore.score}/100)
            </div>
            <p className="text-[11px] leading-relaxed">{trustScore.explanation}</p>
          </div>
        </div>
      )}

      {/* Expandable Section 2: Review Summary */}
      {showReviews && (
        <div className="p-4 border-t border-[var(--v-outline)]15 bg-[var(--v-surface)] space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[var(--v-text-muted)] uppercase tracking-wider">
              Aggregated Buyer Reviews ({reviewSummary.sampleSize} sample)
            </span>
            <div className="flex items-center gap-2 text-[11px] text-[var(--v-text-muted)]">
              {Object.entries(reviewSummary.sourceBreakdown).map(([src, count]) => (
                <span key={src} className="capitalize">
                  {src}: {count}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Top Pros */}
            <div className="p-3 rounded-xl bg-[var(--v-surface-high)] space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--v-green)]">
                <MdThumbUp size={14} />
                <span>Top Positives</span>
              </div>
              <ul className="space-y-1 text-xs text-[var(--v-text-secondary)]">
                {reviewSummary.topPros.map((pro, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span className="text-[var(--v-green)]">•</span>
                    <span>{pro}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Top Cons */}
            <div className="p-3 rounded-xl bg-[var(--v-surface-high)] space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--v-yellow)]">
                <MdThumbDown size={14} />
                <span>Drawbacks & Caveats</span>
              </div>
              <ul className="space-y-1 text-xs text-[var(--v-text-secondary)]">
                {reviewSummary.topCons.map((con, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span className="text-[var(--v-yellow)]">•</span>
                    <span>{con}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Recurring Complaints if any */}
          {reviewSummary.recurringComplaints.length > 0 && (
            <div className="p-3 rounded-xl bg-[var(--v-red)]10 border border-[var(--v-red)]20 space-y-1 text-xs text-[var(--v-text-secondary)]">
              <div className="flex items-center gap-1 text-[var(--v-red)] font-semibold">
                <MdReportProblem size={14} />
                <span>Recurring Defect Reports</span>
              </div>
              <ul className="list-disc pl-4 space-y-0.5 text-[11px]">
                {reviewSummary.recurringComplaints.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
