
import React, { useState, useCallback, useRef, useMemo, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { TaskInput } from './components/TaskInput';
import { TaskColumn } from './components/TaskColumn';
import { COLUMNS, COLUMN_NAMES } from './constants/columns';
import type { ColumnType } from './constants/columns';
import './App.css';

export interface Task {
  id: string;
  title: string;
  column: ColumnType;
  createdAt: Date;
}

const TASK_TITLE_MIN = 1;
const TASK_TITLE_MAX = 100;
const STORAGE_KEY = 'wahala-sorter-tasks';

interface StoredTask {
  id: string;
  title: string;
  column: ColumnType;
  createdAt: string;
}

const sanitizeInput = (input: string): string => {
  return input.replace(/[<>]/g, '').trim().slice(0, TASK_TITLE_MAX);
};

const validateTaskTitle = (title: string): { isValid: boolean; error?: string } => {
  const trimmed = title.trim();
  if (trimmed.length === 0) return { isValid: false, error: 'Task cannot be empty' };
  if (trimmed.length < TASK_TITLE_MIN) return { isValid: false, error: 'Task too short' };
  if (trimmed.length > TASK_TITLE_MAX) return { isValid: false, error: `Task must be under ${TASK_TITLE_MAX} characters` };
  if (!/\S/.test(trimmed)) return { isValid: false, error: 'Task cannot be only spaces' };
  return { isValid: true };
};

const loadTasks = (): Task[] => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        return parsed.map((t: StoredTask) => ({ ...t, createdAt: new Date(t.createdAt) }));
      }
    }
  } catch (err) {
    console.error('Failed to load tasks:', err);
  }
  return [];
};

