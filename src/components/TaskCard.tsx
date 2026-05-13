import React, { useState, useRef, useEffect } from 'react';
import type { ColumnType } from '../constants/columns';

export interface Task {
  id: string;
  title: string;
  column: ColumnType;
  createdAt: Date;
}

interface TaskCardProps {
  task: Task;
  onDelete: (task: Task) => void;
  onEdit: (id: string, newTitle: string) => void;
  onDragStart: (task: Task) => void;
  isSelected?: boolean;
  isFlashing?: boolean;
  onSelect?: (task: Task) => void;
  onMove?: (task: Task, direction: 'left' | 'right') => void;
  onTouchStart?: (e: React.TouchEvent, task: Task) => void;
}

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  onDelete,
  onEdit,
  onDragStart,
  isSelected,
  isFlashing,
  onSelect,
  onMove,
  onTouchStart,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(task.title);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [isEditing]);

  const handleSave = () => {
    const trimmed = editValue.trim();
    if (trimmed && trimmed !== task.title) {
      onEdit(task.id, trimmed);
    }
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSave();
    if (e.key === 'Escape') {
      setEditValue(task.title);
      setIsEditing(false);
    }
  };

  return (
    <div
      draggable={!isEditing}
      onDragStart={() => !isEditing && onDragStart(task)}
      onClick={() => onSelect?.(task)}
      onTouchStart={e => onTouchStart?.(e, task)}
      role="listitem"
      tabIndex={0}
      className={`task${isSelected ? ' selected' : ''}${isFlashing ? ' task-flash' : ''}`}
      aria-selected={isSelected}
      aria-label={`${task.title} task in ${task.column}`}
    >
      <div className="task-content">
        {isEditing ? (
          <input
            ref={inputRef}
            type="text"
            value={editValue}
            onChange={e => setEditValue(e.target.value)}
            onBlur={handleSave}
            onKeyDown={handleKeyDown}
            className="task-edit-input"
            aria-label="Edit task title"
          />
        ) : (
          <p
            className="task-title"
            onDoubleClick={() => setIsEditing(true)}
            role="button"
            tabIndex={0}
            onKeyDown={e => {
              if (e.key === 'Enter') setIsEditing(true);
            }}
            aria-label={`${task.title}. Press Enter to edit`}
          >
            {task.title}
          </p>
        )}
        <div className="task-meta">
          <span className="task-column">{task.column}</span>
          <span className="task-time">
            {new Date(task.createdAt).toLocaleTimeString('en-US', {
              hour: '2-digit',
              minute: '2-digit',
              hour12: false,
            })}
          </span>
        </div>
      </div>
      <div className="task-actions">
        {!isEditing && isSelected && onMove && (
          <>
            <button
              onClick={(e) => { e.stopPropagation(); onMove(task, 'left'); }}
              className="move-btn"
              aria-label={`Move ${task.title} left`}
              title="Move left"
            >
              ◀
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); onMove(task, 'right'); }}
              className="move-btn"
              aria-label={`Move ${task.title} right`}
              title="Move right"
            >
              ▶
            </button>
          </>
        )}
        {isEditing && (
          <button
            onClick={(e) => { e.stopPropagation(); handleSave(); }}
            className="done-btn"
            aria-label="Save edit"
            title="Done"
          >
            ✓
          </button>
        )}
        {!isEditing && (
          <button
            onClick={(e) => { e.stopPropagation(); setIsEditing(true); }}
            className="edit-btn"
            aria-label={`Edit ${task.title}`}
            title="Edit task"
          >
            ✏️
          </button>
        )}
        <button
          onClick={(e) => { e.stopPropagation(); onDelete(task); }}
          className="delete-btn"
          aria-label={`Delete ${task.title} task`}
          title={`Delete ${task.title}`}
        >
          ×
        </button>
      </div>
    </div>
  );
};
