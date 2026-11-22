import React, { useState } from 'react';
import { MdAdd, MdClose, MdEdit, MdCheck } from 'react-icons/md';
import type { Requirement } from '@verdict/core';

interface RequirementChipsBarProps {
  requirements: Requirement[];
  onAddRequirement?: (req: Requirement) => void;
  onRemoveRequirement?: (id: string) => void;
  onEditRequirement?: (req: Requirement) => void;
  editable?: boolean;
  className?: string;
}

export function RequirementChipsBar({
  requirements,
  onAddRequirement,
  onRemoveRequirement,
  onEditRequirement,
  editable = true,
  className = '',
}: RequirementChipsBarProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [newLabel, setNewLabel] = useState('Requirement');
  const [newValue, setNewValue] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newValue.trim()) return;

    onAddRequirement?.({
      id: `req_${Date.now()}`,
      label: newLabel.trim() || 'Custom',
      value: newValue.trim(),
      category: 'custom',
    });

    setNewValue('');
    setIsAdding(false);
  };

  const startEdit = (req: Requirement) => {
    if (!editable) return;
    setEditingId(req.id);
    setEditValue(req.value);
  };

  const saveEdit = (req: Requirement) => {
    if (!editValue.trim()) {
      onRemoveRequirement?.(req.id);
    } else {
      onEditRequirement?.({
        ...req,
        value: editValue.trim(),
      });
    }
    setEditingId(null);
  };

  return (
    <div className={`w-full my-3.5 space-y-2.5 ${className}`}>
      <div className="flex flex-wrap items-center gap-2">
        {requirements.map((req) => {
          const isCurrentEdit = editingId === req.id;

          if (isCurrentEdit) {
            return (
              <form
                key={req.id}
                onSubmit={(e) => {
                  e.preventDefault();
                  saveEdit(req);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#282A2C] border border-[#4285F4] text-xs shadow-sm"
              >
                <span className="font-medium text-[#8E918F]">{req.label}:</span>
                <input
                  type="text"
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  autoFocus
                  className="bg-transparent border-0 outline-none text-xs text-[#E3E3E3] w-48 font-medium"
                />
                <button
                  type="submit"
                  className="p-0.5 text-[#34A853] hover:opacity-80 cursor-pointer"
                  title="Save requirement"
                >
                  <MdCheck size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => setEditingId(null)}
                  className="p-0.5 text-[#8E918F] hover:text-[#E3E3E3] cursor-pointer"
                  title="Cancel"
                >
                  <MdClose size={14} />
                </button>
              </form>
            );
          }

          return (
            <div
              key={req.id}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-normal border border-[#333537] bg-[#1E1F20] text-[#E3E3E3] hover:border-[#3C4043] transition-colors"
            >
              <span className="text-[#8E918F]">{req.label}:</span>
              <span className="text-[#E3E3E3]">{req.value}</span>

              {editable && (
                <div className="flex items-center gap-1.5 ml-1 text-[#8E918F]">
                  <button
                    type="button"
                    onClick={() => startEdit(req)}
                    className="p-0.5 rounded hover:text-[#8AB4F8] transition-colors cursor-pointer"
                    title="Edit requirement"
                  >
                    <MdEdit size={13} />
                  </button>
                  {onRemoveRequirement && (
                    <button
                      type="button"
                      onClick={() => onRemoveRequirement(req.id)}
                      className="p-0.5 rounded hover:text-[#EA4335] transition-colors cursor-pointer"
                      title="Remove requirement"
                    >
                      <MdClose size={13} />
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {/* Add Requirement button or inline form */}
        {editable && !isAdding && onAddRequirement && (
          <button
            type="button"
            onClick={() => setIsAdding(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-normal border border-dashed border-[#444746] hover:border-[#8AB4F8] text-[#8AB4F8] hover:bg-[#1E1F20] transition-colors cursor-pointer"
          >
            <MdAdd size={14} />
            <span>Add requirement</span>
          </button>
        )}

        {isAdding && (
          <form
            onSubmit={handleAddSubmit}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1E1F20] border border-[#4285F4] text-xs shadow-sm"
          >
            <input
              type="text"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Label"
              className="bg-transparent border-0 outline-none text-xs text-[#8E918F] w-20 font-medium placeholder:text-[#8E918F]/50"
            />
            <span className="text-[#8E918F]">:</span>
            <input
              type="text"
              value={newValue}
              onChange={(e) => setNewValue(e.target.value)}
              placeholder="e.g. Under $100"
              autoFocus
              className="bg-transparent border-0 outline-none text-xs text-[#E3E3E3] w-36 font-normal placeholder:text-[#8E918F]/50"
            />
            <button
              type="submit"
              className="p-0.5 text-[#34A853] hover:opacity-80 cursor-pointer"
              title="Add"
            >
              <MdCheck size={14} />
            </button>
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="p-0.5 text-[#8E918F] hover:text-[#E3E3E3] cursor-pointer"
              title="Cancel"
            >
              <MdClose size={14} />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
