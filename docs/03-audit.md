# Wahala Sorter Code Audit 🔍

## Introduction

This audit examines the code for potential issues in four key areas: **security**, **performance**, **accessibility**, and **software engineering practices**. Each issue is presented with real fixes and explanations so you understand not just WHAT is broken, but WHY and HOW to fix it.

---

# 🔴 VULNERABILITIES

## Issue #1: XSS Risk - Unsanitized User Input

### The Problem

Look at line 96 in App.tsx:

```typescript
{getTasksByColumn(column).map((task) => (
  <div ...>
    <p className="task-title">{task.title}</p>  // ← Line 109
```

The task title comes directly from user input (line 70-72):

```typescript
onChange={(e) => setInputValue(e.target.value)}
```

**Why this is dangerous:**

If a user types: `<img src=x onerror="alert('hacked!')">`

React will render it safely by default, but if you later switched to:
```javascript
<p dangerouslySetInnerHTML={{__html: task.title}} />
```

The code could execute! While React auto-escapes by default, this is a vulnerability waiting to happen if someone "optimizes" the code later.

### The Fix

**Option 1: Validate Input (Best)**

```typescript
const sanitizeInput = (input: string): string => {
  // Remove any HTML-like characters
  return input
    .replace(/[<>]/g, '')  // Remove angle brackets
    .trim()
    .slice(0, 200)  // Max 200 characters
}

const addTask = () => {
  if (inputValue.trim()) {
    const newTask: Task = {
      id: Date.now().toString(),
      title: sanitizeInput(inputValue),  // ← Sanitized!
      column: 'now',
      createdAt: new Date(),
    }
    setTasks([...tasks, newTask])
    setInputValue('')
  }
}
```

**Option 2: Use a Library (Even Better)**

```typescript
import DOMPurify from 'dompurify'

const addTask = () => {
  if (inputValue.trim()) {
    const newTask: Task = {
      id: Date.now().toString(),
      title: DOMPurify.sanitize(inputValue),  // ← Professional sanitization
      column: 'now',
      createdAt: new Date(),
    }
    setTasks([...tasks, newTask])
    setInputValue('')
  }
}
```

### Why This Works

✅ **Stops attacks** - Removes dangerous characters before they enter the system  
✅ **Defense in depth** - Even if React changes, your data is already clean  
✅ **Future-proof** - Works if anyone refactors the code  
✅ **Professional** - Real apps always sanitize user input

---

## Issue #2: ID Collision Risk

### The Problem

Look at line 19:

```typescript
id: Date.now().toString(),
```

**The issue:** If two tasks are added in the SAME millisecond, they'll have the SAME ID!

While rare, in fast networks or test environments, this causes bugs:

```javascript
// If tasks are added simultaneously
addTask('task1') // ID: 1715395620000
addTask('task2') // ID: 1715395620000 ← Same ID! 🚨

// Now dragging one affects the other
// Deleting one deletes both
```

### The Fix

```typescript
import { v4 as uuidv4 } from 'uuid'

const addTask = () => {
  if (inputValue.trim()) {
    const newTask: Task = {
      id: uuidv4(),  // ← Universally unique! 
      // e.g., "550e8400-e29b-41d4-a716-446655440000"
      title: sanitizeInput(inputValue),
      column: 'now',
      createdAt: new Date(),
    }
    setTasks([...tasks, newTask])
    setInputValue('')
  }
}
```

Or even simpler, use a counter:

```typescript
const [taskCounter, setTaskCounter] = useState(0)

const addTask = () => {
  if (inputValue.trim()) {
    const newTask: Task = {
      id: `task-${Date.now()}-${taskCounter}`,  // ← Guaranteed unique
      title: sanitizeInput(inputValue),
      column: 'now',
      createdAt: new Date(),
    }
    setTasks([...tasks, newTask])
    setTaskCounter(taskCounter + 1)
    setInputValue('')
  }
}
```

### Why This Works

✅ **Collision-proof** - UUIDs are statistically impossible to duplicate  
✅ **Scalable** - Works with 10 tasks or 10 million tasks  
✅ **Industry standard** - Used in databases and APIs worldwide  
✅ **Prevents data loss** - No more accidental mass deletions

---

## Issue #3: No Input Validation

### The Problem

Look at lines 16-17:

```typescript
const addTask = () => {
  if (inputValue.trim()) {  // ← Only checks if NOT empty
```

This accepts basically anything:
- 10,000 character essay
- Special characters that break layout
- Whitespace-only strings
- Extremely long titles that crash the UI

