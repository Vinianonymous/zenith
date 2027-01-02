"""FastAPI backend for the Zenith task and goal tracker."""

# pylint: disable=import-error

import logging
import sqlite3
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

DB_PATH = Path(__file__).resolve().parent / "tasks.db"
conn = sqlite3.connect(DB_PATH, check_same_thread=False)
conn.row_factory = sqlite3.Row
conn.execute("PRAGMA foreign_keys = ON")


def create_task_table():
    """Create the task list table if it does not exist."""
    with conn:
        cursor = conn.cursor()
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS taskList (
                id TEXT PRIMARY KEY NOT NULL,
                title TEXT NOT NULL,
                desc TEXT NOT NULL,
                due TEXT NOT NULL,
                timeSpent INTEGER NOT NULL,
                taskOrder INTEGER NOT NULL
            )""")


def create_goals_table():
    """Create the goal list table if it does not exist."""
    with conn:
        cursor = conn.cursor()
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS goalList (
                id TEXT PRIMARY KEY NOT NULL,
                name TEXT NOT NULL
            )
        """)


def create_tgl_table():
    """Create the task-goal link table if it does not exist."""
    with conn:
        cursor = conn.cursor()
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS taskGoals (
                taskId TEXT NOT NULL,
                goalId TEXT NOT NULL,
                PRIMARY KEY (taskId, goalId), -- What is this?
                FOREIGN KEY (taskId) REFERENCES taskList(id) ON DELETE CASCADE,
                FOREIGN KEY (goalId) REFERENCES goalList(id) ON DELETE CASCADE
        )""")


def create_ic_logs_table():
    """Create the IC logs table if it does not exist."""
    with conn:
        cursor = conn.cursor()
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS ICLogs (
                id TEXT PRIMARY KEY NOT NULL,
                report TEXT NOT NULL,
                timestamp TEXT NOT NULL
            )
        """)


create_task_table()
create_goals_table()
create_tgl_table()
create_ic_logs_table()

app = FastAPI()
frontend_dir = Path(__file__).resolve().parent.parent / "frontend"

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class Task(BaseModel):
    """A task stored in the task list."""

    title: str
    desc: str
    due: str
    id: str
    timeSpent: int
    taskOrder: int
    aGoals: list[str]


logger = logging.getLogger(__name__)


@app.get("/tasks")
def get_tasks():
    """Return all tasks ordered by position, including their goal IDs."""
    try:
        with conn:
            cursor = conn.cursor()
            # Task table doesn't care about goals, we just sneakly load them normaly very cool
            cursor.execute(
                "SELECT id, title, desc, due, timeSpent, taskOrder "
                "FROM taskList ORDER BY taskOrder ASC"
            )
            tasks = [dict(row) for row in cursor.fetchall()]
            for task in tasks:
                # Now for each task, ask: What goals have this task's id in it?
                cursor.execute(
                    "SELECT goalId FROM taskGoals WHERE taskId = ?", (task["id"],)
                )
                # And BOOM, the table didn't care, but now our task model has associated goals!
                task["aGoals"] = [row["goalId"] for row in cursor.fetchall()]
            return tasks
    except sqlite3.DatabaseError as error:
        logger.exception("Failed to Load Tasks from SQLite")
        raise HTTPException(
            status_code=500,
            detail="The Task Database could not be read",
        ) from error


@app.post("/tasks")
def new_task(task: Task):
    """Create or replace a task and its goal associations."""
    with conn:
        cursor = conn.cursor()
        cursor.execute(
            "INSERT OR REPLACE INTO taskList "
            "(id, title, desc, due, timeSpent, taskOrder) "
            "VALUES (?, ?, ?, ?, ?, ?)",
            (
                task.id,
                task.title,
                task.desc,
                task.due,
                task.timeSpent,
                task.taskOrder,
            ),
        )
        # Load task into goals
        cursor.executemany(
            """
            INSERT OR IGNORE INTO taskGoals (taskId, goalId) VALUES (?, ?)
        """,
            [(task.id, goal_id) for goal_id in task.aGoals],
        )

    return task


class DeleteRequest(BaseModel):
    """Request body identifying the task to delete."""

    taskID: str


@app.delete("/tasks")
def delete_task(del_req: DeleteRequest):
    """Delete a task and compact the remaining task order."""
    with conn:
        cursor = conn.cursor()

        cursor.execute(
            "SELECT taskOrder FROM taskList WHERE id = ?",
            (del_req.taskID,),
        )
        row = cursor.fetchone()

        if row is None:
            raise HTTPException(status_code=404, detail="Task not found")

        deleted_order = row["taskOrder"]

        cursor.execute(
            "DELETE FROM taskList WHERE id = ?",
            (del_req.taskID,),
        )
        cursor.execute(
            """
            UPDATE taskList
            SET taskOrder = taskOrder - 1
            WHERE taskOrder > ?
            """,
            (deleted_order,),
        )

        # Delete goal relationships
        cursor.execute("DELETE FROM taskGoals WHERE taskId == ?", (del_req.taskID,))
    return {"status": "ok"}


