import React, { useState } from 'react';
import { MdClose } from 'react-icons/md';
import { VerdictBadge } from './VerdictBadge';
import type { ProductVerdict } from '@verdict/core';

interface ComparisonModalProps {
  products: ProductVerdict[];
  onClose: () => void;
  onRemoveFromCompare: (index: number) => void;
}

export function ComparisonModal({
  products,
  onClose,
  onRemoveFromCompare,
}: ComparisonModalProps) {
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});

  if (products.length === 0) return null;

  const formatMoney = (amount: number, currency?: string) => {
    if (!amount || amount <= 0) return '—';
    return currency === 'INR'
      ? `₹${Math.round(amount).toLocaleString('en-IN')}`
      : `$${amount.toFixed(2)}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div
        className="w-full max-w-5xl max-h-[90vh] rounded-3xl overflow-hidden flex flex-col border border-[#282A2C] shadow-2xl bg-[#1E1F20]"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-[#282A2C]">
          <div>
            <h2 className="text-lg font-bold text-[var(--v-text-primary)]">
              Product Comparison Table
            </h2>
            <p className="text-xs text-[var(--v-text-secondary)]">
              Side-by-side verification of claims, trust scores, and total costs.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-[var(--v-surface-high)] text-[var(--v-text-secondary)] hover:text-white transition-colors"
            title="Close comparison"
          >
            <MdClose size={20} />
          </button>
        </div>

        {/* Scrollable Comparison Grid */}
        <div className="flex-1 overflow-auto p-5">
          <div className="min-w-[600px] grid grid-cols-1 divide-y divide-[#282A2C]">
            {/* Row 1: Product Header & Image */}
            <div
              className="grid gap-4 pb-4"
              style={{
                gridTemplateColumns: `140px repeat(${products.length}, minmax(180px, 1fr))`,
              }}
            >
              <div className="text-xs font-semibold text-[var(--v-text-muted)] uppercase tracking-wider self-center">
                Product
              </div>
              {products.map((p, i) => {
                const hasImage = Boolean(
                  p.listing.imageUrl &&
                    /^https?:\/\//i.test(p.listing.imageUrl.trim()) &&
                    !failedImages[i],
                );
                return (
                  <div key={i} className="space-y-2 relative">
                    <button
                      type="button"
                      onClick={() => onRemoveFromCompare(i)}
                      className="absolute top-1 right-1 z-10 p-1 rounded-full bg-black/60 text-white hover:text-[var(--v-red)]"
                      title="Remove from comparison"
                    >
                      <MdClose size={14} />
                    </button>
                    {hasImage && (
                      <img
                        src={p.listing.imageUrl}
                        alt={p.listing.title}
                        referrerPolicy="no-referrer"
                        onError={() => setFailedImages((prev) => ({ ...prev, [i]: true }))}
                        className="w-full h-32 object-cover rounded-xl border border-[#282A2C]"
                      />
                    )}
                    <div className="font-semibold text-xs text-[var(--v-text-primary)] line-clamp-2 pr-6">
                      {p.listing.title}
                    </div>
                    <VerdictBadge verdict={p.verdict} />
                  </div>
                );
              })}
            </div>

            {/* Row 2: Price & Total Cost */}
            <div
              className="grid gap-4 py-3 text-xs"
              style={{
                gridTemplateColumns: `140px repeat(${products.length}, minmax(180px, 1fr))`,
              }}
            >
              <div className="font-semibold text-[var(--v-text-muted)] self-center">
                Price & Cost
              </div>
              {products.map((p, i) => (
                <div key={i} className="space-y-0.5">
                  <div className="font-bold text-sm text-[var(--v-text-primary)]">
                    {formatMoney(p.listing.price, p.listing.currency)}
                  </div>
                  {p.totalCost > 0 && (
                    <div className="text-[11px] text-[var(--v-text-muted)]">
                      Total: {formatMoney(p.totalCost, p.listing.currency)}
                      {p.listing.shipping ? ` (${p.listing.shipping})` : ''}
                    </div>
                  )}
                  {p.overBudget && (
                    <span className="text-[10px] text-[var(--v-yellow)] font-medium">Over budget</span>
                  )}
                </div>
              ))}
            </div>

            {/* Row 3: Seller & Return Policy */}
            <div
              className="grid gap-4 py-3 text-xs"
              style={{
                gridTemplateColumns: `140px repeat(${products.length}, minmax(180px, 1fr))`,
              }}
            >
              <div className="font-semibold text-[var(--v-text-muted)] self-center">
                Seller & Policy
              </div>
              {products.map((p, i) => (
                <div key={i} className="space-y-0.5 text-[var(--v-text-secondary)]">
                  <div className="font-medium text-[var(--v-text-primary)]">{p.listing.seller}</div>
                  <div className="text-[11px]">{p.listing.returnPolicy}</div>
                </div>
              ))}
            </div>

            {/* Row 4: Trust Score */}
            <div
              className="grid gap-4 py-3 text-xs"
              style={{
                gridTemplateColumns: `140px repeat(${products.length}, minmax(180px, 1fr))`,
              }}
            >
              <div className="font-semibold text-[var(--v-text-muted)] self-center">
                Trust Score
              </div>
              {products.map((p, i) => (
                <div key={i} className="space-y-1">
                  <div className="font-bold text-sm text-[var(--v-green)]">
                    {p.trustScore.score}/100
                  </div>
                  <p className="text-[10px] text-[var(--v-text-muted)] line-clamp-2">
                    {p.trustScore.explanation}
                  </p>
                </div>
              ))}
            </div>

            {/* Row 5: Rationale */}
            <div
              className="grid gap-4 py-3 text-xs"
              style={{
                gridTemplateColumns: `140px repeat(${products.length}, minmax(180px, 1fr))`,
              }}
            >
              <div className="font-semibold text-[var(--v-text-muted)] self-center">
                Verdict Rationale
              </div>
              {products.map((p, i) => (
                <div key={i} className="text-[11px] text-[var(--v-text-secondary)] italic">
                  &ldquo;{p.rationale}&rdquo;
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