### The Fix

```typescript
const TASK_TITLE_MIN = 1
const TASK_TITLE_MAX = 100

const validateTaskTitle = (title: string): { isValid: boolean; error?: string } => {
  const trimmed = title.trim()
  
  if (trimmed.length === 0) {
    return { isValid: false, error: 'Task cannot be empty' }
  }
  
  if (trimmed.length < TASK_TITLE_MIN) {
    return { isValid: false, error: 'Task too short' }
  }
  
  if (trimmed.length > TASK_TITLE_MAX) {
    return { isValid: false, error: `Task must be under ${TASK_TITLE_MAX} characters` }
  }
  
  // Check for only whitespace
  if (!/\S/.test(trimmed)) {
    return { isValid: false, error: 'Task cannot be only spaces' }
  }
  
  return { isValid: true }
}

const [error, setError] = useState<string | null>(null)

const addTask = () => {
  const validation = validateTaskTitle(inputValue)
  
  if (!validation.isValid) {
    setError(validation.error)
    return
  }
  
  const newTask: Task = {
    id: uuidv4(),
    title: sanitizeInput(inputValue),
    column: 'now',
    createdAt: new Date(),
  }
  setTasks([...tasks, newTask])
  setInputValue('')
  setError(null)  // Clear error on success
}
```

In the JSX:

```typescript
{error && <div className="error">{error}</div>}
```

### Why This Works

✅ **Prevents bad data** - Stops junk from entering the system  
✅ **Better UX** - Users know what went wrong  
✅ **Protects layout** - Long titles won't break the design  
✅ **Catches edge cases** - Whitespace-only strings, special characters, etc.

---

# 🟡 PERFORMANCE TRAPS

## Issue #4: Inline Functions Create New Instances Every Render

### The Problem

Look at lines 70-72:

```typescript
onChange={(e) => setInputValue(e.target.value)}
```

And lines 85-87:

```typescript
onDrop={() => handleDrop(column)}
```

And line 100:

```typescript
onDragStart={() => handleDragStart(task)}
```

And line 118:

```typescript
onClick={() => deleteTask(task.id)}
```

**Why this matters:**

Every time the component renders:
1. A NEW function object is created for `onChange`
2. A NEW function object is created for `onDrop`
3. A NEW function object is created for `onDragStart`
4. etc.

React sees "new function!" and might re-render child components unnecessarily.

**Real impact:** With 1000 tasks, the page gets sluggish because React keeps thinking everything changed.

### The Fix

**Use `useCallback` to memoize functions:**

```typescript
import { useState, useCallback } from 'react'

function App() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [inputValue, setInputValue] = useState('')
  const [draggedTask, setDraggedTask] = useState<Task | null>(null)

  // Memoize handleInputChange - same function object each render
  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value)
  }, [])  // ← Empty array: never recreate this function

  // Memoize addTask
  const addTask = useCallback(() => {
    if (inputValue.trim()) {
      const newTask: Task = {
        id: uuidv4(),
        title: sanitizeInput(inputValue),
        column: 'now',
        createdAt: new Date(),
      }
      setTasks(prev => [...prev, newTask])  // Use callback form!
      setInputValue('')
    }
  }, [inputValue])  // ← Recreate only if inputValue changes

  // Memoize deleteTask
  const deleteTask = useCallback((id: string) => {
    setTasks(prev => prev.filter(task => task.id !== id))
  }, [])

  // Memoize handleDragStart
  const handleDragStart = useCallback((task: Task) => {
    setDraggedTask(task)
  }, [])

  // Memoize handleDragOver
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
  }, [])

  // Memoize handleDrop
  const handleDrop = useCallback((column: 'now' | 'soon' | 'later') => {
    if (draggedTask) {
      setTasks(prev =>
        prev.map(task =>
          task.id === draggedTask.id ? { ...task, column } : task
        )
      )
      setDraggedTask(null)
    }
  }, [draggedTask])

  // Rest of component...
}
```

In the JSX, just use the memoized functions directly:

```typescript
<input
  type="text"
  value={inputValue}
  onChange={handleInputChange}  // ← Same object, React doesn't re-render
  ...
/>

<button onClick={addTask}>Add</button>

{(['now', 'soon', 'later'] as const).map((column) => (
  <div
    key={column}
    onDragOver={handleDragOver}  // ← Same object, no re-render
    onDrop={() => handleDrop(column)}  // Still need arrow function for params
  >
```

### Why This Works

