
"use strict";

const STORAGE_KEY = "focus-todo-tasks";

let tasks = [];
let selectedDate = new Date();
let weekStart = getWeekStart(selectedDate);
let currentFilter = "all";
let notificationTimer;

// Элементы интерфейса

const currentDateElement = document.getElementById("current-date");
const calendarMonth = document.getElementById("calendar-month");
const calendarDays = document.getElementById("calendar-days");

const prevWeekButton = document.getElementById("prev-week");
const nextWeekButton = document.getElementById("next-week");
const todayButton = document.getElementById("today-button");

const selectedDateElement = document.getElementById("selected-date");
const taskCount = document.getElementById("task-count");

const progressText = document.getElementById("progress-text");
const progressPercent = document.getElementById("progress-percent");
const progressFill = document.getElementById("progress-fill");
const progressTrack = document.getElementById("progress-track");

const taskForm = document.getElementById("task-form");
const taskInput = document.getElementById("task-input");
const addButton = taskForm.querySelector(".add-button");

const filterButtons = document.querySelectorAll(".filter");
const taskList = document.getElementById("task-list");

const emptyState = document.getElementById("empty-state");
const emptyTitle = document.getElementById("empty-title");
const emptyDescription = document.getElementById("empty-description");

const notification = document.getElementById("notification");


// Работа с датами

const dateOptions = {
    weekday: "long",
    day: "numeric",
    month: "long"
};

const monthOptions = {
    month: "long",
    year: "numeric"
};

// Используем локальную дату, чтобы избежать смещения часовых поясов.
function getDateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function addDays(date, amount) {
    const result = new Date(date);
    result.setDate(result.getDate() + amount);
    return result;
}

function getWeekStart(date) {
    const result = new Date(date);
    const difference = (result.getDay() + 6) % 7;

    result.setDate(result.getDate() - difference);
    result.setHours(0, 0, 0, 0);

    return result;
}

function isSameDay(firstDate, secondDate) {
    return getDateKey(firstDate) === getDateKey(secondDate);
}


// Хранение задач

function loadTasks() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

        if (!Array.isArray(saved)) return [];

        return saved.filter(task =>
            task &&
            typeof task.id === "string" &&
            typeof task.text === "string" &&
            typeof task.date === "string" &&
            typeof task.completed === "boolean"
        );
    } catch (error) {
        console.error("Ошибка загрузки задач:", error);
        showNotification("Не удалось загрузить сохранённые задачи.");
        return [];
    }
}

function saveTasks() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
        return true;
    } catch (error) {
        console.error("Ошибка сохранения задач:", error);
        showNotification("Не удалось сохранить изменения в браузере.");
        return false;
    }
}


// Календарь

function renderCurrentDate() {
    const date = new Date().toLocaleDateString("ru-RU", dateOptions);

    currentDateElement.textContent =
        date.charAt(0).toUpperCase() + date.slice(1);
}

function renderCalendar() {
    calendarDays.replaceChildren();

    const today = new Date();
    const weekEnd = addDays(weekStart, 6);

    const firstMonth = weekStart.toLocaleDateString("ru-RU", monthOptions);
    const lastMonth = weekEnd.toLocaleDateString("ru-RU", monthOptions);

    calendarMonth.textContent = firstMonth === lastMonth
        ? firstMonth
        : `${firstMonth} — ${lastMonth}`;

    for (let i = 0; i < 7; i++) {
        const date = addDays(weekStart, i);
        const dateKey = getDateKey(date);

        const isToday = isSameDay(date, today);
        const isSelected = isSameDay(date, selectedDate);
        const dayTasks = tasks.filter(task => task.date === dateKey);

        const dayButton = document.createElement("button");

        dayButton.type = "button";
        dayButton.className = "calendar-day";
        dayButton.dataset.date = dateKey;

        dayButton.classList.toggle("today", isToday);
        dayButton.classList.toggle("selected", isSelected);
        dayButton.classList.toggle("has-tasks", dayTasks.length > 0);

        if (isToday) {
            dayButton.setAttribute("aria-current", "date");
        }

        dayButton.setAttribute("aria-pressed", String(isSelected));

        const fullDate = date.toLocaleDateString("ru-RU", {
            ...dateOptions,
            year: "numeric"
        });

        dayButton.setAttribute(
            "aria-label",
            `${fullDate}, задач: ${dayTasks.length}`
        );

        const dayName = document.createElement("span");
        dayName.className = "day-name";
        dayName.textContent = date.toLocaleDateString("ru-RU", {
            weekday: "short"
        });

        const dayNumber = document.createElement("span");
        dayNumber.className = "day-number";
        dayNumber.textContent = date.getDate();

        const dayDot = document.createElement("span");
        dayDot.className = "day-dot";
        dayDot.setAttribute("aria-hidden", "true");

        dayButton.append(dayName, dayNumber, dayDot);

        dayButton.addEventListener("click", () => {
            selectedDate = new Date(date);
            currentFilter = "all";

            renderApp();

            calendarDays.querySelector(".calendar-day.selected")?.focus();
        });

        calendarDays.appendChild(dayButton);
    }
}

