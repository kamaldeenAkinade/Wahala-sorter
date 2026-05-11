# Wahala Sorter

A beautiful, minimal kanban board for organizing tasks across three time horizons: **Now**, **Soon**, and **Later**.

## Features

✨ **Add Tasks** - Create new tasks that automatically appear in the "Now" column  
🎯 **Drag & Drop** - Seamlessly move tasks between columns using native HTML5 drag API  
❌ **Delete Tasks** - Remove tasks with a single click  
⏰ **Timestamps** - Each task displays when it was created  
🎨 **Clean Design** - Flat design with a calm, focused color palette  
📱 **Responsive** - Works on desktop and tablet screens  
💾 **In-Memory State** - No backend required, state lives in React  

## Tech Stack

- **React 18** with TypeScript
- **Vite** - Fast build tool and dev server
- **HTML5 Drag & Drop API** - Native drag-and-drop
- **Plain CSS** - Clean, maintainable styling with CSS variables

## Getting Started

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

The app will be available at `http://localhost:5173/`

### Build for Production

```bash
npm run build
```

### Preview Production Build

```bash
npm run preview
```

## How to Use

1. **Add a Task**: Type in the input field at the top and press Enter or click the "Add" button
2. **Move a Task**: Click and drag any task card to move it between columns
3. **Delete a Task**: Click the "×" button on any task card to remove it
4. **View Task Details**: Each task shows:
   - Task title
   - Current column (Now, Soon, or Later)
   - Timestamp of when it was created (24-hour format)

## Color Palette

The app uses a calm, focused color scheme:

- **Background**: Soft beige (#f5f3f0)
- **Cards**: Clean white (#ffffff)
- **Text**: Dark gray (#2c2c2c)
- **Accents**: Soft pastels for task interactions
- **Delete**: Soft red (#e8c4c4)

## Project Structure

```
src/
├── App.tsx       # Main component with task logic and drag-drop
├── App.css       # Styling for kanban board
└── index.css     # Global styles and variables
```

## Features Explained

### Drag & Drop

Uses the native HTML5 Drag and Drop API for smooth, performant dragging without external libraries.

### Task Management

All state is managed with React hooks (`useState`). Tasks are stored in a simple array with the following structure:

```typescript
interface Task {
  id: string
  title: string
  column: 'now' | 'soon' | 'later'
  createdAt: Date
}
```

### Responsive Design

The layout uses flexbox and includes breakpoints for tablets and mobile devices.

## Future Enhancements

- Local storage persistence
- Task editing
- Task categories/labels
- Keyboard shortcuts
- Dark mode
- Task priority indicators
- Undo/redo functionality
- Multiple boards

## License

MIT
```
