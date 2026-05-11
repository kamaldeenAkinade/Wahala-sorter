import { useState } from 'react'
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

  const deleteTask = (id: string) => {
    setTasks(tasks.filter(task => task.id !== id))
  }

  const handleDragStart = (task: Task) => {
    setDraggedTask(task)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
  }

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

  const getTasksByColumn = (column: 'now' | 'soon' | 'later') => {
    return tasks.filter(task => task.column === column)
  }

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
  }

  return (
    <div className="app">
      <div className="header">
        <h1>Wahala Sorter</h1>
        <div className="input-container">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === 'Enter') addTask()
            }}
            placeholder="Add a new task..."
            className="input"
          />
          <button onClick={addTask} className="add-btn">
            Add
          </button>
        </div>
      </div>

      <div className="board">
        {(['now', 'soon', 'later'] as const).map((column) => (
          <div
            key={column}
            className="column"
            onDragOver={handleDragOver}
            onDrop={() => handleDrop(column)}
          >
            <h2 className="column-title">
              {column.charAt(0).toUpperCase() + column.slice(1)}
            </h2>
            <div className="tasks-container">
              {getTasksByColumn(column).map((task) => (
                <div
                  key={task.id}
                  draggable
                  onDragStart={() => handleDragStart(task)}
                  className="task"
                >
                  <div className="task-content">
                    <p className="task-title">{task.title}</p>
                    <div className="task-meta">
                      <span className="task-column">{column}</span>
                      <span className="task-time">
                        {formatTime(task.createdAt)}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => deleteTask(task.id)}
                    className="delete-btn"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default App
