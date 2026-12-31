import { getTasks } from "./api.js";
class GoalElement extends HTMLElement {
    shadow;
    constructor() {
        super();
        this.shadow = this.attachShadow({ mode: "open" });
    }
    connectedCallback() {
        // Read attributes from element builder
        const name = this.getAttribute("goalName") || "Unnamed goal!";
        const rawIds = this.getAttribute('aTaskIds');
        const aTaskIds = JSON.parse(rawIds);
        const id = this.getAttribute('id');
        // Build HTML
        this.shadow.innerHTML = `
      <link rel="stylesheet" href="css/style.css" />
      <dialog id="edition-dialog">
        <form id="form">
          <label for="name">Goal Name</label>
          <input name="name" id='name'>
          <label>Associated Tasks</label>
          <select name="aTaskIds" id="sel" multiple></select>
          <input type="submit" value="Edit">
        </form>
      </dialog>
      <div id = "goal-card" >
        <div id="name-label" ></div>
        <button id="edit">Edit</button>
        <button id="delete">Delete</button>
      </div>
    `;
        // Get HTML constants
        const nameL = this.shadow.getElementById('name-label');
        const editBtn = this.shadow.getElementById('edit');
        const deleteBtn = this.shadow.getElementById('delete');
        const editName = this.shadow.getElementById('name');
        const editSel = this.shadow.getElementById('sel');
        const editDiag = this.shadow.getElementById('edition-dialog');
        const form = this.shadow.getElementById('form');
        // Render HTML
        nameL.textContent = name;
        // Goal Actions definitions
        // GOAL EDITION
        editBtn.addEventListener('click', async () => {
            // Render select options and show dialog
            editSel.replaceChildren();
            const tasks = await getTasks();
            editName.value = name;
            tasks.forEach((task) => {
                const option = document.createElement('option');
                option.value = task.id;
                if (aTaskIds.includes(task.id)) {
                    option.selected = true;
                }
                option.text = task.title;
                editSel.appendChild(option);
            });
            editDiag.showModal();
        });
        form.addEventListener('submit', async (event) => {
            event.preventDefault();
            // build the new goal and send api req
            const data = new FormData(form);
            const newGoal = {
                name: data.get('name'),
                id: id,
                aTaskIds: data.getAll('aTaskIds')
            };
            const editEvent = new CustomEvent("goal-edit", {
                detail: {
                    newGoal: newGoal,
                },
                bubbles: true,
                composed: true,
            });
            this.dispatchEvent(editEvent);
            editDiag.close();
        });
        // GOAL DELETION
        deleteBtn.addEventListener('click', () => {
            const deleteEvent = new CustomEvent("goal-delete", {
                detail: {
                    goalId: id
                },
                bubbles: true,
                composed: true,
            });
            this.dispatchEvent(deleteEvent);
        });
    }
}
customElements.define("goal-element", GoalElement);