function App() {
  const [tasks, setTasks] = useState<Task[]>(loadTasks);
  const [inputValue, setInputValue] = useState('');
  const [draggedTask, setDraggedTask] = useState<Task | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [flashTaskId, setFlashTaskId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<ColumnType | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const touchDraggedTaskRef = useRef<Task | null>(null);
  const touchStartPosRef = useRef<{ x: number; y: number } | null>(null);
  const hasCrossedThresholdRef = useRef(false);

  const flash = useCallback((id: string | null) => {
    setFlashTaskId(id);
    if (id) {
      setTimeout(() => setFlashTaskId(null), 800);
    }
  }, []);

  // Save tasks to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch (err) {
      console.error('Failed to save tasks:', err);
    }
  }, [tasks]);

  // Memoize filtered tasks by column
  const tasksByColumn = useMemo(() => {
    return COLUMN_NAMES.reduce((acc, col) => {
      acc[col] = tasks.filter(t => t.column === col);
      return acc;
    }, {} as Record<ColumnType, Task[]>);
  }, [tasks]);

  // Add task with validation, sanitization, and rate limiting
  const addTask = useCallback(() => {
    if (!inputValue.trim() || isSubmitting) return;
    setIsSubmitting(true);
    setError(null);
    setSuccess(null);
    const validation = validateTaskTitle(inputValue);
    if (!validation.isValid) {
      setError(validation.error ?? null);
      setIsSubmitting(false);
      return;
    }
    const newTask: Task = {
      id: uuidv4(),
      title: sanitizeInput(inputValue),
      column: COLUMNS.NOW,
      createdAt: new Date(),
    };
    setTasks(prev => [...prev, newTask]);
    setInputValue('');
    setSuccess(`Added "${newTask.title}"`);
    flash(newTask.id);
    setTimeout(() => {
      setSuccess(null);
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 2000);
    setIsSubmitting(false);
  }, [inputValue, isSubmitting, flash]);

  // Edit task title
  const editTask = useCallback((id: string, newTitle: string) => {
    setTasks(prev => prev.map(task => task.id === id ? { ...task, title: sanitizeInput(newTitle) } : task));
    setSuccess(`Updated to "${newTitle}"`);
    setTimeout(() => setSuccess(null), 2000);
  }, []);

  // Delete task with focus management
  const deleteTask = useCallback((task: Task) => {
    setTasks(prev => prev.filter(t => t.id !== task.id));
    setSuccess(`Deleted "${task.title}"`);
    setTimeout(() => {
      setSuccess(null);
      inputRef.current?.focus();
    }, 2000);
  }, []);

  // Drag and drop handlers
  const handleDragStart = useCallback((task: Task) => {
    setDraggedTask(task);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  const handleDrop = useCallback((column: ColumnType) => {
    if (draggedTask) {
      setTasks(prev => prev.map(task => task.id === draggedTask.id ? { ...task, column } : task));
      flash(draggedTask.id);
      setDraggedTask(null);
    }
  }, [draggedTask, flash]);

  // Touch drag-and-drop handlers for mobile
  const handleTouchStart = useCallback((e: React.TouchEvent, task: Task) => {
    touchDraggedTaskRef.current = task;
    touchStartPosRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    hasCrossedThresholdRef.current = false;
    setDraggedTask(task);
    setDragOverColumn(task.column);
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    const task = touchDraggedTaskRef.current;
    if (!task || !touchStartPosRef.current) return;

    const touch = e.touches[0];
    const deltaX = Math.abs(touch.clientX - touchStartPosRef.current.x);
    const deltaY = Math.abs(touch.clientY - touchStartPosRef.current.y);

    if (deltaX < 10 && deltaY < 10) return;

    e.preventDefault();
    hasCrossedThresholdRef.current = true;

    const elements = document.elementsFromPoint(touch.clientX, touch.clientY);
    const columnEl = elements.find(el => el.getAttribute('data-column'));
    if (columnEl) {
      setDragOverColumn(columnEl.getAttribute('data-column') as ColumnType);
    }
  }, []);

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    const task = touchDraggedTaskRef.current;
    if (!task) {
      setDragOverColumn(null);
      touchStartPosRef.current = null;
      hasCrossedThresholdRef.current = false;
      return;
    }

    if (!hasCrossedThresholdRef.current) {
      touchDraggedTaskRef.current = null;
      touchStartPosRef.current = null;
      hasCrossedThresholdRef.current = false;
      setDragOverColumn(null);
      setDraggedTask(null);
      return;
    }

    const touch = e.changedTouches[0];
    const elements = document.elementsFromPoint(touch.clientX, touch.clientY);
    const columnEl = elements.find(el => el.getAttribute('data-column'));

    if (columnEl) {
      const columnName = columnEl.getAttribute('data-column') as ColumnType;
      if (columnName !== task.column) {
        setTasks(prev => prev.map(t =>
          t.id === task.id ? { ...t, column: columnName } : t
        ));
        flash(task.id);
      }
    }

    touchDraggedTaskRef.current = null;
    touchStartPosRef.current = null;
    hasCrossedThresholdRef.current = false;
    setDragOverColumn(null);
    setDraggedTask(null);
  }, [flash]);

  // Move task handler (used by buttons and keyboard)
  const moveTask = useCallback((task: Task, direction: 'left' | 'right') => {
    const columns = COLUMN_NAMES;
    const currentIndex = columns.indexOf(task.column);
    let newIndex = currentIndex;
    if (direction === 'left' && currentIndex > 0) newIndex = currentIndex - 1;
    else if (direction === 'right' && currentIndex < columns.length - 1) newIndex = currentIndex + 1;
    if (newIndex !== currentIndex) {
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, column: columns[newIndex] } : t));
      flash(task.id);
    }
  }, [flash]);

  // Keyboard navigation for drag & drop
  const moveTaskWithKeyboard = useCallback((direction: 'left' | 'right') => {
    if (!selectedTaskId) return;
    const columns = COLUMN_NAMES;
    const task = tasks.find(t => t.id === selectedTaskId);
    if (!task) return;
    const currentIndex = columns.indexOf(task.column);
    let newIndex = currentIndex;
    if (direction === 'left' && currentIndex > 0) newIndex = currentIndex - 1;
    else if (direction === 'right' && currentIndex < columns.length - 1) newIndex = currentIndex + 1;
    const newColumn = columns[newIndex];
    setTasks(prev => prev.map(t => t.id === selectedTaskId ? { ...t, column: newColumn } : t));
    flash(selectedTaskId);
  }, [selectedTaskId, tasks, flash]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (!selectedTaskId) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      moveTaskWithKeyboard('left');
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      moveTaskWithKeyboard('right');
    } else if (e.key === 'Delete') {
      e.preventDefault();
      const task = tasks.find(t => t.id === selectedTaskId);
      if (task) deleteTask(task);
      setSelectedTaskId(null);
    }
  }, [selectedTaskId, moveTaskWithKeyboard, deleteTask, tasks]);

  // Empty state
  if (tasks.length === 0) {
    return (
      <div className="app">
        <TaskInput
          inputValue={inputValue}
          onInputChange={setInputValue}
          onAddTask={addTask}
          error={error}
          success={success}
          isSubmitting={isSubmitting}
        />
        <div className="empty-state" role="status">
          <div className="empty-state-icon">📋</div>
          <h2 className="empty-state-title">No tasks yet</h2>
          <p className="empty-state-text">
            Type a task above and click <strong>Add</strong> to get started.<br />
            You can drag tasks between "Now", "Soon", and "Later" columns.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="app" onKeyDown={handleKeyDown} tabIndex={0}>
      <TaskInput
        inputValue={inputValue}
        onInputChange={setInputValue}
        onAddTask={addTask}
        error={error}
        success={success}
        isSubmitting={isSubmitting}
      />
      <div
        className="board"
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {COLUMN_NAMES.map((column) => (
          <TaskColumn
            key={column}
            column={column}
            tasks={tasksByColumn[column]}
            onTaskDelete={deleteTask}
            onTaskEdit={editTask}
            onTaskDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            selectedTaskId={selectedTaskId ?? undefined}
            onTaskSelect={task => setSelectedTaskId(task.id)}
            onTaskMove={moveTask}
            onTouchStart={handleTouchStart}
            dragOverColumn={dragOverColumn}
            flashTaskId={flashTaskId}
          />
        ))}
      </div>
    </div>
  );
}

export default App;
