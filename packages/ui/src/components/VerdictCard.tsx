import React, { useEffect, useState } from 'react';
import {
  MdCheckCircle,
  MdWarning,
  MdCancel,
  MdBookmark,
  MdBookmarkAdded,
  MdCompareArrows,
  MdExpandMore,
  MdOpenInNew,
  MdShield,
} from 'react-icons/md';
import { VerdictBadge } from './VerdictBadge';
import type { ProductVerdict } from '@verdict/core';

const PLACEHOLDER_VALUES = new Set([
  'check seller',
  'check seller page',
  'see seller listing',
  'see listing',
  'n/a',
  'na',
  'none',
  'unknown',
  'not specified',
  'not available',
  '-',
  '—',
  'web',
]);

function isAvailableValue(val?: string | null): val is string {
  if (!val || typeof val !== 'string') return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  return !PLACEHOLDER_VALUES.has(trimmed.toLowerCase());
}

interface VerdictCardProps {
  verdict: ProductVerdict;
  onSaveToBoard?: (verdict: ProductVerdict) => void;
  onCompare?: (verdict: ProductVerdict) => void;
  isSaved?: boolean;
  isCompared?: boolean;
  className?: string;
}

const RedditIcon = () => (
  <svg className="h-3.5 w-3.5 text-[#FF4500] shrink-0" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.702zM9.25 12C8.56 12 8 12.56 8 13.25c0 .688.56 1.25 1.25 1.25.688 0 1.25-.562 1.25-1.25 0-.69-.562-1.25-1.25-1.25zm5.5 0c-.688 0-1.25.56-1.25 1.25 0 .688.562 1.25 1.25 1.25.69 0 1.25-.562 1.25-1.25 0-.69-.56-1.25-1.25-1.25zm-5.465 4.417c-.12.12-.12.316 0 .436 1.004 1.005 2.597 1.085 2.715 1.085.12 0 1.71-.08 2.715-1.085.12-.12.12-.316 0-.436-.12-.12-.316-.12-.436 0-.77.77-2.023.864-2.279.864-.256 0-1.509-.094-2.279-.864-.12-.12-.316-.12-.436 0z" />
  </svg>
);

const InstagramIcon = () => (
  <svg className="h-3.5 w-3.5 text-[#E1306C] shrink-0" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
  </svg>
);

