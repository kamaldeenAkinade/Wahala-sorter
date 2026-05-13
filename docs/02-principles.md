# Software Engineering Principles Used in Wahala Sorter 🏗️

This document explains the professional software engineering principles that were used to build this kanban app. Each principle makes code easier to understand, test, and modify.

---

## 1. Single Responsibility Principle (SRP) ✅

### What It Means
**Each function should do ONE job and do it well.** A function shouldn't try to do multiple things like "add a task AND delete a task AND format time."

It's like a restaurant where one person is a chef, another is a waiter - they don't try to do everything at once.

### Where It's Used

#### Function: `addTask()` (Lines 15-27)
**Job: ONLY add a new task**
```javascript
const addTask = () => {
  if (inputValue.trim()) {
    const newTask: Task = {
      id: Date.now().toString(),
      title: inputValue,
      column: 'now',
      createdAt: new Date(),
    }
    setTasks([...tasks, newTask])
    setInputValue('')
  }
}
```
This function ONLY creates and adds tasks. It doesn't delete, drag, or format.

#### Function: `deleteTask()` (Lines 29-31)
**Job: ONLY delete a task**
```javascript
const deleteTask = (id: string) => {
  setTasks(tasks.filter(task => task.id !== id))
}
```
This function ONLY removes tasks. It doesn't add or drag.

#### Function: `formatTime()` (Lines 57-63)
**Job: ONLY format a date into readable time**
```javascript
const formatTime = (date: Date) => {
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}
```
This function ONLY converts dates to nice-looking times.

#### Function: `handleDragStart()` (Lines 33-35)
**Job: ONLY remember that we started dragging**
```javascript
const handleDragStart = (task: Task) => {
  setDraggedTask(task)
}
```

#### Function: `handleDragOver()` (Lines 37-39)
**Job: ONLY allow the drag operation**
```javascript
const handleDragOver = (e: React.DragEvent) => {
  e.preventDefault()
}
```