@app.put("/tasks")
def update_task(updated_task: Task):
    """Update an existing task and replace its goal associations."""
    raw = updated_task.model_dump()
    with conn:
        cursor = conn.cursor()
        cursor.execute(
            """UPDATE taskList
               SET title = ?, desc = ?, due = ?, timeSpent = ?, taskOrder = ?
               WHERE id = ?""",
            (
                raw["title"],
                raw["desc"],
                raw["due"],
                raw["timeSpent"],
                raw["taskOrder"],
                raw["id"],
            ),
        )
        cursor.execute("DELETE FROM taskGoals WHERE taskId = ?", (updated_task.id,))
        cursor.executemany(
            "INSERT OR IGNORE INTO taskGoals (taskId, goalId) VALUES (?, ?)",
            [(updated_task.id, goal_id) for goal_id in updated_task.aGoals],
        )
    return updated_task


class ReorderRequest(BaseModel):
    """Request body containing the desired task order."""

    taskIds: list[str]


@app.put("/tasks/reorder/")
async def reorder(req: ReorderRequest):
    """Persist a new ordering for every task."""
    requested_ids = req.taskIds
    if len(requested_ids) != len(set(requested_ids)):
        raise HTTPException(status_code=400, detail="IDs cannot be duped")
    with conn:
        cursor = conn.cursor()
        cursor.execute("SELECT id FROM taskList")
        rows = cursor.fetchall()
        existing_ids = {row["id"] for row in rows}
        if set(requested_ids) != existing_ids:
            raise HTTPException(
                status_code=400,
                detail="Task IDs do not match the stored tasks",
            )

        updates = [(index + 1, task_id) for index, task_id in enumerate(requested_ids)]

        cursor.executemany(
            """
            UPDATE taskList
            SET taskOrder = ?
            WHERE id = ?
            """,
            updates,
        )
    return {"status": "ok", "taskIds": requested_ids}


@app.get("/health")
def hey():
    """Report that the backend is running."""
    print(
        "I am working okay! Don't care about the frontend tho so might have to watch out for that!"
    )


class ICLog(BaseModel):
    """A single IC performance log entry."""

    id: str
    report: str
    timestamp: str


@app.post("/log/IC")
def log_ic_performance(log: ICLog):
    """Store an IC performance log entry."""
    with conn:
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO ICLogs VALUES (?, ?, ?)",
            (log.id, log.report, log.timestamp),
        )


@app.get("/log/IC")
def get_ic_logs():
    """Return every stored IC performance log entry."""
    try:
        with conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM ICLogs")
            data = cursor.fetchall()
            return data
    except sqlite3.OperationalError:
        print("Could not load IC logs")
        return []


# GOAL MANAGEMENT
class Goal(BaseModel):
    """A goal stored in the goal list."""

    name: str
    id: str
    aTaskIds: list[str]


@app.get("/goals")
def get_goals():
    """Return all goals with their associated task IDs."""
    try:
        with conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM goalList")
            goals = [dict(row) for row in cursor.fetchall()]
            for goal in goals:
                cursor.execute(
                    "SELECT taskId FROM taskGoals WHERE goalId = ?", (goal["id"],)
                )

                goal["aTaskIds"] = [row["TaskId"] for row in cursor.fetchall()]
            return goals
    except sqlite3.DatabaseError as error:
        logger.exception("Failed to Load Goals from SQLite")
        raise HTTPException(
            status_code=500,
            detail="The Goal Database could not be read",
        ) from error


@app.post("/goals")
def create_goal(req: Goal):
    """Create a goal and its initial task associations."""
    try:
        with conn:
            cursor = conn.cursor()
            cursor.execute("INSERT INTO GoalList values (?, ?)", (req.id, req.name))
            cursor.executemany(
                "INSERT INTO taskGoals values (?, ?)",
                [(taskId, req.id) for taskId in req.aTaskIds],
            )
    except sqlite3.DatabaseError as error:
        logger.exception("Failed to insert goal")
        raise HTTPException(
            status_code=500,
            detail="Goal could not be inserted",
        ) from error


@app.put("/goals")
def update_goals(req: Goal):
    """Update a goal's name and add any new task associations."""
    try:
        with conn:
            cursor = conn.cursor()
            cursor.execute(
                "UPDATE goalList set name = ? WHERE id= ?", (req.name, req.id)
            )
            # Now the fun part: Updating if the goal has new tasks associated to it
            cursor.execute("DELETE FROM taskGoals WHERE goalId = ?", (req.id,))
            cursor.executemany(
                "INSERT OR IGNORE INTO taskGoals VALUES (?, ?)",
                [(a_task, req.id) for a_task in req.aTaskIds],
            )
    except sqlite3.DatabaseError as error:
        logger.exception("Failed to update a goal")
        raise HTTPException(
            status_code=500, detail="Goal could not be updated"
        ) from error


class delGoal(BaseModel):
    id: str


@app.delete("/goals")
def delete_goal(req: delGoal):
    """Delete a goal and its task associations."""
    try:
        with conn:
            cursor = conn.cursor()
            cursor.execute("DELETE FROM goalList WHERE ? == id", (req.id,))
            # Now the other fun part, delete every task-goal that has goal id'ed
            cursor.execute("DELETE FROM taskGoals WHERE ? == goalId", (req.id,))
    except sqlite3.DatabaseError as error:
        logger.exception("Failed to delete Goal")
        raise HTTPException(
            status_code=500, detail="Goal could not be deleted"
        ) from error


app.mount("/", StaticFiles(directory=frontend_dir, html=True), name="frontend")
