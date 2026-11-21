import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../contexts/AuthContext';
import { BoardCard } from '@verdict/ui';
import {
  subscribeUserBoards,
  createBoard,
  deleteBoard,
  updateBoard,
  type Board,
} from '@verdict/core';
import { MdAdd, MdDashboard } from 'react-icons/md';

export function BoardsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [boards, setBoards] = useState<Board[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [newBoardName, setNewBoardName] = useState('');

  useEffect(() => {
    if (!user) return;
    const unsubscribe = subscribeUserBoards(user.uid, (bList) => {
      setBoards(bList);
    });
    return unsubscribe;
  }, [user]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newBoardName.trim()) return;

    await createBoard(user.uid, newBoardName.trim());
    setNewBoardName('');
    setIsCreating(false);
  };

  const handleDelete = async (e: React.MouseEvent, boardId: string) => {
    e.stopPropagation();
    if (!user || !window.confirm('Delete this board and its saved items?')) return;
    await deleteBoard(user.uid, boardId);
  };

  const handleRename = async (e: React.MouseEvent, board: Board) => {
    e.stopPropagation();
    if (!user) return;
    const newName = window.prompt('Enter new board name:', board.name);
    if (newName && newName.trim()) {
      await updateBoard(user.uid, board.id, newName.trim());
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 sm:p-10 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[var(--v-outline)]15 pb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight gradient-text">Boards</h1>
          <p className="text-sm text-[var(--v-text-secondary)] mt-1">
            Organize verified products, compare items, and ask AI questions about your boards.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsCreating(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-full text-xs sm:text-sm font-medium bg-[var(--v-blue)] text-white hover:opacity-90 transition-opacity shadow"
        >
          <MdAdd size={18} />
          <span>New Board</span>
        </button>
      </div>

      {/* Create Board Modal */}
      {isCreating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-sm p-6 rounded-2xl border border-[var(--v-outline)]25 shadow-xl space-y-4"
            style={{ backgroundColor: 'var(--v-surface)' }}
          >
            <h3 className="text-base font-semibold text-[var(--v-text-primary)]">Create New Board</h3>
            <input
              type="text"
              placeholder="Board name (e.g., Summer Jewelry)"
              value={newBoardName}
              onChange={(e) => setNewBoardName(e.target.value)}
              autoFocus
              className="w-full px-3 py-2 rounded-xl bg-[var(--v-surface-high)] border border-[var(--v-outline)]30 text-sm text-[var(--v-text-primary)] outline-none focus:border-[var(--v-blue)]"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="px-4 py-2 rounded-lg text-xs text-[var(--v-text-secondary)] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!newBoardName.trim()}
                className="px-4 py-2 rounded-lg text-xs font-medium bg-[var(--v-blue)] text-white disabled:opacity-40"
              >
                Create
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Boards Grid */}
      {boards.length === 0 ? (
        <div className="text-center py-20 space-y-3">
          <MdDashboard size={48} className="mx-auto text-[var(--v-text-muted)] opacity-40" />
          <h3 className="text-base font-semibold text-[var(--v-text-primary)]">No boards yet</h3>
          <p className="text-xs text-[var(--v-text-secondary)] max-w-sm mx-auto">
            Save verified products from your chat or create a board to organize items across sellers.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {boards.map((b) => (
            <BoardCard
              key={b.id}
              board={b}
              onClick={() => navigate(`/app/boards/${b.id}`)}
              onDelete={(e) => handleDelete(e, b.id)}
              onRename={(e) => handleRename(e, b)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
