import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../contexts/AuthContext';
import { BoardCard, ConfirmModal, PromptModal } from '@verdict/ui';
import {
  subscribeUserBoards,
  createBoard,
  deleteBoard,
  updateBoard,
  getLocalBoards,
  createLocalBoard,
  deleteLocalBoard,
  saveLocalBoard,
  type Board,
} from '@verdict/core';
import { MdAdd, MdDashboard } from 'react-icons/md';

export function BoardsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [boards, setBoards] = useState<Board[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [renamingBoard, setRenamingBoard] = useState<Board | null>(null);
  const [deletingBoardId, setDeletingBoardId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setBoards(getLocalBoards());
      const handleBoardsUpdate = () => setBoards(getLocalBoards());
      window.addEventListener('verdict_boards_updated', handleBoardsUpdate);
      return () => {
        window.removeEventListener('verdict_boards_updated', handleBoardsUpdate);
      };
    }
    const unsubscribe = subscribeUserBoards(user.uid, (bList) => {
      setBoards(bList);
    });
    return unsubscribe;
  }, [user]);

  const handleConfirmCreate = async (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;

    if (!user) {
      createLocalBoard(trimmed);
      setBoards(getLocalBoards());
      setIsCreating(false);
      return;
    }

    await createBoard(user.uid, trimmed);
    setIsCreating(false);
  };

  const handleDeleteClick = (e: React.MouseEvent, boardId: string) => {
    e.stopPropagation();
    setDeletingBoardId(boardId);
  };

  const handleConfirmDelete = async () => {
    if (!deletingBoardId) return;
    const targetId = deletingBoardId;
    setDeletingBoardId(null);

    if (!user) {
      deleteLocalBoard(targetId);
      setBoards(getLocalBoards());
      return;
    }
    await deleteBoard(user.uid, targetId);
  };

  const handleRenameClick = (e: React.MouseEvent, board: Board) => {
    e.stopPropagation();
    setRenamingBoard(board);
  };

  const handleConfirmRename = async (newName: string) => {
    if (!renamingBoard) return;
    const target = renamingBoard;
    setRenamingBoard(null);
    const trimmed = newName.trim();
    if (!trimmed || trimmed === target.name) return;

    if (!user) {
      saveLocalBoard({ ...target, name: trimmed });
      setBoards(getLocalBoards());
      return;
    }
    await updateBoard(user.uid, target.id, trimmed);
  };

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-[#131314]">
      {/* Top Header Bar */}
      <header className="h-[52px] min-h-[52px] border-b border-[#1E1F20] px-4 sm:px-6 flex items-center justify-between shrink-0 select-none bg-[#131314] z-10">
        <div className="flex items-center gap-2">
          <MdDashboard size={19} className="text-[#8AB4F8]" />
          <h2 className="text-sm font-medium text-[#E3E3E3]">Boards</h2>
        </div>
        <span className="text-xs text-[#8E918F]">
          {boards.length} {boards.length === 1 ? 'board' : 'boards'}
        </span>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-5 sm:p-8 lg:p-10">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#1E1F20] pb-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#E3E3E3]">
                Boards
              </h1>
              <p className="text-sm text-[#C4C7C5] mt-1">
                Organize verified products, compare items, and ask AI questions across your saved collections.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsCreating(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs sm:text-sm font-medium bg-[#1E1F20] hover:bg-[#282A2C] text-[#E3E3E3] border border-[#282A2C] hover:border-[#3C4043] transition-colors shadow-sm self-start sm:self-center"
            >
              <MdAdd size={18} className="text-[#8AB4F8]" />
              <span>New Board</span>
            </button>
          </div>

          {/* Create Board Modal */}
          <PromptModal
            isOpen={isCreating}
            title="Create New Board"
            description="Create a collection to save, organize, and compare verified products."
            placeholder="Board name (e.g. Ergonomic Chairs)"
            confirmLabel="Create"
            onConfirm={handleConfirmCreate}
            onClose={() => setIsCreating(false)}
          />

          {/* Rename Board Modal */}
          <PromptModal
            isOpen={Boolean(renamingBoard)}
            title="Rename Board"
            description="Enter a new title for this board collection."
            initialValue={renamingBoard?.name || ''}
            placeholder="Board name..."
            confirmLabel="Save"
            onConfirm={handleConfirmRename}
            onClose={() => setRenamingBoard(null)}
          />

          {/* Delete Confirmation Modal */}
          <ConfirmModal
            isOpen={Boolean(deletingBoardId)}
            title="Delete Board"
            description="Are you sure you want to delete this board and its saved items? This action cannot be undone."
            confirmLabel="Delete Board"
            isDestructive={true}
            onConfirm={handleConfirmDelete}
            onClose={() => setDeletingBoardId(null)}
          />

          {/* Boards Grid */}
          {boards.length === 0 ? (
            <div className="text-center py-20 space-y-3.5 rounded-2xl border border-dashed border-[#282A2C] p-8">
              <MdDashboard size={40} className="mx-auto text-[#8E918F] opacity-40" />
              <h3 className="text-base font-semibold text-[#E3E3E3]">No boards yet</h3>
              <p className="text-xs sm:text-sm text-[#8E918F] max-w-sm mx-auto leading-relaxed">
                Save verified products from chat or create a board to organize items across sellers.
              </p>
              <button
                type="button"
                onClick={() => setIsCreating(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium bg-[#1E1F20] hover:bg-[#282A2C] text-[#E3E3E3] border border-[#282A2C] transition-colors mt-2"
              >
                <MdAdd size={16} />
                <span>Create board</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-6">
              {boards.map((b) => (
                <BoardCard
                  key={b.id}
                  board={b}
                  onClick={() => navigate(`/app/boards/${b.id}`)}
                  onDelete={(e) => handleDeleteClick(e, b.id)}
                  onRename={(e) => handleRenameClick(e, b)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