const TwitterXIcon = () => (
  <svg className="h-3.5 w-3.5 text-[#E3E3E3] shrink-0" viewBox="0 0 24 24" fill="currentColor">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

export function VerdictCard({
  verdict,
  onSaveToBoard,
  onCompare,
  isSaved = false,
  isCompared = false,
  className = '',
}: VerdictCardProps) {
  const [showReviews, setShowReviews] = useState(true);
  const [imgFailed, setImgFailed] = useState(false);
  const { listing, claims, reviewSummary, trustScore, totalCost, overBudget, rationale } = verdict;

  useEffect(() => {
    setImgFailed(false);
  }, [listing.imageUrl]);

  const isINR = listing.currency === 'INR';
  const formatPrice = (val: number) => {
    if (!val || val <= 0) return '';
    if (isINR) {
      return `₹${Math.round(val).toLocaleString('en-IN')}`;
    }
    return `$${val.toFixed(2)}`;
  };

  const trustBarColor =
    trustScore.score >= 80
      ? 'bg-[#34A853]'
      : trustScore.score >= 60
      ? 'bg-[#FBBC04]'
      : 'bg-[#EA4335]';

  const hasValidImage = Boolean(
    listing.imageUrl && /^https?:\/\//i.test(listing.imageUrl.trim()) && !imgFailed,
  );
  const hasValidUrl = Boolean(listing.url && /^https?:\/\//i.test(listing.url.trim()));

  const hasSeller = isAvailableValue(listing.seller);
  const hasSellerDomain =
    isAvailableValue(listing.sellerDomain) &&
    listing.sellerDomain.trim().toLowerCase() !== listing.seller?.trim().toLowerCase();

  const hasPrice = typeof listing.price === 'number' && listing.price > 0;
  const hasShipping = isAvailableValue(listing.shipping);
  const hasTotal =
    typeof totalCost === 'number' &&
    totalCost > 0 &&
    (!hasPrice || totalCost !== listing.price || hasShipping);
  const hasReturns = isAvailableValue(listing.returnPolicy);
  const hasCostDetails = hasPrice || hasShipping || hasTotal || hasReturns;

  const validClaims = (claims || []).filter(
    (c) => c.requirement?.trim() || c.claim?.trim() || c.evidence?.trim(),
  );
  const hasAnyClaimSource = validClaims.some((c) =>
    Boolean(c.sourceUrl && /^https?:\/\//i.test(c.sourceUrl.trim())),
  );

  const validSocialReviews = (reviewSummary?.socialReviews || []).filter((sr) =>
    Boolean(sr.communityQuote?.trim()),
  );
  const validTopPros = (reviewSummary?.topPros || []).filter((s) => Boolean(s?.trim()));
  const validTopCons = (reviewSummary?.topCons || []).filter((s) => Boolean(s?.trim()));
  const validComplaints = (reviewSummary?.recurringComplaints || []).filter((s) =>
    Boolean(s?.trim()),
  );

  const reviewColumns = [
    validTopPros.length > 0
      ? { title: 'Top pros', colorClass: 'text-[#34A853]', items: validTopPros }
      : null,
    validTopCons.length > 0
      ? { title: 'Top cons', colorClass: 'text-[#FBBC04]', items: validTopCons }
      : null,
    validComplaints.length > 0
      ? { title: 'Recurring complaints', colorClass: 'text-[#EA4335]', items: validComplaints }
      : null,
  ].filter((col): col is { title: string; colorClass: string; items: string[] } => col !== null);

  const hasReviewBreakdown = validSocialReviews.length > 0 || reviewColumns.length > 0;
  const reviewGridColsClass =
    reviewColumns.length === 1
      ? 'md:grid-cols-1'
      : reviewColumns.length === 2
      ? 'md:grid-cols-2'
      : 'md:grid-cols-3';

  return (
    <article
      className={`rounded-[20px] border border-[#444746]/60 bg-[#1E1F20] p-5 ${className}`}
      aria-label={`Verdict for ${listing.title}`}
    >
      <div className="flex flex-col gap-4 sm:flex-row">
        {hasValidImage && (
          <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-[#444746]/40 bg-[#282A2C]">
            <img
              src={listing.imageUrl}
              alt={listing.title}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
              loading="lazy"
              onError={() => setImgFailed(true)}
              onLoad={(e) => {
                if (e.currentTarget.naturalWidth === 0) {
                  setImgFailed(true);
                }
              }}
            />
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            {(hasSeller || hasSellerDomain || overBudget) ? (
              <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs text-[#C4C7C5]">
                {hasSeller && <span className="truncate font-medium text-[#E3E3E3]">{listing.seller}</span>}
                {hasSeller && hasSellerDomain && (
                  <span className="text-[#8E918F]" aria-hidden="true">·</span>
                )}
                {hasSellerDomain && (
                  <span className="truncate text-[#8E918F]">{listing.sellerDomain}</span>
                )}
                {overBudget && (
                  <>
                    {(hasSeller || hasSellerDomain) && (
                      <span className="text-[#8E918F]" aria-hidden="true">·</span>
                    )}
                    <span className="font-medium text-[#FBBC04]">Over budget</span>
                  </>
                )}
              </div>
            ) : (
              <span />
            )}
            <VerdictBadge verdict={verdict.verdict} className="shrink-0" />
          </div>

          <h4 className={`text-base font-semibold leading-snug text-[#E3E3E3] ${rationale?.trim() || hasCostDetails ? 'mb-2' : ''}`}>
            {hasValidUrl ? (
              <a
                href={listing.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-[#8AB4F8] transition-colors"
              >
                <span>{listing.title}</span>
                <MdOpenInNew className="h-4 w-4 shrink-0 opacity-75" />
              </a>
            ) : (
              <span>{listing.title}</span>
            )}
          </h4>
          {rationale?.trim() && (
            <p className={`text-sm leading-relaxed text-[#C4C7C5] ${hasCostDetails ? 'mb-3' : ''}`}>
              {rationale}
            </p>
          )}

          {hasCostDetails && (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-[#444746]/40 pt-2 text-xs tabular-nums text-[#C4C7C5]">
              {hasPrice && (
                <div><span className="text-[#8E918F]">Item: </span><span className="font-medium text-[#E3E3E3]">{formatPrice(listing.price)}</span></div>
              )}
              {hasShipping && (
                <div><span className="text-[#8E918F]">Shipping: </span><span className="font-medium text-[#E3E3E3]">{listing.shipping}</span></div>
              )}
              {hasTotal && (
                <div><span className="text-[#8E918F]">Total: </span><span className="font-semibold text-[#E3E3E3]">{formatPrice(totalCost)}</span></div>
              )}
              {hasReturns && (
                <div className="max-w-full truncate text-[#8E918F]">Returns: <span className="text-[#C4C7C5]">{listing.returnPolicy}</span></div>
              )}
            </div>
          )}
        </div>
      </div>

      {validClaims.length > 0 && (
        <div className="mt-4 border-t border-[#444746]/40 pt-4">
          <div className="mb-2.5 flex items-center justify-between">
            <h5 className="text-xs font-semibold tracking-wide text-[#C4C7C5]">Claim vs. Evidence Check</h5>
            <span className="text-xs tabular-nums text-[#8E918F]">Fit {trustScore.score}%</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#444746]/40 text-[#8E918F]">
                  <th className="py-2 pr-3 font-medium">Requirement</th>
                  <th className="py-2 pr-3 font-medium">Listing Claim</th>
                  <th className={`py-2 ${hasAnyClaimSource ? 'pr-3' : ''} font-medium`}>Evidence Found</th>
                  {hasAnyClaimSource && <th className="py-2 text-right font-medium">Source</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#444746]/30">
                {validClaims.map((claim, idx) => {
                  const StatusIcon =
                    claim.status === 'pass' ? MdCheckCircle :
                    claim.status === 'warning' ? MdWarning : MdCancel;
                  const statusColor =
                    claim.status === 'pass' ? 'text-[#34A853]' :
                    claim.status === 'warning' ? 'text-[#FBBC04]' : 'text-[#EA4335]';

                  const claimSourceValid = Boolean(
                    claim.sourceUrl && /^https?:\/\//i.test(claim.sourceUrl.trim()),
                  );

                  return (
                    <tr key={idx} className="hover:bg-[#282A2C]/60">
                      <td className="py-2.5 pr-3 align-top">
                        <div className="flex items-center gap-1.5 font-medium text-[#E3E3E3]">
                          <StatusIcon className={`h-4 w-4 shrink-0 ${statusColor}`} />
                          <span>{claim.requirement || '—'}</span>
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 align-top text-[#C4C7C5]">{claim.claim || '—'}</td>
                      <td className={`py-2.5 ${hasAnyClaimSource ? 'pr-3' : ''} align-top text-[#E3E3E3]`}>{claim.evidence || '—'}</td>
                      {hasAnyClaimSource && (
                        <td className="py-2.5 text-right align-top">
                          {claimSourceValid ? (
                            <a
                              href={claim.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[#4285F4] hover:underline"
                            >
                              <span>Source</span>
                              <MdOpenInNew className="h-3.5 w-3.5" />
                            </a>
                          ) : (
                            <span className="text-[#8E918F]">Grounded</span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="mt-4 border-t border-[#444746]/40 pt-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#E3E3E3]">
              <MdShield className="h-4 w-4 text-[#4285F4]" />
              <span>Trust score</span>
              <span className="font-mono font-semibold tabular-nums">{trustScore.score}/100</span>
            </div>
            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[#333537]" aria-hidden="true">
              <div className={`h-full rounded-full ${trustBarColor}`} style={{ width: `${trustScore.score}%` }} />
            </div>
            {reviewSummary.sampleSize > 0 && (
              <span className="text-xs tabular-nums text-[#8E918F]">
                {reviewSummary.sampleSize.toLocaleString()} reviews
              </span>
            )}
          </div>

          {hasReviewBreakdown && (
            <button
              type="button"
              onClick={() => setShowReviews((prev) => !prev)}
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1 text-xs text-[#C4C7C5] hover:bg-[#282A2C] hover:text-[#E3E3E3]"
            >
              <span>{showReviews ? 'Hide review breakdown' : 'Review breakdown'}</span>
              <MdExpandMore className={`h-4 w-4 transition-transform ${showReviews ? 'rotate-180' : ''}`} />
            </button>
          )}
        </div>

        {trustScore.explanation?.trim() && (
          <p className="mt-1.5 text-xs text-[#8E918F]">{trustScore.explanation}</p>
        )}

        {showReviews && hasReviewBreakdown && (
          <div className="mt-3 space-y-3.5 border-t border-[#444746]/30 pt-3 text-xs">
            {/* Cross-Platform Social Reviews (Reddit · Instagram · X/Twitter · Product Page) */}
            {validSocialReviews.length > 0 && (
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-semibold text-[#E3E3E3] tracking-wide">
                    Community Reviews &amp; Social Sentiment
                  </span>
                  <span className="text-[11px] text-[#8E918F]">Reddit · Social · Product Page</span>
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {validSocialReviews.map((sr, idx) => {
                    const isReddit = sr.platform === 'reddit';
                    const isInsta = sr.platform === 'instagram';
                    const isTwitter = sr.platform === 'twitter';
                    const isWeb = sr.platform === 'web';

                    const cardBg =
                      sr.sentimentScore >= 80
                        ? 'bg-[#131314]/90 border-[#34A853]/25'
                        : sr.sentimentScore >= 60
                        ? 'bg-[#131314]/90 border-[#FBBC04]/25'
                        : 'bg-[#131314]/90 border-[#EA4335]/30';

                    const scoreColor =
                      sr.sentimentScore >= 80
                        ? 'text-[#34A853]'
                        : sr.sentimentScore >= 60
                        ? 'text-[#FBBC04]'
                        : 'text-[#EA4335]';

                    return (
                      <div
                        key={idx}
                        className={`rounded-xl border p-2.5 transition-colors ${cardBg}`}
                      >
                        <div className="flex items-center justify-between gap-1.5 mb-1.5">
                          <div className="flex items-center gap-1.5 font-medium text-[#E3E3E3] text-[11px] min-w-0">
                            {isReddit && <RedditIcon />}
                            {isInsta && <InstagramIcon />}
                            {isTwitter && <TwitterXIcon />}
                            {isWeb && <MdShield className="h-3.5 w-3.5 text-[#4285F4] shrink-0" />}
                            {sr.sourceUrl && /^https?:\/\//i.test(sr.sourceUrl.trim()) ? (
                              <a
                                href={sr.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="truncate hover:text-[#8AB4F8] inline-flex items-center gap-1"
                              >
                                <span className="truncate">{sr.communitySource}</span>
                                <MdOpenInNew className="h-3 w-3 shrink-0" />
                              </a>
                            ) : (
                              <span className="truncate">{sr.communitySource}</span>
                            )}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <span className={`font-mono font-bold text-[11px] ${scoreColor}`}>
                              {sr.sentimentScore}%
                            </span>
                            {sr.sentimentTag?.trim() && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[#282A2C] text-[#C4C7C5]">
                                {sr.sentimentTag}
                              </span>
                            )}
                          </div>
                        </div>
                        <p className="text-[11px] leading-relaxed text-[#C4C7C5]">
                          {sr.communityQuote}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Top Pros, Cons, and Complaints (only non-empty columns rendered) */}
            {reviewColumns.length > 0 && (
              <div
                className={`grid grid-cols-1 gap-3 ${
                  validSocialReviews.length > 0 ? 'border-t border-[#444746]/20 pt-3' : ''
                } ${reviewGridColsClass}`}
              >
                {reviewColumns.map((col) => (
                  <div key={col.title}>
                    <div className={`mb-1 font-medium ${col.colorClass}`}>{col.title}</div>
                    <ul className="space-y-1 text-[#C4C7C5]">
                      {col.items.map((item, i) => (
                        <li key={i}>• {item}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {(onSaveToBoard || onCompare || hasValidUrl) && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#444746]/40 pt-3 text-xs">
          <div className="flex items-center gap-2">
            {onSaveToBoard && (
              <button
                type="button"
                onClick={() => onSaveToBoard(verdict)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 transition-colors ${
                  isSaved
                    ? 'border-[#4285F4]/40 bg-[#4285F4]/15 text-[#8AB4F8]'
                    : 'border-[#444746]/40 text-[#C4C7C5] hover:bg-[#282A2C] hover:text-[#E3E3E3]'
                }`}
              >
                {isSaved ? <MdBookmarkAdded className="h-3.5 w-3.5" /> : <MdBookmark className="h-3.5 w-3.5" />}
                <span>{isSaved ? 'Saved' : 'Save'}</span>
              </button>
            )}
            {onCompare && (
              <button
                type="button"
                onClick={() => onCompare(verdict)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 transition-colors ${
                  isCompared
                    ? 'border-[#4285F4]/40 bg-[#4285F4]/15 text-[#8AB4F8]'
                    : 'border-[#444746]/40 text-[#C4C7C5] hover:bg-[#282A2C] hover:text-[#E3E3E3]'
                }`}
              >
                <MdCompareArrows className="h-3.5 w-3.5" />
                <span>{isCompared ? 'Comparing' : 'Compare'}</span>
              </button>
            )}
          </div>

          {hasValidUrl && (
            <a
              href={listing.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg bg-[#4285F4]/15 border border-[#4285F4]/30 px-3 py-1.5 text-xs font-medium text-[#8AB4F8] hover:bg-[#4285F4]/25 transition-colors"
            >
              <span>View Real Product</span>
              <MdOpenInNew className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      )}
    </article>
  );
}
