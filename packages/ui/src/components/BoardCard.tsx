import React from 'react';
import { MdDelete, MdDashboard, MdEdit } from 'react-icons/md';
import type { Board } from '@verdict/core';

interface BoardCardProps {
  board: Board;
  onClick: () => void;
  onDelete?: (e: React.MouseEvent) => void;
  onRename?: (e: React.MouseEvent) => void;
}

export function BoardCard({ board, onClick, onDelete, onRename }: BoardCardProps) {
  const covers = board.coverUrls || [];

  return (
    <div
      onClick={onClick}
      className="group cursor-pointer rounded-2xl overflow-hidden border border-[var(--v-outline)]25 hover:border-[var(--v-outline)]40 transition-all duration-200 shadow-sm hover:shadow-md flex flex-col"
      style={{ backgroundColor: 'var(--v-surface)' }}
    >
      {/* 4-Photo Cover Collage */}
      <div className="w-full h-44 bg-[var(--v-surface-high)] grid grid-cols-2 grid-rows-2 gap-0.5 overflow-hidden">
        {covers.length === 0 ? (
          <div className="col-span-2 row-span-2 flex flex-col items-center justify-center text-[var(--v-text-muted)]">
            <MdDashboard size={32} className="opacity-40 mb-1" />
            <span className="text-xs">Empty board</span>
          </div>
        ) : (
          [0, 1, 2, 3].map((idx) => {
            const url = covers[idx];
            if (url) {
              return (
                <img
                  key={idx}
                  src={url}
                  alt={`Cover ${idx + 1}`}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              );
            }
            return (
              <div
                key={idx}
                className="w-full h-full bg-[var(--v-surface-highest)] flex items-center justify-center"
              />
            );
          })
        )}
      </div>

      {/* Board Info */}
      <div className="p-4 flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-sm text-[var(--v-text-primary)] group-hover:text-[var(--v-blue)] transition-colors">
            {board.name}
          </h3>
          <p className="text-xs text-[var(--v-text-muted)] mt-0.5">
            {board.itemCount} {board.itemCount === 1 ? 'item' : 'items'}
          </p>
        </div>

        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {onRename && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onRename(e);
              }}
              className="p-1.5 rounded-lg hover:bg-[var(--v-surface-high)] text-[var(--v-text-muted)] hover:text-[var(--v-text-primary)]"
              title="Rename board"
            >
              <MdEdit size={16} />
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(e);
              }}
              className="p-1.5 rounded-lg hover:bg-[var(--v-surface-high)] text-[var(--v-text-muted)] hover:text-[var(--v-red)]"
              title="Delete board"
            >
              <MdDelete size={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
