from pydantic import BaseModel
from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import logging
import sqlite3

DB_PATH = Path(__file__).resolve().parent / "tasks.db"
conn = sqlite3.connect(DB_PATH, check_same_thread=False)
conn.row_factory = sqlite3.Row
conn.execute("PRAGMA foreign_keys = ON")


def createTaskTable():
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


def createTGLTable():
    with conn:
        cursor = conn.cursor()
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS taskGoals (
                taskId TEXT NOT NULL,
                goalId TEXT NOT NULL,
                PRIMARY KEY (taskId, goalId),
                FOREIGN KEY (taskId) REFERENCES taskList(id) ON DELETE CASCADE
        )""")


def createGoalsTable():
    with conn:
        cursor = conn.cursor()
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS goalList (
                id TEXT PRIMARY KEY NOT NULL,
                name TEXT NOT NULL,
                timestamp TEXT NOT NULL
            )
        """)


def createICLogsTable():
    with conn:
        cursor = conn.cursor()
        cursor.execute(""" 
            CREATE TABLE IF NOT EXISTS ICLogs (
                id TEXT PRIMARY KEY NOT NULL,
                report TEXT NOT NULL,
                timestamp TEXT NOT NULL
            )
        """)


createTaskTable()
createGoalsTable()
createTGLTable()
createICLogsTable()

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
    title: str
    desc: str
    due: str
    id: str
    timeSpent: int
    taskOrder: int
    aGoals: list[str]


logger = logging.getLogger(__name__)


@app.get("/tasks")
def getTasks():
    try:
        with conn:
            cursor = conn.cursor()
            # Task table doesn't care about goals, we just sneakly load them normaly very cool
            cursor.execute(
                "SELECT id, title, desc, due, timeSpent, taskOrder FROM taskList ORDER BY taskOrder ASC"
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
def newTask(task: Task):
    with conn:
        cursor = conn.cursor()
        cursor.execute(
            "INSERT OR REPLACE INTO taskList (id, title, desc, due, timeSpent, taskOrder) VALUES (?, ?, ?, ?, ?,?)",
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
            [(task.id, goalId) for goalId in task.aGoals],
        )

    return task


class deleteRequest(BaseModel):
    taskID: str


@app.delete("/tasks")
def deleteTask(delReq: deleteRequest):
    with conn:
        cursor = conn.cursor()

        cursor.execute(
            "SELECT taskOrder FROM taskList WHERE id = ?",
            (delReq.taskID,),
        )
        row = cursor.fetchone()

        if row is None:
            raise HTTPException(status_code=404, detail="Task not found")

        deletedOrder = row["taskOrder"]

        cursor.execute(
            "DELETE FROM taskList WHERE id = ?",
            (delReq.taskID,),
        )
        cursor.execute(
            """
            UPDATE taskList
            SET taskOrder = taskOrder - 1
            WHERE taskOrder > ?
            """,
            (deletedOrder,),
        )
    return {"status": "ok"}


@app.put("/tasks")
def updateTask(NewTask: Task):
    raw = NewTask.model_dump()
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
        cursor.execute("DELETE FROM taskGoals WHERE taskId = ?", (NewTask.id,))
        cursor.executemany(
            "INSERT OR IGNORE INTO taskGoals (taskId, goalId) VALUES (?, ?)",
            [(NewTask.id, goalId) for goalId in NewTask.aGoals],
        )
    return NewTask


class reorderReq(BaseModel):
    taskIds: list[str]


@app.put("/tasks/reorder/")
async def reorder(req: reorderReq):
    requestedIds = req.taskIds
    if len(requestedIds) != len(set(requestedIds)):
        raise HTTPException(status_code=400, detail="IDs cannot be duped")
    with conn:
        cursor = conn.cursor()
        cursor.execute("SELECT id FROM taskList")
        rows = cursor.fetchall()
        existingIds = {row["id"] for row in rows}
        if set(requestedIds) != existingIds:
            raise HTTPException(
                status_code=400,
                detail="Task IDs do not match the stored tasks",
            )

        updates = [(index + 1, taskId) for index, taskId in enumerate(requestedIds)]

        cursor.executemany(
            """
            UPDATE taskList
            SET taskOrder = ?
            WHERE id = ?
            """,
            updates,
        )
    return {"status": "ok", "taskIds": requestedIds}


@app.get("/health")
def hey():
    print(
        "I am working okay! Don't care about the frontend tho so might have to watch out for that!"
    )


class ICLog(BaseModel):
    id: str
    report: str
    timestamp:str


@app.post("/log/IC")
def logICPerformance(log: ICLog):
    with conn:
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO ICLogs VALUES (?, ?, ?)",
            (
                log.id,
                log.report,
                log.timestamp
            ),
        )


@app.get("/log/IC")
def getICLogs():
    with conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM ICLogs")
        data = cursor.fetchall()
        return data


app.mount("/", StaticFiles(directory=frontend_dir, html=True), name="frontend")
