from pydantic import BaseModel
from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import logging
import sqlite3

conn = sqlite3.connect("tasks.db", check_same_thread=False)
conn.row_factory = sqlite3.Row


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


createTaskTable()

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


logger = logging.getLogger(__name__)


@app.get("/tasks")
def getTasks():
    try:
        with conn:
            cursor = conn.cursor()
            cursor.execute(
                "SELECT id, title, desc, due, timeSpent,taskOrder FROM taskList ORDER BY taskOrder ASC"
            )
            rows = cursor.fetchall()
            return [dict(row) for row in rows]
    except sqlite3.DatabaseError as error:
        logger.exception("Failed to Load Tasks from SQLite")
        raise HTTPException(
            status_code=500,
            detail="The Task Database could not be read",
        ) from error


@app.post("/tasks")
def newTask(task: Task):
    raw = task.model_dump()
    with conn:
        cursor = conn.cursor()
        cursor.execute(
            "INSERT OR REPLACE INTO taskList (id, title, desc, due, timeSpent, taskOrder) VALUES (?, ?, ?, ?, ?,?)",
            (
                raw["id"],
                raw["title"],
                raw["desc"],
                raw["due"],
                raw["timeSpent"],
                raw["taskOrder"],
            ),
        )
    return task


class deleteRequest(BaseModel):
    taskID: str


@app.delete("/tasks")
def deleteTask(delReq: deleteRequest):
    raw = delReq.model_dump()
    with conn:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM taskList WHERE id = ?", (raw["taskID"],))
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
    return NewTask


class reorderReq(BaseModel):
    taskIds: list


@app.get("tasks/reorder")
async def reorder(req: reorderReq):
    return 1
    # TODO: Finish this
    raw = req.model_dump()
    tasks = await getTasks()
    for task, id in tasks, raw:
        pass


@app.get("/health")
def hey():
    print(
        "I am working okay! Don't care about the frontend tho so might have to watch out for that!"
    )


app.mount("/", StaticFiles(directory=frontend_dir, html=True), name="frontend")
