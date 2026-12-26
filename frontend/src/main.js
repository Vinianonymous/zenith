// SETTINGS HANDLING
import { loadSettings } from "./settings.js";
const settings = loadSettings();
import { Stopwatch, Timer } from "./stopwatch.js";
import { sendLog } from "./api.js";
// From 1000 lines in the other version to just this... I'm happy to rewrite zenith myself.stopwatch") as HTMLDivElement);
const globalSBackend = new Stopwatch();
globalSBackend.secondsElapsed = Number(localStorage.getItem("globalTime")) || 0;
globalSBackend.cycleEnabled = settings.cycleEnabled;
globalSBackend.cyclePeriod = settings.cyclePeriod;
globalSBackend.tickingEnabled = settings.tickingEnabled;
const reportInput = document.getElementById('report-input');
function reportLog() {
    const text = reportInput.value;
    if (text == "")
        return;
    const date = new Date();
    const log = {
        id: crypto.randomUUID(),
        report: text,
        timestamp: date.toISOString()
    };
    try {
        sendLog(log);
    }
    catch (error) {
        console.error(`Failed to report log.`);
    }
    reportInput.value = "";
}
function toggleGStopwatch() {
    if (!globalSBackend.isCounting) {
        start.textContent = "Stop Stopwatch";
    }
    else {
        start.textContent = "Start Stopwatch";
    }
    globalSBackend.toggle(globalStopwatchLabel);
}
const start = document.getElementById("start-gS");
const globalStopwatchLabel = document.getElementById("stopwatch");
globalSBackend.render(globalStopwatchLabel);
start.addEventListener("click", () => {
    toggleGStopwatch();
});
const cycleDialog = document.getElementById("cycle-dialog");
const enterIC = document.getElementById("ic-btn");
let countingIC = false;
let inIC = false;
const timer = new Timer();
timer.secondsRemaining = settings.intercyclePeriod * 60;
const timerL = document.getElementById("ic-timer");
enterIC.addEventListener("click", () => {
    reportLog();
    timerL.hidden = false;
    ack.textContent = "exit IC";
    if (globalSBackend.isCounting)
        globalSBackend.toggle(globalStopwatchLabel);
    if (!countingIC) {
        countingIC = true;
        timer.toggleCounting(timerL);
        enterIC.textContent = "Pause";
    }
    else {
        enterIC.textContent = "Resume";
        countingIC = false;
        timer.toggleCounting(timerL);
    }
});
const messageE = document.getElementById("cycle-message");
const ack = document.getElementById("ack-btn");
ack.addEventListener("click", () => {
    reportLog();
    cycleDialog.close();
    timerL.hidden = true;
    if (timer.isCounting)
        timer.toggleCounting(timerL);
    timer.secondsRemaining = settings.intercyclePeriod * 60;
    globalSBackend.toggle(globalStopwatchLabel);
    countingIC = false;
    ack.textContent = "Acknowledge";
    enterIC.textContent = "Enter Intercycle";
});
let cycles = Number(localStorage.getItem("cycleNumber")) || 0;
const resetCycles = document.getElementById("res-cycle");
resetCycles.addEventListener("click", () => {
    cycles = 0;
    localStorage.setItem("cycleNumber", String(cycles));
});
document.addEventListener("cycle", () => {
    console.log("Cycle Occurred");
    localStorage.setItem("globalTime", String(globalSBackend.secondsElapsed));
    if (settings.alarmSoundEnabled) {
        console.log(settings.alarmSoundEnabled);
        // TODO: DUD
        const audio = new Audio("../media/alarm.mp3");
        audio.load();
        audio.play();
    }
    globalSBackend.toggle(globalStopwatchLabel);
    const messages = settings.intercycleMessages.length
        ? settings.intercycleMessages
        : ["No messsages Set up!"];
    messageE.textContent = messages[cycles % messages.length];
    cycles = (cycles + 1) % messages.length;
    localStorage.setItem("cycleNumber", String(cycles));
    cycleDialog.showModal();
});
document.addEventListener("task-exec-init", () => {
    if (globalSBackend.isCounting)
        globalSBackend.toggle(globalStopwatchLabel);
});
document.addEventListener("task-exec-finish", () => {
    if (!globalSBackend.isCounting)
        globalSBackend.toggle(globalStopwatchLabel);
});
const saveBtn = document.getElementById("save-time-btn");
saveBtn.addEventListener("click", () => {
    localStorage.setItem("globalTime", String(globalSBackend.secondsElapsed));
});
const resetBTN = document.getElementById("reset-time-btn");
resetBTN.addEventListener("click", () => {
    globalSBackend.secondsElapsed = 0;
    globalSBackend.render(globalStopwatchLabel);
    localStorage.setItem("globalTime", "0");
});
// TASK HANDLING
let taskDragged = null;
import { getTasks, getGoals, newTask, updateTask, deleteTask, reorder } from "./api.js";
import "./task.js";
const addTaskBtn = document.getElementById("add-task-button");
const addTaskDialog = document.getElementById("add-task-dialog");
const taskList = document.getElementById("task-list");
// [ADDED] Goal selection in the Add Task dialog.
const goalOptions = document.getElementById("goal-options");
taskList.addEventListener("dragstart", (event) => {
    const task = event.target instanceof Element ? event.target.closest("task-element") : null;
    if (!task)
        return;
    taskDragged = task;
    const transfer = event.dataTransfer;
    if (!transfer)
        return;
    transfer.effectAllowed = "move";
});
taskList.addEventListener("dragover", (event) => {
    if (!taskDragged)
        return;
    event.preventDefault();
    const transfer = event.dataTransfer;
    if (!transfer)
        return;
    transfer.dropEffect = "move";
    const task = event.target instanceof Element ? event.target.closest("task-element") : null;
    if (!task || task === taskDragged)
        return;
    const halfway = task.getBoundingClientRect().top + task.getBoundingClientRect().height / 2;
    taskList.insertBefore(taskDragged, event.clientY < halfway ? task : task.nextSibling);
});
taskList.addEventListener("drop", async (event) => {
    event.preventDefault();
    taskDragged = null;
    const taskElements = taskList.querySelectorAll("task-element");
    const taskEleIds = Array.from(taskElements).map((element) => element.id);
    const tasksIds = new Map(tasks.map((task) => [task.id, task]));
    tasks = taskEleIds.map((id, index) => {
        const task = tasksIds.get(id);
        if (!task) {
            throw new Error("Could not find task ID;");
        }
        return {
            ...task,
            taskOrder: index + 1,
        };
    });
    try {
        await reorder(taskEleIds);
        renderTasks(tasks);
    }
    catch (error) {
        console.error(error);
        await refreshTasks();
    }
});
taskList.addEventListener("dragend", () => {
    taskDragged = null;
});
// POPULATE TASK EXECUTION selection
const task_exec_sel = document.getElementById("tasks-sel");
function render_task_sel(tasks) {
    task_exec_sel.replaceChildren();
    const option = new Option("None", "0");
    task_exec_sel.appendChild(option);
    tasks.forEach((task) => {
        const option = new Option(task.title, task.id);
        task_exec_sel.appendChild(option);
    });
}
let tasks = [];
async function refreshTasks() {
    try {
        tasks = await getTasks();
        renderTasks(tasks);
    }
    catch (error) {
        console.error(error);
        taskList.textContent = "Tasks Could not be loaded";
    }
}
// [ADDED] Load the (currently dummy) goals into the Add Task dialog.
async function refreshGoals() {
    const goals = await getGoals();
    goalOptions.innerHTML = "<legend>Goals:</legend>";
    for (const goal of goals) {
        const label = document.createElement("label");
        const box = document.createElement("input");
        box.type = "checkbox";
        box.name = "goals";
        box.value = goal.id;
        label.append(box, ` ${goal.name}`);
        goalOptions.appendChild(label);
    }
}
await refreshTasks();
// [ADDED] Populate the goal checkboxes once on load.
await refreshGoals();
function createTaskElement(task) {
    const element = document.createElement("task-element");
    element.setAttribute("title", task.title);
    element.setAttribute("desc", task.desc);
    element.setAttribute("due", task.due);
    element.setAttribute("timeSpent", String(task.timeSpent));
    element.setAttribute("taskOrder", String(task.taskOrder));
    element.setAttribute("id", task.id);
    // [ADDED] Pass the task's goal IDs through to the custom element.
    element.setAttribute("aGoals", (task.aGoals ?? []).join("\nSEP"));
    return element;
}
function renderTasks(tasks) {
    console.log("Rendering Tasks!");
    taskList.innerHTML = "";
    tasks.forEach((task) => {
        const ele = createTaskElement(task);
        taskList.appendChild(ele);
    });
    render_task_sel(tasks);
}
addTaskBtn.addEventListener("click", () => {
    console.log("the event listener is working!");
    const dueE = document.getElementById("due");
    const today = new Date();
    dueE.value = today.toISOString().split("T")[0];
    addTaskDialog.showModal();
});
const formE = document.getElementById("add-form");
const cancelB = document.getElementById("cancel-button");
cancelB.addEventListener("click", () => {
    addTaskDialog.close();
    formE.reset();
});
formE.addEventListener("submit", async (event) => {
    event.preventDefault();
    // Extract inputs
    const form = new FormData(formE);
    const title = form.get("title");
    const due = form.get("due");
    const desc = form.get("desc");
    // [CHANGED] getAll so every checked goal is collected (get only returns the first).
    const goals = form.getAll("goals").map(String);
    const task = {
        title: title,
        desc: desc,
        due: due,
        id: crypto.randomUUID(),
        taskOrder: tasks.length + 1,
        timeSpent: 0,
        aGoals: goals,
    };
    try {
        await newTask(task);
        console.log(task);
        // TOOD: Is this better than just tasks.push?
        tasks = await getTasks();
        console.log("task added");
    }
    catch (error) {
        console.log(`error: ${error}`);
    }
    renderTasks(tasks);
    addTaskDialog.close();
    formE.reset();
});
document.addEventListener("task-delete", async (event) => {
    const taskId = event.detail.taskId;
    try {
        await deleteTask(taskId);
        await refreshTasks();
    }
    catch (error) {
        console.error(error);
    }
});
document.addEventListener("task-edit", async (event) => {
    const newTask = event.detail.newTask;
    try {
        await updateTask(newTask);
        await refreshTasks();
    }
    catch (error) {
        console.error(error);
    }
});
// TASK EXECUTION
const exec_btn = document.getElementById("execute-task");
let isExec = false;
let startTime = 0;
exec_btn.addEventListener("click", () => {
    // Get value from selection
    const taskID = task_exec_sel.value;
    console.log(taskID);
    if (taskID === "0") {
        alert("Pick a task or run the stopwatch without pressing me!");
    }
    let taskT = tasks.find((task) => task.id === task_exec_sel.value);
    if (!taskT)
        return;
    if (!isExec) {
        startTime = globalSBackend.secondsElapsed;
        isExec = true;
        exec_btn.textContent = "Stop executing";
        toggleGStopwatch();
    }
    else {
        isExec = false;
        exec_btn.textContent = "Execute";
        //Load time into task timeSpent
        console.log(taskT.timeSpent);
        taskT.timeSpent += globalSBackend.secondsElapsed - startTime;
        console.log(taskT.timeSpent, globalSBackend.secondsElapsed, startTime);
        updateTask(taskT);
        // Reset option select
        task_exec_sel.value = "0";
        toggleGStopwatch();
    }
});