#### Function: `handleDrop()` (Lines 41-50)
**Job: ONLY handle dropping a task in a column**
```javascript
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

#### Function: `getTasksByColumn()` (Lines 52-55)
**Job: ONLY filter tasks by column**
```javascript
const getTasksByColumn = (column: 'now' | 'soon' | 'later') => {
  return tasks.filter(task => task.column === column)
}
```

### Why This Matters
✅ **Easy to test** - You can test `formatTime()` independently from `addTask()`  
✅ **Easy to debug** - If task deletion breaks, look at `deleteTask()` only  
✅ **Easy to reuse** - You can use `formatTime()` anywhere in the app  
✅ **Easy to change** - If you want to change HOW we delete, only one place to change

---

## 2. Immutability 🔒

### What It Means
**Don't change data directly. Create NEW data instead.** It's like making a copy of a document instead of writing on the original.

This prevents bugs where changing data in one place accidentally breaks something somewhere else.

### Where It's Used

#### Creating New Array (Line 24)
```javascript
setTasks([...tasks, newTask])
```
**What's happening:**
- `...tasks` = "Copy all existing tasks"
- `, newTask` = "Plus add the new one"
- `[...]` = Create a BRAND NEW array

**Why not do this:** ❌
```javascript
tasks.push(newTask)  // Bad! Mutates the original
```

#### Deleting With Filter (Line 30)
```javascript
setTasks(tasks.filter(task => task.id !== id))
```
**What's happening:**
- `filter()` creates a NEW array
- Keeps only tasks that DON'T match the ID
- Original `tasks` array is never touched

**Why not do this:** ❌
```javascript
tasks.splice(index, 1)  // Bad! Mutates the original
```

#### Updating With Map (Lines 44-48)
```javascript
setTasks(
  tasks.map(task =>
    task.id === draggedTask.id ? { ...task, column } : task
  )
)
```
**What's happening:**
- `map()` creates a NEW array
- For the dragged task: `{ ...task, column }` creates a NEW object with updated column
- For other tasks: keeps them unchanged
- Original objects are never mutated

**Why not do this:** ❌
```javascript
const taskToUpdate = tasks[0]
taskToUpdate.column = 'soon'  // Bad! Mutates the original
```

#### Creating New Objects (Lines 18-23)
```javascript
const newTask: Task = {
  id: Date.now().toString(),
  title: inputValue,
  column: 'now',
  createdAt: new Date(),
}
```
**What's happening:**
- Create a completely NEW task object
- Never modifying existing tasks

### Why This Matters
✅ **Prevents bugs** - You can't accidentally break old data  
✅ **React works better** - React detects changes by comparing new vs old references  
✅ **Easier to track changes** - You can see exactly what changed  
✅ **Thread-safe** - Safe to use in complex apps with multiple operations

---

## 3. Separation of Concerns 🔀

### What It Means
**Keep different types of code in different places.** Logic goes in JavaScript, styling in CSS, structure in HTML.

It's like a kitchen where cooking (logic), plating (styling), and serving (HTML) happen in different areas.

### Where It's Used

#### JavaScript Logic (Lines 1-130)
```javascript
// In App.tsx - handles all the logic
const addTask = () => { ... }
const deleteTask = () => { ... }
// etc.
```

#### CSS Styling (App.css)
```css
/* All styling lives in App.css */
.app { display: flex; ... }
.column { flex: 0 0 320px; ... }
.task { display: flex; ... }
```

#### HTML Structure (Lines 65-119)
```javascript
// In App.tsx - describes the structure
return (
  <div className="app">
    <div className="header">
      ...
    </div>
    <div className="board">
      ...
    </div>
  </div>
)
```

#### Separate Imports (Lines 1-2)
```javascript
import { useState } from 'react'  // Logic library
import './App.css'                // Styling
```

### Why This Matters
✅ **Easy to find things** - If it's a bug in colors, look in CSS. If it's a logic bug, look in JavaScript  
✅ **Easy to reuse** - CSS can be used by multiple components  
✅ **Easy to modify** - Change design without touching logic  
✅ **Professional** - This is how real apps are organized

---

## 4. Composition Pattern 🧩

### What It Means
**Build big things from small reusable pieces.** Instead of writing three different columns, write ONE column template and reuse it three times.

It's like building with LEGO - you have one brick type and snap them together.

### Where It's Used

#### Composing Three Columns (Lines 84-119)
```javascript
{(['now', 'soon', 'later'] as const).map((column) => (
  <div key={column} className="column" ...>
    <h2 className="column-title">
      {column.charAt(0).toUpperCase() + column.slice(1)}
    </h2>
    <div className="tasks-container">
      {getTasksByColumn(column).map((task) => (
        // Draw each task
      ))}
    </div>
  </div>
))}
```

**What's happening:**
- ONE template: `<div className="column">...</div>`
- Reused THREE times: 'now', 'soon', 'later'
- Each gets the same structure but different data

**Why not do this:** ❌
```javascript
// Bad! Repetitive
<div className="column">
  <h2>Now</h2>
  ...
</div>
<div className="column">
  <h2>Soon</h2>
  ...
</div>
<div className="column">
  <h2>Later</h2>
  ...
