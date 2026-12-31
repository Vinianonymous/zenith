import { getGoals, getTasks, addGoal } from "./api.js";
import "./goal.js";
const goalList = document.getElementById("goal-list");
const addDiag = document.getElementById('add-goal-diag');
const formElement = document.getElementById('add-goal-form');
const selectTasks = document.getElementById('sel-tasks');
const addGoalBtn = document.getElementById('add-goal-btn');
let goals = [];
async function loadGoals() {
    try {
        return await getGoals();
    }
    catch (error) {
        console.error(`Could not load goals`);
    }
}
goals = await loadGoals();
function buildGoalElement(goal) {
    const goalElement = document.createElement('goal-element');
    goalElement.setAttribute('goalName', goal.name);
    goalElement.setAttribute('id', goal.id);
    goalElement.setAttribute('aTasks', JSON.stringify(goal.aTaskIds));
    return goalElement;
}
function renderGoals() {
    goalList.replaceChildren();
    goals.forEach((goal) => {
        const ele = buildGoalElement(goal);
        goalList.appendChild(ele);
    });
}
async function refreshGoalList() {
    goals = await loadGoals();
    console.log(goals);
    renderGoals();
}
refreshGoalList();
addGoalBtn.addEventListener('click', async () => {
    // Inject task names i=nto select
    const tasks = await getTasks();
    tasks.forEach((task) => {
        const option = document.createElement('option');
        option.value = task.id;
        option.textContent = task.title;
        selectTasks.appendChild(option);
    });
    addDiag.showModal();
});
formElement.addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = new FormData(formElement);
    const name = data.get('name');
    const aTaskIds = data.getAll('aTask');
    const goal = {
        name: name,
        aTaskIds: aTaskIds,
        id: crypto.randomUUID()
    };
    addGoal(goal);
    refreshGoalList();
    formElement.reset();
    addDiag.close();
});
