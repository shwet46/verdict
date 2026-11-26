import React, { useState } from 'react';
import { MdClose, MdAdd, MdBookmark, MdCheck, MdShoppingBag } from 'react-icons/md';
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
  const [imgFailed, setImgFailed] = useState(false);

  const isINR = verdict.listing.currency === 'INR';
  const priceDisplay =
    verdict.listing.price > 0
      ? isINR
        ? `₹${Math.round(verdict.listing.price).toLocaleString('en-IN')}`
        : `$${verdict.listing.price.toFixed(2)}`
      : 'Price at store';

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
        className="w-full max-w-md rounded-3xl overflow-hidden border border-[#282A2C] shadow-2xl p-6 space-y-5 bg-[#1E1F20]"
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MdBookmark size={22} className="text-[#8AB4F8]" />
            <h2 className="text-base font-bold text-[#E3E3E3]">
              Save to Board
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-[#282A2C] text-[#C4C7C5] hover:text-white"
          >
            <MdClose size={18} />
          </button>
        </div>

        {/* Product summary */}
        <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#131314] border border-[#282A2C]">
          <div className="w-12 h-12 rounded-xl bg-[#1E1F20] border border-[#282A2C] overflow-hidden flex items-center justify-center shrink-0">
            {verdict.listing.imageUrl && !imgFailed ? (
              <img
                src={verdict.listing.imageUrl}
                alt={verdict.listing.title}
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <MdShoppingBag size={20} className="text-[#8E918F]" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="text-xs font-semibold text-[#E3E3E3] truncate">
              {verdict.listing.title}
            </h4>
            <div className="text-[11px] text-[#8E918F] mt-0.5">
              {priceDisplay} • {verdict.verdict} verdict ({verdict.trustScore.score}/100 trust)
            </div>
          </div>
        </div>

        {/* Board Selection List */}
        <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
          {boards.map((b) => {
            const isSaved = savedBoardId === b.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => handleSelectBoard(b.id)}
                className={`w-full flex items-center justify-between p-3 rounded-2xl text-left text-xs transition-colors cursor-pointer ${
                  isSaved
                    ? 'bg-[#34A853]/15 text-[#34A853] border border-[#34A853]/30 font-semibold'
                    : 'bg-[#131314] hover:bg-[#282A2C] text-[#E3E3E3] border border-[#282A2C] hover:border-[#3C4043]'
                }`}
              >
                <div>
                  <div className="font-medium text-sm">{b.name}</div>
                  <div className="text-[11px] text-[#8E918F]">
                    {b.itemCount} {b.itemCount === 1 ? 'item' : 'items'}
                  </div>
                </div>
                {isSaved && <MdCheck size={18} className="text-[#34A853]" />}
              </button>
            );
          })}

          {boards.length === 0 && !isCreating && (
            <div className="text-center py-4 text-xs text-[#8E918F]">
              No boards yet. Create your first board below.
            </div>
          )}
        </div>

        {/* Create New Board Form */}
        {isCreating ? (
          <form onSubmit={handleCreateSubmit} className="space-y-3 pt-2 border-t border-[#282A2C]">
            <input
              type="text"
              placeholder="Board name (e.g. Earring Wishlist)"
              value={newBoardName}
              onChange={(e) => setNewBoardName(e.target.value)}
              autoFocus
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#131314] border border-[#282A2C] text-xs text-[#E3E3E3] outline-none focus:border-[#8AB4F8] focus:ring-1 focus:ring-[#8AB4F8]/40 placeholder-[#8E918F]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="px-3.5 py-1.5 rounded-full text-xs text-[#8E918F] hover:text-white hover:bg-[#282A2C] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!newBoardName.trim()}
                className="px-4 py-1.5 rounded-full text-xs font-semibold bg-[#8AB4F8] hover:bg-[#A8C7FA] text-[#001D35] transition-all disabled:opacity-40 cursor-pointer shadow-sm"
              >
                Create & Save
              </button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setIsCreating(true)}
            className="w-full py-2.5 rounded-2xl border border-dashed border-[#282A2C] hover:border-[#8AB4F8] text-[#C4C7C5] hover:text-[#8AB4F8] flex items-center justify-center gap-2 text-xs font-medium transition-colors cursor-pointer"
          >
            <MdAdd size={16} />
            <span>Create new board</span>
          </button>
        )}
      </div>
    </div>
  );
}
