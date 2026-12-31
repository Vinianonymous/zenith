const apiURL = "http://localhost:8000/";
export async function getTasks() {
    const response = await fetch(apiURL + "tasks");
    if (!response.ok) {
        const message = await response.text();
        throw new Error(`Could not load tasks: ${response.status} ${message}`);
    }
    return await response.json();
}
export async function newTask(task) {
    const response = await fetch(apiURL + "tasks", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(task),
    });
    if (!response.ok) {
        const message = await response.text();
        throw new Error(`Could not add task: ${response.status} ${message}`);
    }
    else {
        return await response.json();
    }
}
export async function deleteTask(taskID) {
    const response = await fetch(apiURL + "tasks", {
        method: "DELETE",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ taskID }),
    });
    if (!response.ok) {
        const message = await response.text();
        throw new Error(`Could not delete task: ${response.status} ${message}`);
    }
    else {
        return await response.json();
    }
}
export async function updateTask(task) {
    const response = await fetch(apiURL + "tasks", {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(task),
    });
    if (!response.ok) {
        const message = await response.text();
        throw new Error(`Could not edit task:  ${response.status} ${message}`);
    }
    else {
        return await response.json();
    }
}
export async function reorder(taskIds) {
    const response = await fetch(apiURL + "tasks/reorder/", {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ taskIds }),
    });
    if (response.ok) {
        return await response.json();
    }
    else {
        const message = await response.text();
        throw new Error(`Could not reorder: ${response.status} ${message}`);
    }
}
export async function sendLog(req) {
    const response = await fetch(apiURL + "log/IC", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(req)
    });
    if (!response.ok) {
        const message = await response.text();
        throw new Error(`Could not report IC log: ${response.status} ${message}`);
    }
    else {
        return await response.json();
    }
}
export async function getLogs() {
    const response = await fetch(apiURL + "log/IC");
    if (!response.ok) {
        const message = await response.text();
        throw new Error(`Could not report IC log: ${response.status} ${message}`);
    }
    else {
        return await response.json();
    }
}
export async function getGoals() {
    const response = await fetch(apiURL + "goals");
    if (!response.ok) {
        const message = await response.text();
        throw new Error(`Could not load tasks: ${response.status} ${message}`);
    }
    return await response.json();
}
export async function addGoal(goal) {
    const response = await fetch(apiURL + "goals", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(goal)
    });
    if (!response.ok) {
        const message = await response.text();
        throw new Error(`Could not add goal: ${response.status} ${message}`);
    }
    else {
        return await response.json();
    }
}
export async function removeGoal(id) {
    const response = await fetch(apiURL + "goals", {
        method: "DELETE",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ id })
    });
    if (!response.ok) {
        const message = await response.text();
        throw new Error(`Could not remove goal: ${response.status} ${message}`);
    }
    else {
        return await response.json();
    }
}
export async function updateGoal(goal) {
    const response = await fetch(apiURL + "goals", {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(goal)
    });
    if (!response.ok) {
        const message = await response.text();
        throw new Error(`Could not update goal: ${response.status} ${message}`);
    }
    else {
        return await response.json();
    }
}
