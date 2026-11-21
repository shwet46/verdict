import React, { useState } from 'react';
import { MdAdd, MdClose, MdEdit, MdCheck } from 'react-icons/md';
import type { Requirement } from '@verdict/core';

interface RequirementChipsBarProps {
  requirements: Requirement[];
  onAddRequirement?: (req: Requirement) => void;
  onRemoveRequirement?: (id: string) => void;
  onEditRequirement?: (req: Requirement) => void;
  editable?: boolean;
}

export function RequirementChipsBar({
  requirements,
  onAddRequirement,
  onRemoveRequirement,
  onEditRequirement,
  editable = true,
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
    <div className="w-full my-3 space-y-2">
      <div className="text-xs font-semibold text-[var(--v-text-muted)] uppercase tracking-wider px-1">
        Hard Requirements Locked
      </div>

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
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--v-surface-highest)] border border-[var(--v-blue)] text-xs"
              >
                <span className="font-semibold text-[var(--v-text-muted)]">{req.label}:</span>
                <input
                  type="text"
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  autoFocus
                  className="bg-transparent border-0 outline-none text-xs text-[var(--v-text-primary)] w-36"
                />
                <button
                  type="submit"
                  className="p-0.5 text-[var(--v-green)] hover:opacity-80"
                  title="Save"
                >
                  <MdCheck size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => setEditingId(null)}
                  className="p-0.5 text-[var(--v-text-muted)] hover:text-white"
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
              className="group inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border border-[var(--v-outline)]35 bg-[var(--v-surface)] text-[var(--v-text-secondary)] transition-all hover:border-[var(--v-outline)]"
            >
              <span className="font-semibold text-[var(--v-text-muted)]">{req.label}:</span>
              <span className="text-[var(--v-text-primary)]">{req.value}</span>

              {editable && (
                <div className="flex items-center gap-1 ml-1">
                  <button
                    type="button"
                    onClick={() => startEdit(req)}
                    className="opacity-0 group-hover:opacity-100 hover:text-[var(--v-blue)] transition-opacity"
                    title="Edit requirement"
                  >
                    <MdEdit size={13} />
                  </button>
                  {onRemoveRequirement && (
                    <button
                      type="button"
                      onClick={() => onRemoveRequirement(req.id)}
                      className="opacity-0 group-hover:opacity-100 hover:text-[var(--v-red)] transition-opacity"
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
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium border border-dashed border-[var(--v-outline)]50 hover:border-[var(--v-blue)] text-[var(--v-text-secondary)] hover:text-[var(--v-blue)] transition-colors"
          >
            <MdAdd size={14} />
            <span>Add requirement</span>
          </button>
        )}

        {isAdding && (
          <form
            onSubmit={handleAddSubmit}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--v-surface-highest)] border border-[var(--v-blue)] text-xs"
          >
            <input
              type="text"
              placeholder="Label (e.g. Budget)"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              className="bg-transparent border-0 outline-none text-xs text-[var(--v-text-muted)] w-20 font-semibold"
            />
            <span>:</span>
            <input
              type="text"
              placeholder="Value (e.g. Under $50)"
              value={newValue}
              onChange={(e) => setNewValue(e.target.value)}
              autoFocus
              className="bg-transparent border-0 outline-none text-xs text-[var(--v-text-primary)] w-32"
            />
            <button
              type="submit"
              className="p-0.5 text-[var(--v-green)] hover:opacity-80"
              title="Add"
            >
              <MdCheck size={14} />
            </button>
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="p-0.5 text-[var(--v-text-muted)] hover:text-white"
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
