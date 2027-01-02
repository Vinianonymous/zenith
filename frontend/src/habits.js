// Element declarations
//         add
const add_btn = document.getElementById('add-btn');
const add_habit_dialog = document.getElementById('add-habit-dialog');
const add_habit_form = document.getElementById('add-form');
//          rmb
const rmb_dialog = document.getElementById('rmb-dialog');
const rmb_dialog_form = document.getElementById('rmb-dialog-form');
//        table related stuff
const table = document.getElementById('habit-table');
let habits = [];
// SAMPLE DATA
let hab1 = {
    id: '1231312323',
    name: 'exercise',
    weekdays: [1, 1, 1, 1, 1, 1, 1],
    completed: [0, 1, 1, 0, 1, 1, 1, 1]
};
habits.push(hab1);
// Rendering 
// Fisrt of all we must build the tr
function buildHabitRow(habit) {
    const row = document.createElement('tr');
    // Render name
    const nameCell = document.createElement('td');
    nameCell.textContent = habit.name;
    row.appendChild(nameCell);
    // Render weekdays
    for (let i = 0; i < 7; i++) {
        // TODO: Placeholder, I will change this for buttons once the time comes
        const day = document.createElement('td');
        if (habit.weekdays[i] == 1) {
            day.textContent = "Required";
        }
        else {
            day.textContent = '-';
        }
        if (habit.completed[i] == 1 && habit.weekdays[i] == 1) {
            day.className = 'complete';
            day.textContent = 'Complete';
        }
        else if (habit.completed[i] == 0 && habit.weekdays[i] == 1) {
            day.className = 'incomplete';
            day.textContent = 'Incomplete';
        }
        row.appendChild(day);
    }
    return row;
}
// Now, we... render all those things?
function renderHabitTable() {
    habits.forEach((habit) => {
        const rowEl = buildHabitRow(habit);
        table.appendChild(rowEl);
    });
}
renderHabitTable();
// Habit addition
add_btn.addEventListener('click', () => {
    add_habit_dialog.showModal();
});
add_habit_form.addEventListener('submit', (event) => {
    event.preventDefault();
    const form = new FormData(add_habit_form);
    const rawDays = form.getAll('weekdays');
    // work here next vini
    add_habit_dialog.close();
    add_habit_form.reset();
});
export {};
// habit deletion