function changeWeek(amount) {
    weekStart = addDays(weekStart, amount * 7);
    selectedDate = addDays(selectedDate, amount * 7);
    currentFilter = "all";

    renderApp();
}

prevWeekButton.addEventListener("click", () => changeWeek(-1));
nextWeekButton.addEventListener("click", () => changeWeek(1));

todayButton.addEventListener("click", () => {
    selectedDate = new Date();
    weekStart = getWeekStart(selectedDate);
    currentFilter = "all";

    renderApp();
});


// Задачи выбранного дня

function getDailyTasks() {
    const dateKey = getDateKey(selectedDate);
    return tasks.filter(task => task.date === dateKey);
}

function getFilteredTasks() {
    const dailyTasks = getDailyTasks();

    if (currentFilter === "active") {
        return dailyTasks.filter(task => !task.completed);
    }

    if (currentFilter === "completed") {
        return dailyTasks.filter(task => task.completed);
    }

    return dailyTasks;
}

function renderSelectedDate() {
    const today = new Date();

    if (isSameDay(selectedDate, today)) {
        selectedDateElement.textContent = "Сегодня";
    } else if (isSameDay(selectedDate, addDays(today, 1))) {
        selectedDateElement.textContent = "Завтра";
    } else if (isSameDay(selectedDate, addDays(today, -1))) {
        selectedDateElement.textContent = "Вчера";
    } else {
        const options = {
            day: "numeric",
            month: "long"
        };

        if (selectedDate.getFullYear() !== today.getFullYear()) {
            options.year = "numeric";
        }

        selectedDateElement.textContent =
            selectedDate.toLocaleDateString("ru-RU", options);
    }

    const remaining = getDailyTasks().filter(task => !task.completed).length;
    taskCount.textContent = `Осталось задач: ${remaining}`;
}

function renderProgress() {
    const dailyTasks = getDailyTasks();
    const total = dailyTasks.length;
    const completed = dailyTasks.filter(task => task.completed).length;

    const percent = total ? Math.round(completed / total * 100) : 0;

    progressText.textContent = `${completed} из ${total} выполнено`;
    progressPercent.textContent = `${percent}%`;
    progressFill.style.width = `${percent}%`;

    progressTrack.setAttribute("aria-valuenow", String(percent));
}


// Добавление, выполнение и удаление задач

