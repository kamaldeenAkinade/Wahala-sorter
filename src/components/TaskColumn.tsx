import React from 'react';
import { type Task, TaskCard } from './TaskCard';
import { type ColumnType, COLUMN_LABELS } from '../constants/columns';

interface TaskColumnProps {
  column: ColumnType;
  tasks: Task[];
  onTaskDelete: (task: Task) => void;
  onTaskEdit: (id: string, newTitle: string) => void;
  onTaskDragStart: (task: Task) => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: (column: ColumnType) => void;
  selectedTaskId?: string;
  onTaskSelect?: (task: Task) => void;
  onTaskMove?: (task: Task, direction: 'left' | 'right') => void;
  onTouchStart?: (e: React.TouchEvent, task: Task) => void;
  dragOverColumn?: ColumnType | null;
  flashTaskId?: string | null;
}

export const TaskColumn: React.FC<TaskColumnProps> = ({
  column,
  tasks,
  onTaskDelete,
  onTaskEdit,
  onTaskDragStart,
  onDragOver,
  onDrop,
  selectedTaskId,
  onTaskSelect,
  onTaskMove,
  onTouchStart,
  dragOverColumn,
  flashTaskId,
}) => (
  <div
    className={`column${dragOverColumn === column ? ' drag-over' : ''}`}
    data-column={column}
    onDragOver={onDragOver}
    onDrop={() => onDrop(column)}
  >
    <h2 className="column-title">{COLUMN_LABELS[column]}</h2>
    <div className="tasks-container">
      {tasks.map(task => (
        <TaskCard
          key={task.id}
          task={task}
          onDelete={onTaskDelete}
          onEdit={onTaskEdit}
          onDragStart={onTaskDragStart}
          isSelected={task.id === selectedTaskId}
          isFlashing={task.id === flashTaskId}
          onSelect={onTaskSelect}
          onMove={onTaskMove}
          onTouchStart={onTouchStart}
        />
      ))}
    </div>
  </div>
);