✅ **Fewer re-renders** - React doesn't think functions "changed"  
✅ **Faster with many tasks** - Less wasted work  
✅ **Better memory** - Functions aren't recreated constantly  
✅ **Professional optimization** - This is standard React practice

---

## Issue #5: Missing useState Callback Form

### The Problem

Look at lines 23-24:

```typescript
setTasks([...tasks, newTask])
setInputValue('')
```

And line 30:

```typescript
setTasks(tasks.filter(task => task.id !== id))
```

**Why this can be a problem:**

State updates might batch, and if `tasks` gets stale during concurrent updates, you might lose data. The "callback form" of `setState` is safer.

### The Fix

**Always use the callback form of setState:**

```typescript
// Before (potentially buggy)
setTasks([...tasks, newTask])

// After (safe)
setTasks(prev => [...prev, newTask])
```

**Before (potentially buggy)**
```typescript
const deleteTask = (id: string) => {
  setTasks(tasks.filter(task => task.id !== id))
}
```

**After (safe)**
```typescript
const deleteTask = useCallback((id: string) => {
  setTasks(prev => prev.filter(task => task.id !== id))
}, [])
```

**Before (potentially buggy)**
```typescript
const handleDrop = (column: 'now' | 'soon' | 'later') => {
  if (draggedTask) {
    setTasks(
      tasks.map(task =>
        task.id === draggedTask.id ? { ...task, column } : task
      )
    )
    setDraggedTask(null)
  }
}
```

**After (safe)**
```typescript
const handleDrop = useCallback((column: 'now' | 'soon' | 'later') => {
  setDraggedTask(prevDraggedTask => {
    if (prevDraggedTask) {
      setTasks(prevTasks =>
        prevTasks.map(task =>
          task.id === prevDraggedTask.id ? { ...task, column } : task
        )
      )
      return null
    }
    return prevDraggedTask
  })
}, [])
```

### Why This Works

✅ **Race condition safe** - Uses latest state, not stale closures  
✅ **Batched updates work** - React can batch state updates safely  
✅ **Future-proof** - Works with concurrent features  
✅ **Professional standard** - React docs recommend this

---

## Issue #6: No Debouncing on Input

### The Problem

Look at lines 70-72:

```typescript
onChange={(e) => setInputValue(e.target.value)}
```

**The issue:** Every keystroke triggers a state update. If you had 1000 tasks displayed and each one filtered based on input, this could cause lag.

