**Prediction**
if the task input is not imported into App.tsx the code will display blank
import { TaskColumn } from './components/TaskColumn';

**The Change**
Remove TaskColumn import

**The Actual Result**
The code actually ran but it displayed error when trying to add a task.

**Lesson from the Gap**
Components are standalone and one not working might not affect another if they are not dependent on each other.