# zenith
An tailored Task Manager, meant to aid you in surpassing your self.

## How to run:
In project root, you must set up a venv with Fastapi and uvicorn installed (Pending: Add a requirements lock file with uv)
Then cd into backend and run: `uvicorn main:app --reload`
Zenith will be accessible through localhost:8000/

## Features
### Task Management: 
Editable tasks which can be executed and timed accordingly (Using the selectbox for task execution. Currently time tracking uses Real, absolute time, but I have plans to make it relative to global stopwatch time delta)
### Time Tracking:
Cycle alarms: Cycle as the mininal, user-defined unit of work, once ended, the user is prompted a message (Custom, i.e. Strech, read) and is able to enter the InterCycle, an break period with defined amount to execute the prompt.
	- There's also a textarea upon which you can log (For your own reference and introspection) what you did and how it felt during that cycle (For example: I coded a backend in Java for Zenith, and It felt good, flowstate was achieved)
    - The alarm cannot yet have a custom defined sound
In settings, you can also toggle a ticking sound, if it helps you stay focused (I'm still designing the sound itself, be warned! Just in case it is trashy)

