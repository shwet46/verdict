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
import { MdAdd, MdDashboard, MdClose } from 'react-icons/md';

const DEMO_BOARDS: Board[] = [
  {
    id: 'demo-summer-jewelry',
    name: 'Summer Jewelry',
    coverUrls: [
      'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=500&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=500&auto=format&fit=crop&q=80',
    ],
    itemCount: 4,
    createdAt: new Date(),
  },
  {
    id: 'demo-ergonomics',
    name: 'Work From Home Gear',
    coverUrls: [
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500&auto=format&fit=crop&q=80',
    ],
    itemCount: 2,
    createdAt: new Date(),
  },
];

export function BoardsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [boards, setBoards] = useState<Board[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [newBoardName, setNewBoardName] = useState('');

  useEffect(() => {
    if (!user) {
      setBoards(DEMO_BOARDS);
      return;
    }
    const unsubscribe = subscribeUserBoards(user.uid, (bList) => {
      if (bList.length === 0) {
        setBoards(DEMO_BOARDS);
      } else {
        setBoards(bList);
      }
    });
    return unsubscribe;
  }, [user]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBoardName.trim()) return;

    if (!user) {
      const newB: Board = {
        id: `board-${Date.now()}`,
        name: newBoardName.trim(),
        coverUrls: [
          'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=500&auto=format&fit=crop&q=80',
        ],
        itemCount: 0,
        createdAt: new Date(),
      };
      setBoards((prev) => [newB, ...prev]);
      setNewBoardName('');
      setIsCreating(false);
      return;
    }

    await createBoard(user.uid, newBoardName.trim());
    setNewBoardName('');
    setIsCreating(false);
  };

  const handleDelete = async (e: React.MouseEvent, boardId: string) => {
    e.stopPropagation();
    if (!window.confirm('Delete this board and its saved items?')) return;
    if (!user) {
      setBoards((prev) => prev.filter((b) => b.id !== boardId));
      return;
    }
    await deleteBoard(user.uid, boardId);
  };

  const handleRename = async (e: React.MouseEvent, board: Board) => {
    e.stopPropagation();
    const newName = window.prompt('Enter new board name:', board.name);
    if (!newName || !newName.trim()) return;

    if (!user) {
      setBoards((prev) =>
        prev.map((b) =>
          b.id === board.id ? { ...b, name: newName.trim() } : b,
        ),
      );
      return;
    }
    await updateBoard(user.uid, board.id, newName.trim());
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
          {isCreating && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
              <form
                onSubmit={handleCreate}
                className="w-full max-w-sm p-6 rounded-3xl border border-[#282A2C] bg-[#1E1F20] shadow-2xl space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-[#E3E3E3]">
                    Create New Board
                  </h3>
                  <button
                    type="button"
                    onClick={() => setIsCreating(false)}
                    className="p-1 rounded-full text-[#8E918F] hover:text-[#E3E3E3]"
                  >
                    <MdClose size={18} />
                  </button>
                </div>

                <input
                  type="text"
                  placeholder="Board name (e.g. Ergonomic Chairs)"
                  value={newBoardName}
                  onChange={(e) => setNewBoardName(e.target.value)}
                  autoFocus
                  className="w-full px-4 py-2.5 rounded-2xl bg-[#131314] border border-[#282A2C] text-sm text-[#E3E3E3] placeholder-[#8E918F] outline-none focus:border-[#4285F4]"
                />

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsCreating(false)}
                    className="px-4 py-2 rounded-full text-xs font-medium text-[#C4C7C5] hover:text-white hover:bg-[#282A2C] transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!newBoardName.trim()}
                    className="px-5 py-2 rounded-full text-xs font-medium bg-[#4285F4] hover:bg-[#4285F4]/90 text-white transition-opacity disabled:opacity-40"
                  >
                    Create
                  </button>
                </div>
              </form>
            </div>
          )}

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
                  onDelete={(e) => handleDelete(e, b.id)}
                  onRename={(e) => handleRename(e, b)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