</div>
```

#### Composing Tasks (Lines 95-115)
```javascript
{getTasksByColumn(column).map((task) => (
  <div key={task.id} draggable ... className="task">
    <div className="task-content">
      <p className="task-title">{task.title}</p>
      <div className="task-meta">
        <span className="task-column">{column}</span>
        <span className="task-time">{formatTime(task.createdAt)}</span>
      </div>
    </div>
    <button onClick={() => deleteTask(task.id)} className="delete-btn">
      ×
    </button>
  </div>
))}
```

**What's happening:**
- ONE template: `<div className="task">...</div>`
- Reused for EVERY task in the column
- Each task renders the same way

### Why This Matters
✅ **Less code** - Write once, use many times  
✅ **Easier to change** - Update the template once, changes everywhere  
✅ **Consistent** - All columns look the same, all tasks look the same  
✅ **Scales well** - Adding 100 tasks? No problem! Same template

---

## 5. DRY - Don't Repeat Yourself 🚫🔄

### What It Means
**If you write the same code twice, put it in a function instead.** Don't copy-paste the same logic.

It's like: don't write out the recipe for pizza twice; write it once and use it whenever you want pizza.

### Where It's Used

#### Filtering Logic (Line 52-55, used in Line 95)
**Function Definition:**
```javascript
const getTasksByColumn = (column: 'now' | 'soon' | 'later') => {
  return tasks.filter(task => task.column === column)
}
```

**Usage in rendering (Line 95):**
```javascript
{getTasksByColumn(column).map((task) => (
  // render each task
))}
```

**Why not do this:** ❌
```javascript
// Bad! If you need to filter by column 3 times, you copy paste
const nowTasks = tasks.filter(task => task.column === 'now')
const soonTasks = tasks.filter(task => task.column === 'soon')
const laterTasks = tasks.filter(task => task.column === 'later')
```

#### Time Formatting (Lines 57-63, used in Line 112)
**Function Definition:**
```javascript
const formatTime = (date: Date) => {
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}
```

**Usage (Line 112):**
```javascript
<span className="task-time">
  {formatTime(task.createdAt)}
