LAS PALMAS MEDICAL DATABASE MANAGEMENT SYSTEM Phase 2 - README

PROJECT OVERVIEW This project is a web-based database management
application for the Las Palmas Medical database. It uses MySQL for data
storage, FastAPI (Python) for the backend API, and React with Vite for
the frontend.

FEATURES - Retrieve and display records from database tables. - Insert
records into a selected table. - Calculate the average of a selected
numeric column. - Delete records based on specified conditions. -
Dashboard with database overview and navigation.

REQUIREMENTS - Python 3 installed - MySQL Server running - Node.js and
npm installed - The Las Palmas Medical MySQL database created and
populated - Database connection settings configured in database.py

HOW TO RUN THE PROJECT

1.  Start MySQL Make sure MySQL Server is running and the
    las_palmas_medical database is available.

2.  Start the FastAPI backend Open Terminal and navigate to the project
    root folder:

    cd ~/Downloads/“final project DBMS”

    Activate the virtual environment:

    source venv/bin/activate

    Start the API server:

    uvicorn main:app –reload

    The backend runs at: http://127.0.0.1:8000

    API documentation (Swagger): http://127.0.0.1:8000/docs

3.  Start the React frontend Open a SECOND Terminal window and navigate
    to the frontend folder:

    cd ~/Downloads/“final project DBMS”/frontend

    Start the frontend development server:

    npm run dev

    Vite will print the local website address (usually
    http://localhost:5176). Open the address shown in the terminal in a
    web browser.

HOW TO USE THE APPLICATION - Dashboard: view the overview and navigate
to the available operations. - Retrieve: select a database table from
the sidebar to display its records. - Insert: select a table and enter
the values for the record to be inserted. - Average: select a table and
numeric column to calculate its average. - Delete: select a table,
specify conditions, review matching records, and confirm deletion.

IMPORTANT - Keep both backend and frontend terminal windows running
while using the application. - Stop a development server by pressing
Ctrl+C in its terminal. - If port 8000 is already in use, check for an
existing backend process before starting another. - Do not share
database credentials. Keep the database username/password in database.py
and configure them for your local MySQL setup. - If the database
connection fails, verify that MySQL is running and that database.py
contains the correct host, port, database name, username, and password.