function createTask(text) {
    const task = {
        id: window.crypto?.randomUUID?.() ??
            `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        text,
        date: getDateKey(selectedDate),
        completed: false
    };

    tasks.push(task);

    const saved = saveTasks();

    currentFilter = "all";
    renderApp(task.id);

    if (saved) showNotification("Задача добавлена");
}

function updateAddButton() {
    addButton.disabled = !taskInput.value.trim();
}

taskInput.addEventListener("input", updateAddButton);

taskForm.addEventListener("submit", event => {
    event.preventDefault();

    const text = taskInput.value.trim();

    if (!text) {
        taskInput.focus();
        return;
    }

    createTask(text);

    taskInput.value = "";
    updateAddButton();
    taskInput.focus();
});

function toggleTask(id) {
    const task = tasks.find(item => item.id === id);

    if (!task) return;

    task.completed = !task.completed;

    const saved = saveTasks();

    renderApp();

    const taskItem = Array.from(taskList.children).find(
        item => item.dataset.id === id
    );

    taskItem?.querySelector(".task-checkbox")?.focus();

    if (saved) {
        showNotification(
            task.completed ? "Задача выполнена!" : "Задача снова активна"
        );
    }
}

function deleteTask(id) {
    tasks = tasks.filter(task => task.id !== id);

    const saved = saveTasks();

    renderApp();
    taskInput.focus();

    if (saved) showNotification("Задача удалена");
}


// Отображение задач

function createTaskElement(task, newTaskId) {
    const taskItem = document.createElement("li");

    taskItem.className = "task-item";
    taskItem.dataset.id = task.id;

    taskItem.classList.toggle("completed", task.completed);
    taskItem.classList.toggle("new-task", task.id === newTaskId);

    const taskLabel = document.createElement("label");
    taskLabel.className = "task-label";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "task-checkbox";
    checkbox.checked = task.completed;

    checkbox.addEventListener("change", () => toggleTask(task.id));

    const taskText = document.createElement("span");
    taskText.className = "task-text";
    taskText.textContent = task.text;

    taskLabel.append(checkbox, taskText);

    const deleteButton = document.createElement("button");

    deleteButton.type = "button";
    deleteButton.className = "delete-button";
    deleteButton.title = "Удалить задачу";
    deleteButton.setAttribute("aria-label", `Удалить задачу: ${task.text}`);

    deleteButton.innerHTML = `
        <svg width="20" height="20" viewBox="0 0 24 24"
            fill="none" aria-hidden="true">
            <path
                d="M4 7H20M9 7V4H15V7
                   M6 7L7 20H17L18 7
                   M10 11V16M14 11V16"
                stroke="currentColor"
                stroke-width="1.6"
                stroke-linecap="round"
                stroke-linejoin="round"
            />
        </svg>
    `;

    deleteButton.addEventListener("click", () => deleteTask(task.id));

    taskItem.append(taskLabel, deleteButton);

    return taskItem;
}

function renderTasks(newTaskId = null) {
    taskList.replaceChildren();

    const filteredTasks = getFilteredTasks();

    // Активные задачи располагаются выше выполненных.
    filteredTasks.sort(
        (a, b) => Number(a.completed) - Number(b.completed)
    );

    emptyState.hidden = filteredTasks.length > 0;

    if (!filteredTasks.length) {
        renderEmptyState();
        return;
    }

    filteredTasks.forEach(task => {
        taskList.appendChild(createTaskElement(task, newTaskId));
    });
}

function renderEmptyState() {
    let title = "Пока нет задач";
    let description = "Запланируй что-нибудь на этот день.";

    if (getDailyTasks().length > 0) {
        if (currentFilter === "active") {
            title = "Все задачи выполнены!";
            description = "Можно немного отдохнуть.";
        } else if (currentFilter === "completed") {
            title = "Нет выполненных задач";
            description = "Здесь появятся завершённые задачи.";
        }
    }

    emptyTitle.textContent = title;
    emptyDescription.textContent = description;
}


// Фильтрация

function renderFilters() {
    filterButtons.forEach(button => {
        const isActive = button.dataset.filter === currentFilter;

        button.classList.toggle("active", isActive);
        button.setAttribute("aria-pressed", String(isActive));
    });
}

filterButtons.forEach(button => {
    button.addEventListener("click", () => {
        currentFilter = button.dataset.filter;

        renderFilters();
        renderTasks();
    });
});


// Уведомления

function showNotification(message) {
    clearTimeout(notificationTimer);

    notification.textContent = message;
    notification.hidden = false;

    notificationTimer = setTimeout(() => {
        notification.hidden = true;
    }, 3000);
}


// Обновление интерфейса

function renderApp(newTaskId = null) {
    renderCurrentDate();
    renderCalendar();
    renderSelectedDate();
    renderProgress();
    renderFilters();
    renderTasks(newTaskId);
}


// Запуск приложения

tasks = loadTasks();
renderApp();
updateAddButton();
