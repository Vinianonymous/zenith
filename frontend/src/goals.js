const goalList = document.getElementById("goal-list");
import { getGoals, } from "./api.js";
let goals = [];
async function loadGoals(goals) {
    try {
        goals = await getGoals();
    }
    catch (error) {
        console.error(`Could not load goals`);
    }
}
function buildGoal(goal) {
    const goalElement = document.createElement('goal');
    goalElement.setAttribute('goalName', goal.name);
    goalElement.setAttribute('id', goal.id);
    goalElement.setAttribute('aTasks', String(goal.aTasksIds));
    return goalElement;
}
function renderGoals(goals) {
    goals.forEach((goal) => {
        const ele = buildGoal(goal);
        goalList.appendChild(ele);
    });
}
function addGoal() {
    console.log("dud");
}
function deleteGoal(goalId) {
    console.log(goalId);
}
function editGoal(goal) {
    console.log(goal);
}
loadGoals(goals);
renderGoals(goals);
