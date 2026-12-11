import { updateTask } from "./api.js";
import { Stopwatch } from "./stopwatch.js";
class TaskElement extends HTMLElement {
    shadow;
    constructor() {
        super();
        this.shadow = this.attachShadow({ mode: "open" });
    }
    connectedCallback() {
        // Get data from attributes
        const title = this.getAttribute("title") || "Unnamed!";
        const desc = this.getAttribute("desc") || "No need for explanations";
        const due = this.getAttribute("due") || "2026-10-01";
        let timeSpent = Number(this.getAttribute("timeSpent")) || 0;
        const id = this.getAttribute("id") || "DANGER: NO ID";
        let order = Number(this.getAttribute("taskOrder")) || 1;
        // [CHANGED] Guard against a missing attribute so rendering doesn't throw.
        const associatedGoals = (this.getAttribute("aGoals") || "").split("\nSEP").filter(Boolean);
        // Render Data From attributes;
        const dueDate = new Date(due).toISOString().split("T")[0];
        this.shadow.innerHTML = `
      <link rel="stylesheet" href="css/style.css" />
      <dialog id="task-dialog">
          <form id="edit-form"> 
            <label>Title: </label>
            <input type="text" id="title" name="title"/>
            <br>
            <label>Description: </label>
            <textarea id="desc" name="desc"></textarea>
            <br>
            <label>Due: </label>
            <input type="date" id="due" name="due"/>
            <br>
            <label id="timeSpent">Time Spent on Task: 0</label>
            <p id="taskID"></p>
            <br>
            <button id="save-changes-btn" type="submit">Save</button>
            <button id="cancel-changes-btn" type="button">Cancel</button>
          </form>
      </dialog>
   
      <div id="task-card" draggable="true">
       <span id="drag-handle" aria-label="Reorder task">⠿</span>
        <div id="order">${order}</div>
        <div>${title}</div>
        <div id="exec-stopwatch" hidden=true>00:00:00</div>
        <button id="task-exec">Execute Task</button>
        <button id="task-edit-button">More Info</button>
        <button id="delete-button">Delete</button>
      </div>
    `;
        // Task execution
        const execButton = this.shadow.getElementById("task-exec");
        const stopwatchL = this.shadow.getElementById("exec-stopwatch");
        const stopwatch = new Stopwatch();
        stopwatch.secondsElapsed = timeSpent;
        stopwatch.render(stopwatchL);
        execButton.addEventListener("click", () => {
            if (stopwatch.isCounting) {
                stopwatch.toggle(stopwatchL);
                deleteButton.textContent = "Delete";
                stopwatch.isCounting = false;
                execButton.textContent = "Execute Task";
                stopwatchL.hidden = true;
                const saveTime = {
                    title: title,
                    desc: desc,
                    timeSpent: timeSpent,
                    due: due,
                    id: id,
                    taskOrder: order,
                    // [ADDED] Backend requires aGoals, so preserve the task's goals.
                    aGoals: associatedGoals,
                };
                updateTask(saveTime);
            }
            else {
                execButton.textContent = "Stop Execution";
                stopwatch.toggle(stopwatchL);
                timeSpent = stopwatch.secondsElapsed;
                stopwatchL.hidden = false;
                deleteButton.textContent = "Finish";
                document.dispatchEvent(new CustomEvent("task-exec-init"));
            }
        });
        // get elements
        const titleE = this.shadow.getElementById("title");
        const descE = this.shadow.getElementById("desc");
        const dueE = this.shadow.getElementById("due");
        const timeSpentE = this.shadow.getElementById("timeSpent");
        const idE = this.shadow.getElementById("taskID");
        titleE.value = title;
        descE.value = desc;
        dueE.value = dueDate;
        idE.innerHTML = `ID: ${id}`;
        timeSpentE.innerHTML = `Time Spent On Task: ${timeSpent}`;
        const element = this.shadow.getElementById("task-card");
        element.draggable = true;
        const deleteButton = this.shadow.getElementById("delete-button");
        deleteButton.addEventListener("click", () => {
            console.log("delete clicked");
            const deleteEvent = new CustomEvent("task-delete", {
                detail: {
                    taskId: id,
                },
                bubbles: true,
                composed: true,
            });
            document.dispatchEvent(deleteEvent);
        });
        const form = this.shadow.getElementById("edit-form");
        const editDialog = this.shadow.getElementById("task-dialog");
        const editButton = this.shadow.getElementById("task-edit-button");
        editButton.addEventListener("click", () => {
            editDialog.showModal();
        });
        const taskExec = this.shadow.getElementById("task-exec");
        taskExec.addEventListener("click", () => {
            console.log("Execution Triggered!>:)");
            const execEvent = new CustomEvent("task-exec", {
                detail: {
                    taskId: id,
                },
                bubbles: true,
                composed: true,
            });
            document.dispatchEvent(execEvent);
        });
        const cancelButton = this.shadow.getElementById("cancel-changes-btn");
        cancelButton.addEventListener("click", () => {
            editDialog.close();
            form.reset();
        });
        form.addEventListener("submit", async (event) => {
            event.preventDefault();
            const formD = new FormData(form);
            const newTask = {
                id: id,
                title: formD.get("title"),
                desc: formD.get("desc"),
                due: formD.get("due"),
                timeSpent: timeSpent,
                taskOrder: order,
                // [ADDED] Backend requires aGoals, so preserve the task's goals.
                aGoals: associatedGoals,
            };
            const editEvent = new CustomEvent("task-edit", {
                detail: {
                    newTask: newTask,
                },
                bubbles: true,
                composed: true,
            });
            document.dispatchEvent(editEvent);
            form.reset();
            editDialog.close();
        });
    }
}
customElements.define("task-element", TaskElement);
