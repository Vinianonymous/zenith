const apiURL = "http://localhost:8000/";

export type Task = {
  title: string;
  desc: string;
  due: string;
  id: string;
  timeSpent: number;
  taskOrder: number;
  aGoals: string[];
};

export async function getTasks(): Promise<Task[]> {
  const response = await fetch(apiURL + "tasks");
  if (!response.ok) {
    const message = await response.text();
    throw new Error(`Could not load tasks: ${response.status} ${message}`);
  }
  return await response.json();
}

export async function newTask(task: Task) {
  const response = await fetch(apiURL + "tasks", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(task),
  });
  if (!response.ok) {
    const message = response.text();
    throw new Error(`Could not add task: ${response.status} ${message}`);
  } else {
    return await response.json();
  }
}

export async function deleteTask(taskID: string) {
  const response = await fetch(apiURL + "tasks", {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ taskID }),
  });
  if (!response.ok) {
    const message = response.text();
    throw new Error(`Could not delete task: ${response.status} ${message}`);
  } else {
    return await response.json();
  }
}

export async function updateTask(task: Task) {
  const response = await fetch(apiURL + "tasks", {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(task),
  });
  if (!response.ok) {
    const message = response.text();
    throw new Error(`Could not edit task:  ${response.status} ${message}`);
  } else {
    return await response.json();
  }
}

export async function reorder(taskIds: string[]) {
  const response = await fetch(apiURL + "tasks/reorder/", {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ taskIds }),
  });
  if (response.ok) {
    return await response.json();
  } else {
    const message = await response.text();
    throw new Error(`Could not reorder: ${response.status} ${message}`);
  }
}

// Goals management
export type Goal = {
  name: string;
  aTasksIds: string[];
  id: string;
};

export async function getGoals(): Promise<Goal[]> {
  return [
    { id: "goal-1", name: "Learn TypeScript", aTasksIds: [] },
    { id: "goal-2", name: "Ship Zenith", aTasksIds: [] },
    { id: "goal-3", name: "Exercise", aTasksIds: [] },
  ];
}
