// The task list is kept in the browser, so it is still here after a refresh.
const STORAGE_KEY = "daylist.tasks";

const taskForm = document.querySelector("#task-form");
const taskInput = document.querySelector("#task-input");
const taskList = document.querySelector("#task-list");
const taskCount = document.querySelector("#task-count");
const feedback = document.querySelector("#feedback");
const filterButtons = document.querySelectorAll(".filter-button");
const todayLabel = document.querySelector("#today-label");

let tasks = loadTasks();
let currentFilter = "all";

todayLabel.textContent = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  month: "short",
  day: "numeric"
}).format(new Date());

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  addTask(taskInput.value);
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    currentFilter = button.dataset.filter;

    filterButtons.forEach((filterButton) => {
      filterButton.setAttribute("aria-pressed", String(filterButton === button));
    });

    renderTasks();
  });
});

function loadTasks() {
  try {
    const savedTasks = localStorage.getItem(STORAGE_KEY);
    if (!savedTasks) return [];

    const parsedTasks = JSON.parse(savedTasks);
    if (!Array.isArray(parsedTasks) || !parsedTasks.every(isTask)) {
      throw new Error("Saved tasks have an unexpected format.");
    }

    return parsedTasks;
  } catch (error) {
    feedback.textContent = "Hmm, I couldn't load your saved tasks.";
    console.error("Could not load tasks:", error);
    return [];
  }
}

function isTask(task) {
  return task !== null
    && typeof task === "object"
    && typeof task.id === "string"
    && typeof task.text === "string"
    && typeof task.completed === "boolean";
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    feedback.textContent = "";
  } catch (error) {
    feedback.textContent = "Your changes couldn't be saved in this browser.";
    console.error("Could not save tasks:", error);
  }
}

function addTask(text) {
  const cleanText = text.trim();
  if (!cleanText) {
    feedback.textContent = "Type a task first and then add it.";
    taskInput.focus();
    return;
  }

  tasks.unshift({
    id: makeTaskId(),
    text: cleanText,
    completed: false
  });

  taskInput.value = "";
  feedback.textContent = "";
  saveTasks();
  renderTasks();
  taskInput.focus();
}

function makeTaskId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function toggleTask(taskId) {
  tasks = tasks.map((task) => {
    if (task.id === taskId) {
      return { ...task, completed: !task.completed };
    }
    return task;
  });

  saveTasks();
  renderTasks();
}

function deleteTask(taskId) {
  tasks = tasks.filter((task) => task.id !== taskId);
  saveTasks();
  renderTasks();
}

function getVisibleTasks() {
  if (currentFilter === "active") {
    return tasks.filter((task) => !task.completed);
  }
  if (currentFilter === "completed") {
    return tasks.filter((task) => task.completed);
  }
  return tasks;
}

function renderTasks() {
  taskList.replaceChildren();

  const visibleTasks = getVisibleTasks();
  const activeCount = tasks.filter((task) => !task.completed).length;
  const taskWord = activeCount === 1 ? "thing" : "things";
  taskCount.innerHTML = `<strong>${activeCount}</strong> ${taskWord} left to do`;

  if (visibleTasks.length === 0) {
    showEmptyMessage();
    return;
  }

  visibleTasks.forEach((task) => {
    taskList.append(createTaskRow(task));
  });
}

function showEmptyMessage() {
  const item = document.createElement("li");
  item.className = "empty-state";

  const icon = document.createElement("span");
  icon.className = "empty-icon";
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = tasks.length === 0 ? "🌱" : "✨";

  const message = document.createElement("p");
  if (tasks.length === 0) {
    message.textContent = "Nothing on the list yet. Add your first little task!";
  } else if (currentFilter === "active") {
    message.textContent = "All done for now — enjoy the little win!";
  } else {
    message.textContent = "No finished tasks yet. You'll get there!";
  }

  item.append(icon, message);
  taskList.append(item);
}

function createTaskRow(task) {
  const item = document.createElement("li");
  item.className = `task-item${task.completed ? " is-complete" : ""}`;

  const checkbox = document.createElement("input");
  checkbox.className = "task-checkbox";
  checkbox.type = "checkbox";
  checkbox.checked = task.completed;
  checkbox.setAttribute(
    "aria-label",
    `Mark "${task.text}" as ${task.completed ? "to do" : "done"}`
  );
  checkbox.addEventListener("change", () => toggleTask(task.id));

  const text = document.createElement("span");
  text.className = "task-text";
  text.textContent = task.text;

  const deleteButton = document.createElement("button");
  deleteButton.className = "delete-button";
  deleteButton.type = "button";
  deleteButton.setAttribute("aria-label", `Delete "${task.text}"`);
  deleteButton.textContent = "×";
  deleteButton.addEventListener("click", () => deleteTask(task.id));

  item.append(checkbox, text, deleteButton);
  return item;
}

renderTasks();
