import React, { useRef } from 'react';

interface TaskInputProps {
  inputValue: string;
  onInputChange: (value: string) => void;
  onAddTask: () => void;
  error: string | null;
  success: string | null;
  isSubmitting: boolean;
}

export const TaskInput: React.FC<TaskInputProps> = ({
  inputValue,
  onInputChange,
  onAddTask,
  error,
  success,
  isSubmitting,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="header">
      <h1>Wahala Sorter</h1>
      {error && <div className="error-message" role="alert">{error}</div>}
      {success && <div className="success-message" role="status">{success}</div>}
      <div className="input-container">
        <label htmlFor="task-input" className="sr-only">
          Enter a new task
        </label>
        <input
          ref={inputRef}
          id="task-input"
          type="text"
          value={inputValue}
          onChange={e => onInputChange(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter' && !e.repeat) {
              e.preventDefault();
              onAddTask();
            }
          }}
          placeholder="Add a new task..."
          className="input"
          aria-describedby="task-help"
          disabled={isSubmitting}
        />
        <span id="task-help" className="sr-only">
          Enter your task and press Enter or click Add. Max 100 characters.
        </span>
        <button
          onClick={onAddTask}
          className="add-btn"
          disabled={isSubmitting}
          aria-busy={isSubmitting}
        >
          {isSubmitting ? 'Adding...' : 'Add'}
        </button>
      </div>
    </div>
  );
};
