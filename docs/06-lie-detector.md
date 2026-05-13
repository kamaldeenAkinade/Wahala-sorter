# Lie Detector: Wahala Sorter Code

Below are five statements about the code in `App.tsx`. Four are true, and one is a lie. Can you spot the false one?

---

1. The app uses React's `useState` hook to manage the list of tasks, the input value, and the currently dragged task.

2. When a new task is added, it is always placed in the "now" column and given a timestamp of when it was created.

3. The `deleteTask` function removes a task from the list by filtering out the task with the matching ID.

4. The app uses a third-party library to generate unique IDs for each new task.

5. The drag-and-drop functionality is implemented using the native HTML5 drag API, allowing users to move tasks between columns.

---

**My Guess**
The lie is no 4. The app didn't use any third-party library because there is no library imported for that and the app uses the date converted to string as the id.

---
**AI's Answer:**

The lie is **no. 4**: "The app uses a third-party library to generate unique IDs for each new task."

**Explanation:** The app does **not** use any third-party library for generating IDs. Instead, it uses the current date converted to a string as the task ID. There are no external libraries imported for this purpose in the code.