</span>
```

**Why not do this:** ❌
```javascript
// Bad! If you need to format time 5 times, you repeat this everywhere
const time = task.createdAt.toLocaleTimeString('en-US', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})
```

### Why This Matters
✅ **Fix once, works everywhere** - Fix the bug in `formatTime()` once, it's fixed for all tasks  
✅ **Easier to maintain** - Update the time format once, changes everywhere  
✅ **Less code** - Smaller file size  
✅ **Professional** - Sign of clean code

---

## 6. Declarative Programming 📋

### What It Means
**Describe WHAT you want, not HOW to do it.** React is declarative - you say "here's what the screen should look like" and React figures out how to make it happen.

It's like saying "I want a pizza" instead of "First get flour, then add water, then knead..."

### Where It's Used

#### Rendering the UI (Lines 65-119)
```javascript
return (
  <div className="app">
    <div className="header">
      <h1>Wahala Sorter</h1>
      <div className="input-container">
        <input ... />
        <button onClick={addTask} ...>Add</button>
      </div>
    </div>
    <div className="board">
      {(['now', 'soon', 'later'] as const).map((column) => (
        // Draw columns
      ))}
    </div>
  </div>
)
```

**What's happening:**
- We DECLARE "Here's what the UI should look like"
- We say "Put a header here, a board here"
- We say "The header should have a title and input"
- React handles all the HOW (DOM updates, rendering, etc.)

**Why not do this (Imperative):** ❌
```javascript
// Bad! Telling React HOW to do it
const app = document.createElement('div')
app.className = 'app'
const header = document.createElement('div')
header.className = 'header'
app.appendChild(header)
// ... lots more manual DOM manipulation
```

### Why This Matters
✅ **Easier to understand** - Read it like a description of the screen  
✅ **Automatic optimization** - React handles re-rendering efficiently  
✅ **Easier to modify** - Change what you WANT, not the HOW  
✅ **Professional** - React is specifically designed to be declarative

---

## 7. Type Safety (TypeScript) 🛡️

### What It Means
**Define the shape of your data upfront.** Tell the program "a Task has these properties with these types" so it catches errors BEFORE running.

It's like a checklist: "Task must have: ID (text), title (text), column (one of three options), time (date)"

### Where It's Used

#### Task Interface (Lines 5-8)
```typescript
interface Task {
  id: string
  title: string
  column: 'now' | 'soon' | 'later'
  createdAt: Date
}
```

**What's this saying:**
- Every Task MUST have these 4 properties
- `id` must be a string
- `title` must be a string
- `column` must be EXACTLY one of: 'now', 'soon', or 'later'
- `createdAt` must be a Date

**If someone tries this:** ❌
```javascript
const badTask = {
  id: 123,  // Wrong type! Should be string
  title: 'eat pizza',
  column: 'tomorrow',  // Wrong! Not in the list
  // Missing createdAt!
}
```

TypeScript will show an error BEFORE the code runs!

#### State Type Annotations
```javascript
const [tasks, setTasks] = useState<Task[]>([])
```
**Says:** "tasks is an array of Task objects"

```javascript
const [inputValue, setInputValue] = useState<string>('')
```
**Says:** "inputValue is a string"

```javascript
const [draggedTask, setDraggedTask] = useState<Task | null>(null)
```
**Says:** "draggedTask is either a Task or nothing (null)"

#### Function Parameter Types
```javascript
const deleteTask = (id: string) => {
  // ...
}
```
**Says:** "deleteTask takes a string as input"

```javascript
const handleDragOver = (e: React.DragEvent) => {
  // ...
}
```
**Says:** "handleDragOver gets a React drag event"

### Why This Matters
✅ **Catches errors early** - Before your app breaks  
✅ **Auto-complete works** - Your editor knows what properties exist  
✅ **Documentation** - Type definitions show what data looks like  
✅ **Refactoring is safe** - Change a type and the editor shows you everywhere it breaks  
✅ **Professional** - TypeScript is used in most real companies

---

## 8. Single Source of Truth 📍

### What It Means
**Store each piece of data in ONLY ONE place.** All truth comes from the state (hooks), and the UI is generated from that state.

It's like a single database - if you need to know about tasks, there's ONE place to look.

### Where It's Used

#### All State in Hooks (Lines 11-13)
```javascript
const [tasks, setTasks] = useState<Task[]>([])
const [inputValue, setInputValue] = useState<string>('')
const [draggedTask, setDraggedTask] = useState<Task | null>(null)
```

**What's happening:**
- The ONLY source of truth for tasks: `tasks` state
- The ONLY source of truth for input: `inputValue` state
- The ONLY source of truth for dragging: `draggedTask` state

#### UI Derives From State (Lines 65-119)
```javascript
return (
  <div className="app">
    {/* UI is built from tasks state */}
    {(['now', 'soon', 'later'] as const).map((column) => (
      // ...
      {getTasksByColumn(column).map((task) => (
        // Each task is rendered from the tasks state
        <p className="task-title">{task.title}</p>
        // ...
      ))}
    ))}
  </div>
)
```

**What's happening:**
- The UI reads from `tasks` state
- When `tasks` changes, the UI automatically updates
- There's no separate copy of tasks somewhere else

### Why This Matters
✅ **No conflicting data** - You can't have one part saying "5 tasks" and another saying "3 tasks"  
✅ **Predictable** - You always know where the truth is  
✅ **Easy to debug** - If data is wrong, look at the state  
✅ **Automatic sync** - Change state, UI updates instantly

---

## 9. Reusability ♻️

### What It Means
**Write functions that can be used in many places, not just one place.** A function should work whenever you need it.

It's like a wrench - you can use it to tighten ANY bolt, not just one specific bolt.

### Where It's Used

#### formatTime() is Reusable (Lines 57-63)
```javascript
const formatTime = (date: Date) => {
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}
```

**Can be used:** 
- In current code (Line 112) to show task creation time
- In future code to show task update time
- In future code to show task completion time
- Anywhere we need to format a date

#### getTasksByColumn() is Reusable (Lines 52-55)
```javascript
const getTasksByColumn = (column: 'now' | 'soon' | 'later') => {
  return tasks.filter(task => task.column === column)
}
```

**Can be used:**
- To render tasks in each column (Line 95)
- To count tasks in each column (future feature)
- To export tasks from one column (future feature)
- To check if a column has tasks

### Why This Matters
✅ **Save time** - Write once, use many times  
✅ **Easy to extend** - Add features by reusing functions  
✅ **Professional** - Real code is built from reusable functions  
✅ **Less bugs** - Tested once, works everywhere

---

## 10. Parameter-Based Design 🎁

### What It Means
**Functions take parameters instead of reaching into the global scope.** Pass data IN, get results OUT. Don't reach "outside" the function.

It's like: "Here's the ingredients (parameters), make me the recipe (return value)" instead of "Go find random stuff in the kitchen."

### Where It's Used

#### deleteTask Takes a Parameter (Lines 29-31)
```javascript
const deleteTask = (id: string) => {
  setTasks(tasks.filter(task => task.id !== id))
}
```

**What's happening:**
- Function takes `id` as a parameter
- Uses that parameter to decide what to delete
- Doesn't search for a global "selectedTaskId"

**Usage (Line 118):**
```javascript
onClick={() => deleteTask(task.id)}
```
**We're passing the task's ID in**

#### handleDrop Takes a Parameter (Lines 41-50)
```javascript
const handleDrop = (column: 'now' | 'soon' | 'later') => {
  // ...
}
```

**What's happening:**
- Takes which column we're dropping into as a parameter
- Usage (Line 87): `onDrop={() => handleDrop(column)}`
- We're passing the column name

#### getTasksByColumn Takes a Parameter (Lines 52-55)
```javascript
const getTasksByColumn = (column: 'now' | 'soon' | 'later') => {
  return tasks.filter(task => task.column === column)
}
```

**What's happening:**
- Takes which column to filter by as a parameter
- Usage (Line 95): `getTasksByColumn(column)`
- Different results for different inputs

#### formatTime Takes a Parameter (Lines 57-63)
```javascript
const formatTime = (date: Date) => {
  return date.toLocaleTimeString('en-US', {...})
}
```

**What's happening:**
- Takes the date to format as a parameter
- Usage (Line 112): `formatTime(task.createdAt)`
- Different output for different dates

### Why This Matters
✅ **Reusable** - Same function works with different inputs  
✅ **Testable** - Easy to test with different parameters  
✅ **No side effects** - Function doesn't secretly change global stuff  
✅ **Professional** - This is how functions should be designed

---

## Summary: All Principles Working Together 🎯

Here's how these principles work together:

1. **SRP** - Each function does one job
2. **Immutability** - We never mutate data, we create new data
3. **Separation of Concerns** - Logic in .tsx, styling in .css, structure in JSX
4. **Composition** - Build big UI from small reusable pieces
5. **DRY** - Don't repeat code, put it in functions
6. **Declarative** - Describe what we want, React does the rest
7. **Type Safety** - TypeScript catches bugs before they happen
8. **Single Source of Truth** - All state in hooks, UI derives from it
9. **Reusability** - Functions work in many places
10. **Parameters** - Functions take inputs instead of reaching globally

**Together they create:**
- ✅ Easy to read
- ✅ Easy to test
- ✅ Easy to change
- ✅ Professional quality
- ✅ Ready to scale

---

## Real-World Impact 💪

When you follow these principles:

**Scenario 1: Bug in task creation**
- You only need to look at `addTask()` function
- You know it won't affect deletion or dragging
- Takes 5 minutes to fix

**Scenario 2: Add a new feature**
- You can reuse `formatTime()` for the new feature
- You can reuse the `.map()` pattern for rendering
- Takes 20 minutes instead of 2 hours

**Scenario 3: Onboard new developer**
- They can understand each function independently
- Type safety shows them what data looks like
- They can modify code confidently

**Scenario 4: Add 1000 tasks**
- Composition means ONE template renders all
- Immutability means React updates efficiently
- App still runs smoothly

---

## The Takeaway 🎓

This Wahala Sorter app, while simple, follows the SAME principles used in huge apps like Netflix, Uber, Facebook, and Google.

These aren't "nice-to-have" things - they're the FOUNDATION of professional software engineering.

Master these principles, and you can build anything! 🚀
