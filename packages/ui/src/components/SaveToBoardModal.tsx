import React, { useState } from 'react';
import { MdClose, MdAdd, MdBookmark, MdCheck } from 'react-icons/md';
import type { Board, ProductVerdict } from '@verdict/core';

interface SaveToBoardModalProps {
  verdict: ProductVerdict;
  boards: Board[];
  onSaveToBoard: (boardId: string) => void;
  onCreateBoard: (name: string) => Promise<string>;
  onClose: () => void;
}

export function SaveToBoardModal({
  verdict,
  boards,
  onSaveToBoard,
  onCreateBoard,
  onClose,
}: SaveToBoardModalProps) {
  const [newBoardName, setNewBoardName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [savedBoardId, setSavedBoardId] = useState<string | null>(null);

  const handleSelectBoard = (boardId: string) => {
    setSavedBoardId(boardId);
    onSaveToBoard(boardId);
    setTimeout(() => {
      onClose();
    }, 600);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBoardName.trim()) return;

    const id = await onCreateBoard(newBoardName.trim());
    setNewBoardName('');
    setIsCreating(false);
    handleSelectBoard(id);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
      <div
        className="w-full max-w-md rounded-3xl overflow-hidden border border-[var(--v-outline)]30 shadow-2xl p-6 space-y-5"
        style={{ backgroundColor: 'var(--v-surface)' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MdBookmark size={22} className="text-[var(--v-blue)]" />
            <h2 className="text-base font-bold text-[var(--v-text-primary)]">
              Save to Board
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-[var(--v-surface-high)] text-[var(--v-text-secondary)] hover:text-white"
          >
            <MdClose size={18} />
          </button>
        </div>

        {/* Product summary */}
        <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[var(--v-surface-high)] border border-[var(--v-outline)]15">
          <img
            src={verdict.listing.imageUrl}
            alt={verdict.listing.title}
            className="w-12 h-12 rounded-lg object-cover"
          />
          <div className="min-w-0 flex-1">
            <h4 className="text-xs font-semibold text-[var(--v-text-primary)] truncate">
              {verdict.listing.title}
            </h4>
            <div className="text-[11px] text-[var(--v-text-muted)]">
              ${verdict.listing.price.toFixed(2)} • {verdict.verdict} verdict
            </div>
          </div>
        </div>

        {/* Board Selection List */}
        <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
          {boards.map((b) => {
            const isSaved = savedBoardId === b.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => handleSelectBoard(b.id)}
                className={`w-full flex items-center justify-between p-3 rounded-xl text-left text-xs transition-colors ${
                  isSaved
                    ? 'bg-[var(--v-green)]20 text-[var(--v-green)] font-semibold'
                    : 'bg-[var(--v-surface)] hover:bg-[var(--v-surface-high)] text-[var(--v-text-primary)]'
                }`}
              >
                <div>
                  <div className="font-medium">{b.name}</div>
                  <div className="text-[10px] text-[var(--v-text-muted)]">
                    {b.itemCount} items
                  </div>
                </div>
                {isSaved && <MdCheck size={18} className="text-[var(--v-green)]" />}
              </button>
            );
          })}

          {boards.length === 0 && !isCreating && (
            <div className="text-center py-4 text-xs text-[var(--v-text-muted)]">
              No boards yet. Create your first board below.
            </div>
          )}
        </div>

        {/* Create New Board Form */}
        {isCreating ? (
          <form onSubmit={handleCreateSubmit} className="space-y-2 pt-2 border-t border-[var(--v-outline)]15">
            <input
              type="text"
              placeholder="Board name (e.g. Earring Wishlist)"
              value={newBoardName}
              onChange={(e) => setNewBoardName(e.target.value)}
              autoFocus
              className="w-full px-3 py-2 rounded-xl bg-[var(--v-surface-high)] border border-[var(--v-outline)]30 text-xs text-[var(--v-text-primary)] outline-none focus:border-[var(--v-blue)]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="px-3 py-1.5 rounded-lg text-xs text-[var(--v-text-muted)] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!newBoardName.trim()}
                className="px-4 py-1.5 rounded-lg text-xs font-medium bg-[var(--v-blue)] text-white hover:opacity-90 disabled:opacity-40"
              >
                Create & Save
              </button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setIsCreating(true)}
            className="w-full py-2.5 rounded-xl border border-dashed border-[var(--v-outline)]40 hover:border-[var(--v-blue)] text-[var(--v-text-secondary)] hover:text-[var(--v-blue)] flex items-center justify-center gap-2 text-xs font-medium transition-colors"
          >
            <MdAdd size={16} />
            <span>Create new board</span>
          </button>
        )}
      </div>
    </div>
  );
}