While not critical for THIS app (it's small), it's a bad habit.

### The Fix

```typescript
import { useCallback, useRef, useEffect } from 'react'

function App() {
  // ... other state ...
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null)

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    
    // Clear previous timeout
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
    }
    
    // Set new timeout
    debounceTimerRef.current = setTimeout(() => {
      setInputValue(value)
    }, 300)  // Wait 300ms after user stops typing
  }, [])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
    }
  }, [])

  // Or use a library:
  // import { useDebouncedValue } from 'use-debounce'
  // const [debouncedInput] = useDebouncedValue(inputValue, 300)
}
```

### Why This Works

✅ **Fewer updates** - Waits until user stops typing  
✅ **Smoother UX** - No lag when searching/filtering  
✅ **Less data processing** - Especially important with validation  
✅ **Professional standard** - Used in Google, Facebook, etc.

---

# 🔵 ACCESSIBILITY ISSUES

## Issue #7: No Keyboard Navigation for Drag & Drop

### The Problem

Look at lines 97-100:

```typescript
<div
  key={task.id}
  draggable
  onDragStart={() => handleDragStart(task)}
```

**The issue:** Only mouse users can drag. Keyboard users are stuck!

Users with:
- Motor impairments (can't use mouse)
- Using mobile/tablet
- Using screen readers
- Using keyboard shortcuts

...can't move tasks at all. This is a **serious accessibility failure**.

### The Fix

```typescript
import { useState } from 'react'

function App() {
  // ... existing state ...
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null)

  // Handle moving selected task
  const moveTaskWithKeyboard = useCallback((direction: 'left' | 'right') => {
    if (!selectedTaskId) return

    const columns = ['now', 'soon', 'later'] as const
    const task = tasks.find(t => t.id === selectedTaskId)
    if (!task) return

    const currentIndex = columns.indexOf(task.column)
    let newIndex = currentIndex

    if (direction === 'left' && currentIndex > 0) {
      newIndex = currentIndex - 1
    } else if (direction === 'right' && currentIndex < columns.length - 1) {
      newIndex = currentIndex + 1
    }

    const newColumn = columns[newIndex]
    setTasks(prev =>
      prev.map(t =>
        t.id === selectedTaskId ? { ...t, column: newColumn } : t
      )
    )
  }, [selectedTaskId, tasks])

  // Handle keyboard shortcuts
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (!selectedTaskId) return

    if (e.key === 'ArrowLeft') {
      e.preventDefault()
      moveTaskWithKeyboard('left')
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      moveTaskWithKeyboard('right')
    } else if (e.key === 'Delete') {
      e.preventDefault()
      deleteTask(selectedTaskId)
      setSelectedTaskId(null)
    }
  }, [selectedTaskId, moveTaskWithKeyboard, deleteTask])

  return (
    <div className="app" onKeyDown={handleKeyDown} tabIndex={0}>
      {/* ... rest of JSX ... */}

      {getTasksByColumn(column).map((task) => (
        <div
          key={task.id}
          draggable
          onDragStart={() => handleDragStart(task)}
          onClick={() => setSelectedTaskId(task.id)}  // ← Select with click
          onKeyDown={(e) => {  // ← Select with keyboard
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              setSelectedTaskId(task.id)
            }
          }}
          role="button"  // ← Tells screen readers this is interactive
          tabIndex={0}   // ← Make focusable with Tab key
          className={`task ${selectedTaskId === task.id ? 'selected' : ''}`}
          aria-selected={selectedTaskId === task.id}  // ← Accessibility
          aria-label={`${task.title} task in ${task.column}. Press left/right arrows to move, Delete to remove.`}
        >
          {/* ... task content ... */}
        </div>
      ))}
    </div>
  )
}
```

In CSS:

```css
.task {
  /* ... existing styles ... */
  outline: none;
}

.task:focus {
  outline: 2px solid #2c2c2c;
  outline-offset: 2px;
}

.task.selected {
  background-color: #e8d4c4;
  box-shadow: 0 0 0 2px #2c2c2c;
}
```

### Why This Works

✅ **Keyboard accessible** - All users can move tasks  
✅ **Screen reader friendly** - Clear labels and roles  
✅ **Follows WCAG standards** - Legal requirement in many places  
✅ **Better UX for everyone** - Power users love keyboard shortcuts

---

## Issue #8: Missing ARIA Labels and Semantic HTML

### The Problem

Look at line 109:

```typescript
<p className="task-title">{task.title}</p>
```

And line 117-119:

```typescript
<button
  onClick={() => deleteTask(task.id)}
  className="delete-btn"
>
  ×
</button>
```

**The issues:**

1. Screen reader reads "paragraph" - no context about what it is
2. Delete button just says "×" - not descriptive
3. No semantic structure for screen readers
4. No labels for input field

### The Fix

```typescript
<div
  key={task.id}
  draggable
  onDragStart={() => handleDragStart(task)}
  role="listitem"  // ← Tell screen reader this is a list item
  aria-label={`${task.title} task in ${task.column} column, created at ${formatTime(task.createdAt)}`}
  className="task"
  tabIndex={0}
>
  <div className="task-content">
    <p className="task-title">
      {task.title}
    </p>
    <div className="task-meta" aria-label="Task metadata">
      <span className="task-column" aria-label={`Column: ${task.column}`}>
        {task.column}
      </span>
      <span 
        className="task-time"
        aria-label={`Created at ${formatTime(task.createdAt)}`}
      >
        {formatTime(task.createdAt)}
      </span>
    </div>
  </div>
  <button
    onClick={() => deleteTask(task.id)}
    className="delete-btn"
    aria-label={`Delete ${task.title} task`}  // ← Descriptive label!
    title={`Delete ${task.title}`}  // ← Tooltip on hover
  >
    ×
  </button>
</div>
```

For the input field:

```typescript
<div className="input-container">
  <label htmlFor="task-input" className="sr-only">
    Enter a new task
  </label>
  <input
    id="task-input"  // ← Connect label to input
    type="text"
    value={inputValue}
    onChange={handleInputChange}
    onKeyPress={(e) => {
      if (e.key === 'Enter') addTask()
    }}
    placeholder="Add a new task..."
    className="input"
    aria-describedby="task-help"  // ← Add help text
  />
  <span id="task-help" className="sr-only">
    Enter your task and press Enter or click Add. Max 100 characters.
  </span>
  <button onClick={addTask} className="add-btn">
    Add
  </button>
</div>
```

CSS for screen-reader-only content:

```css
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border-width: 0;
}
```

### Why This Works

✅ **Screen readers understand** - Proper semantic structure  
✅ **Keyboard navigation** - Focus indicators, proper roles  
✅ **Inclusive by design** - Works for everyone  
✅ **Legal compliance** - Meets ADA/WCAG requirements

---

## Issue #9: No Focus Management

### The Problem

When you delete a task, focus stays in the void - users don't know where they are. When you add a task, focus is still in the input field (good) but there's no feedback.

### The Fix

```typescript
import { useRef } from 'react'

function App() {
  const deleteButtonRef = useRef<HTMLButtonElement | null>(null)
  const addButtonRef = useRef<HTMLButtonElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)

  const deleteTask = useCallback((id: string) => {
    setTasks(prev => prev.filter(task => task.id !== id))
    // Return focus to delete button or Add button
    setTimeout(() => {
      addButtonRef.current?.focus()
    }, 100)
  }, [])

  const addTask = useCallback(() => {
    if (inputValue.trim()) {
      const newTask: Task = {
        id: uuidv4(),
        title: sanitizeInput(inputValue),
        column: 'now',
        createdAt: new Date(),
      }
      setTasks(prev => [...prev, newTask])
      setInputValue('')
      
      // Clear and refocus input for next task
      setTimeout(() => {
        inputRef.current?.focus()
        inputRef.current?.select()  // Select all for easy clearing
      }, 100)
    }
  }, [inputValue])

  return (
    <div className="app">
      <div className="header">
        <h1>Wahala Sorter</h1>
        <div className="input-container">
          <label htmlFor="task-input">Add a new task:</label>
          <input
            ref={inputRef}
            id="task-input"
            type="text"
            value={inputValue}
            onChange={handleInputChange}
            onKeyPress={(e) => {
              if (e.key === 'Enter') addTask()
            }}
            placeholder="e.g., 'Buy groceries'"
            className="input"
          />
          <button 
            ref={addButtonRef}
            onClick={addTask} 
            className="add-btn"
            aria-label="Add task"
          >
            Add
          </button>
        </div>
      </div>
    </div>
  )
}
```

### Why This Works

✅ **Users know where they are** - Clear focus movement  
✅ **Keyboard users stay on track** - Don't need mouse to find next element  
✅ **Faster workflow** - Can add multiple tasks without moving hands  
✅ **Professional UX** - Sign of thoughtful design

---

## Issue #10: No Error Messaging or Validation Feedback

### The Problem

If the input is empty and you click Add, nothing happens. Users don't know why. This is confusing and frustrating.

### The Fix

```typescript
const [error, setError] = useState<string | null>(null)
const [success, setSuccess] = useState<string | null>(null)

const addTask = useCallback(() => {
  // Clear previous messages
  setError(null)
  setSuccess(null)

  const validation = validateTaskTitle(inputValue)
  
  if (!validation.isValid) {
    setError(validation.error || 'Unable to add task')
    return
  }
  
  const newTask: Task = {
    id: uuidv4(),
    title: sanitizeInput(inputValue),
    column: 'now',
    createdAt: new Date(),
  }
  
  setTasks(prev => [...prev, newTask])
  setInputValue('')
  setSuccess(`Added "${newTask.title}" task`)  // Confirmation!
  
  setTimeout(() => {
    setSuccess(null)
    inputRef.current?.focus()
  }, 2000)
}, [inputValue])

return (
  <div className="app">
    <div className="header">
      <h1>Wahala Sorter</h1>
      
      {error && (
        <div className="error-message" role="alert">
          ❌ {error}
        </div>
      )}
      
      {success && (
        <div className="success-message" role="status">
          ✅ {success}
        </div>
      )}
      
      <div className="input-container">
        {/* ... input field ... */}
      </div>
    </div>
  </div>
)
```

CSS:

```css
.error-message {
  background-color: #ffebee;
  border-left: 4px solid #c62828;
  color: #c62828;
  padding: 12px 16px;
  margin-bottom: 16px;
  border-radius: 4px;
  font-weight: 500;
}

.success-message {
  background-color: #e8f5e9;
  border-left: 4px solid #2e7d32;
  color: #2e7d32;
  padding: 12px 16px;
  margin-bottom: 16px;
  border-radius: 4px;
  font-weight: 500;
}
```

### Why This Works

✅ **Users understand what went wrong** - Clear error messages  
✅ **Confirmation of success** - Users know action worked  
✅ **Screen readers announce** - `role="alert"` and `role="status"` notify assistive tech  
✅ **Better UX** - Feels polished and professional

---

# 🟣 SOFTWARE ENGINEERING VIOLATIONS

## Issue #11: Monolithic Component (No Component Splitting)

### The Problem

Look at lines 10-130 - the entire app is in ONE component!

**Why this is bad:**

- Hard to test (can't test the input separately from the board)
- Hard to reuse (can't use a TaskCard component elsewhere)
- Hard to read (too much code in one place)
- Hard to maintain (changes to one feature affect everything)

### The Fix

**Create separate components:**

**components/TaskInput.tsx**
```typescript
interface TaskInputProps {
  inputValue: string
  onInputChange: (value: string) => void
  onAddTask: () => void
  error: string | null
  success: string | null
}

export const TaskInput = ({
  inputValue,
  onInputChange,
  onAddTask,
  error,
  success,
}: TaskInputProps) => {
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <div className="header">
      <h1>Wahala Sorter</h1>
      {error && <div className="error-message">{error}</div>}
      {success && <div className="success-message">{success}</div>}
      <div className="input-container">
        <label htmlFor="task-input">Add a new task:</label>
        <input
          ref={inputRef}
          id="task-input"
          type="text"
          value={inputValue}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyPress={(e) => {
            if (e.key === 'Enter') onAddTask()
          }}
          placeholder="e.g., 'Buy groceries'"
          className="input"
        />
        <button onClick={onAddTask} className="add-btn">
          Add
        </button>
      </div>
    </div>
  )
}
```

**components/TaskCard.tsx**
```typescript
interface TaskCardProps {
  task: Task
  onDelete: (id: string) => void
  onDragStart: (task: Task) => void
  isSelected?: boolean
  onSelect?: (task: Task) => void
}

export const TaskCard = ({
  task,
  onDelete,
  onDragStart,
  isSelected,
  onSelect,
}: TaskCardProps) => {
  return (
    <div
      draggable
      onDragStart={() => onDragStart(task)}
      onClick={() => onSelect?.(task)}
      role="listitem"
      className={`task ${isSelected ? 'selected' : ''}`}
    >
      <div className="task-content">
        <p className="task-title">{task.title}</p>
        <div className="task-meta">
          <span className="task-column">{task.column}</span>
          <span className="task-time">
            {formatTime(task.createdAt)}
          </span>
        </div>
      </div>
      <button
        onClick={() => onDelete(task.id)}
        className="delete-btn"
        aria-label={`Delete ${task.title}`}
      >
        ×
      </button>
    </div>
  )
}
```

**components/TaskColumn.tsx**
```typescript
interface TaskColumnProps {
  column: 'now' | 'soon' | 'later'
  tasks: Task[]
  onTaskDelete: (id: string) => void
  onTaskDragStart: (task: Task) => void
  onDragOver: (e: React.DragEvent) => void
  onDrop: (column: 'now' | 'soon' | 'later') => void
  selectedTaskId?: string
  onTaskSelect?: (task: Task) => void
}

export const TaskColumn = ({
  column,
  tasks,
  onTaskDelete,
  onTaskDragStart,
  onDragOver,
  onDrop,
  selectedTaskId,
  onTaskSelect,
}: TaskColumnProps) => {
  return (
    <div
      className="column"
      onDragOver={onDragOver}
      onDrop={() => onDrop(column)}
    >
      <h2 className="column-title">
        {column.charAt(0).toUpperCase() + column.slice(1)}
      </h2>
      <div className="tasks-container">
        {tasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            onDelete={onTaskDelete}
            onDragStart={onTaskDragStart}
            isSelected={task.id === selectedTaskId}
            onSelect={onTaskSelect}
          />
        ))}
      </div>
    </div>
  )
}
```

**App.tsx (Now much cleaner!)**
```typescript
import { useState, useCallback } from 'react'
import { TaskInput } from './components/TaskInput'
import { TaskColumn } from './components/TaskColumn'
import './App.css'

interface Task {
  id: string
  title: string
  column: 'now' | 'soon' | 'later'
  createdAt: Date
}

function App() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [inputValue, setInputValue] = useState('')
  const [draggedTask, setDraggedTask] = useState<Task | null>(null)
  const [error, setError] = useState<string | null>(null)

  // ... handlers ...

  return (
    <div className="app">
      <TaskInput
        inputValue={inputValue}
        onInputChange={setInputValue}
        onAddTask={addTask}
        error={error}
        success={success}
      />

      <div className="board">
        {(['now', 'soon', 'later'] as const).map((column) => (
          <TaskColumn
            key={column}
            column={column}
            tasks={getTasksByColumn(column)}
            onTaskDelete={deleteTask}
            onTaskDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
          />
        ))}
      </div>
    </div>
  )
}

export default App
```

### Why This Works

✅ **Easy to test** - Test TaskCard independently from App  
✅ **Easy to reuse** - Use TaskCard in other components  
✅ **Easy to read** - Each component has one job  
✅ **Easy to maintain** - Changes to TaskCard don't affect App  
✅ **Professional** - This is how real apps are structured

---

## Issue #12: Magic Strings Not in Constants

### The Problem

Look at line 84:

```typescript
{(['now', 'soon', 'later'] as const).map((column) => (
```

The strings 'now', 'soon', 'later' are scattered throughout:
- Line 84
- Line 52 (type)
- Line 41 (type)
- Line 93

**If you want to rename 'soon' to 'upcoming':**
- Need to find and change in 4 places
- Risk missing one and having bugs
- Hard to maintain

### The Fix

Create a constants file:

**constants/columns.ts**
```typescript
export const COLUMNS = {
  NOW: 'now',
  SOON: 'soon',
  LATER: 'later',
} as const

export const COLUMN_NAMES = [
  COLUMNS.NOW,
  COLUMNS.SOON,
  COLUMNS.LATER,
] as const

export type ColumnType = typeof COLUMN_NAMES[number]

export const COLUMN_LABELS: Record<ColumnType, string> = {
  [COLUMNS.NOW]: 'Now',
  [COLUMNS.SOON]: 'Soon',
  [COLUMNS.LATER]: 'Later',
}
```

Use throughout the app:

```typescript
import { COLUMNS, COLUMN_NAMES, ColumnType, COLUMN_LABELS } from './constants/columns'

interface Task {
  id: string
  title: string
  column: ColumnType  // ← Type-safe!
  createdAt: Date
}

function App() {
  // ...

  return (
    <div className="board">
      {COLUMN_NAMES.map((column) => (
        <TaskColumn
          key={column}
          column={column}
          tasks={getTasksByColumn(column)}
          // ...
        />
      ))}
    </div>
  )
}
```

**TaskColumn.tsx**
```typescript
import { COLUMN_LABELS } from '../constants/columns'

export const TaskColumn = ({ column, ... }: TaskColumnProps) => {
  return (
    <div className="column" ...>
      <h2 className="column-title">
        {COLUMN_LABELS[column]}  // ← Automatic labels!
      </h2>
      {/* ... */}
    </div>
  )
}
```

### Why This Works

✅ **One place to change** - Rename columns once  
✅ **Type-safe** - TypeScript prevents typos  
✅ **Self-documenting** - Constants explain what values are valid  
✅ **Professional** - Best practice for maintainable code

---

## Issue #13: No Error Handling or Edge Cases

### The Problem

What if:
- Local storage fails?
- API call returns an error?
- User loses internet?
- Tasks list gets corrupted?

Currently, the app just breaks silently.

### The Fix

```typescript
class TaskError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'TaskError'
  }
}

function App() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [error, setError] = useState<string | null>(null)

  const addTask = useCallback(() => {
    try {
      const validation = validateTaskTitle(inputValue)
      
      if (!validation.isValid) {
        throw new TaskError(validation.error || 'Invalid task')
      }

      const newTask: Task = {
        id: uuidv4(),
        title: sanitizeInput(inputValue),
        column: COLUMNS.NOW,
        createdAt: new Date(),
      }

      setTasks(prev => {
        const updated = [...prev, newTask]
        // Validate state
        if (!Array.isArray(updated)) {
          throw new TaskError('Failed to update tasks')
        }
        return updated
      })

      setInputValue('')
      setError(null)
    } catch (err) {
      const message = err instanceof TaskError 
        ? err.message 
        : 'Failed to add task'
      setError(message)
      console.error('Error adding task:', err)
    }
  }, [inputValue])

  const deleteTask = useCallback((id: string) => {
    try {
      if (!id || typeof id !== 'string') {
        throw new TaskError('Invalid task ID')
      }

      setTasks(prev => {
        const updated = prev.filter(task => task.id !== id)
        if (updated.length === prev.length) {
          throw new TaskError('Task not found')
        }
        return updated
      })

      setError(null)
    } catch (err) {
      const message = err instanceof TaskError 
        ? err.message 
        : 'Failed to delete task'
      setError(message)
      console.error('Error deleting task:', err)
    }
  }, [])

  return (
    <div className="app">
      {error && (
        <div className="error-message" role="alert">
          <button 
            onClick={() => setError(null)}
            aria-label="Close error"
          >
            ×
          </button>
          {error}
        </div>
      )}
      {/* ... rest of app ... */}
    </div>
  )
}
```

### Why This Works

✅ **Graceful failures** - App doesn't crash  
✅ **User feedback** - Know what went wrong  
✅ **Debugging** - Console logs help identify issues  
✅ **Professional** - Real apps handle errors

---

## Issue #14: No Data Persistence

### The Problem

Refresh the page and all tasks are gone! The app doesn't remember anything.

### The Fix

```typescript
import { useEffect } from 'react'

const STORAGE_KEY = 'wahala-sorter-tasks'

function App() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Load tasks from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        // Validate structure
        if (Array.isArray(parsed)) {
          setTasks(parsed)
        }
      }
    } catch (err) {
      console.error('Failed to load tasks:', err)
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Save tasks to localStorage whenever they change
  useEffect(() => {
    if (!isLoading) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks))
      } catch (err) {
        console.error('Failed to save tasks:', err)
      }
    }
  }, [tasks, isLoading])

  if (isLoading) {
    return <div className="app"><p>Loading...</p></div>
  }

  // ... rest of app
}
```

### Why This Works

✅ **Data persists** - Tasks survive page refresh  
✅ **Automatic** - Happens in background  
✅ **Safe** - Try-catch prevents crashes  
✅ **Professional** - Users expect this

---

## Issue #15: No Tests

### The Problem

How do you know the code works? You're clicking manually. This doesn't scale.

### The Fix

Create **App.test.tsx**:

```typescript
import { render, screen, fireEvent } from '@testing-library/react'
import App from './App'

describe('Wahala Sorter', () => {
  it('should add a task', () => {
    render(<App />)
    
    const input = screen.getByPlaceholderText('Add a new task...')
    const button = screen.getByText('Add')
    
    fireEvent.change(input, { target: { value: 'Test task' } })
    fireEvent.click(button)
    
    expect(screen.getByText('Test task')).toBeInTheDocument()
    expect(input).toHaveValue('')  // Input cleared
  })

  it('should delete a task', () => {
    render(<App />)
    
    const input = screen.getByPlaceholderText('Add a new task...')
    fireEvent.change(input, { target: { value: 'Delete me' } })
    fireEvent.click(screen.getByText('Add'))
    
    const deleteButtons = screen.getAllByText('×')
    fireEvent.click(deleteButtons[0])
    
    expect(screen.queryByText('Delete me')).not.toBeInTheDocument()
  })

  it('should reject empty input', () => {
    render(<App />)
    
    const button = screen.getByText('Add')
    fireEvent.click(button)
    
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument()
  })
})
```

### Why This Works

✅ **Catch regressions** - Know when you break something  
✅ **Refactor safely** - Change code, tests verify it still works  
✅ **Documentation** - Tests show how to use the app  
✅ **Professional** - Serious projects have tests

---

# Summary: Priority Fix List 🎯

**CRITICAL (Fix first):**
1. ✅ Issue #1 - Input sanitization (XSS vulnerability)
2. ✅ Issue #2 - UUID instead of Date.now() (ID collisions)
3. ✅ Issue #7 - Keyboard navigation (Accessibility)

**IMPORTANT (Fix soon):**
4. ✅ Issue #4 - useCallback (Performance)
5. ✅ Issue #8 - ARIA labels (Accessibility)
6. ✅ Issue #11 - Component splitting (Architecture)

**NICE-TO-HAVE (Fix later):**
7. ✅ Issue #14 - Local storage (UX)
8. ✅ Issue #13 - Error handling (Robustness)
9. ✅ Issue #15 - Tests (Confidence)

---

# The Teaching Moment 📚

This audit isn't meant to criticize the code. It's a **learning opportunity**.

The original code is actually pretty solid for a learning project. The fact that it follows SRP, immutability, and composition means fixing these issues is EASY.

This is the power of clean code:
- **When you write clean code, improvements are easy**
- **When you write messy code, improvements are hard**

Apply these fixes, and you'll have production-ready code that:
- ✅ Works for everyone (accessibility)
- ✅ Performs well (optimization)
- ✅ Is secure (vulnerability fixes)
- ✅ Is maintainable (architecture)
- ✅ Is professional (best practices)

Now go build awesome apps! 🚀
