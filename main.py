from fastapi.middleware.cors import CORSMiddleware
from fastapi import FastAPI, HTTPException
import mysql.connector
from pydantic import BaseModel

from database import get_db_connection

app = FastAPI()

# Allow the React app from any localhost / 127.0.0.1 port (5173, 5176, ...)
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1):\d+",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class InsertRequest(BaseModel):
    values: dict


class DeleteRequest(BaseModel):
    conditions: dict


# Retrieve all data from a table
@app.get("/tables/{table_name}")
def get_table_data(table_name: str):

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        # Get all table names from the database
        cursor.execute("SHOW TABLES")
        tables = [row[list(row.keys())[0]] for row in cursor.fetchall()]

        # Check whether the requested table exists
        if table_name not in tables:
            raise HTTPException(status_code=404, detail="Table not found")

        # Retrieve all records from the selected table
        query = f"SELECT * FROM `{table_name}`"
        cursor.execute(query)

        records = cursor.fetchall()

        # Return the records
        return records

    finally:
        cursor.close()
        connection.close()


# Return the column names (and details) of a table
@app.get("/columns/{table_name}")
def get_columns(table_name: str):

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute("SHOW TABLES")
        tables = [row[list(row.keys())[0]] for row in cursor.fetchall()]

        if table_name not in tables:
            raise HTTPException(status_code=404, detail="Table not found")

        cursor.execute(f"SHOW COLUMNS FROM `{table_name}`")
        return cursor.fetchall()

    finally:
        cursor.close()
        connection.close()


# Average of a numeric column
@app.get("/average/{table_name}/{column_name}")
def get_average(table_name: str, column_name: str):

    connection = get_db_connection()
    cursor = connection.cursor()

    try:
        cursor.execute("SHOW TABLES")
        tables = [row[0] for row in cursor.fetchall()]

        if table_name not in tables:
            raise HTTPException(status_code=404, detail="Table not found")

        cursor.execute(f"SHOW COLUMNS FROM `{table_name}`")
        columns = [row[0] for row in cursor.fetchall()]

        if column_name not in columns:
            raise HTTPException(status_code=404, detail="Column not found")

        query = f"SELECT AVG(`{column_name}`) FROM `{table_name}`"
        cursor.execute(query)

        result = cursor.fetchone()

        return {
            "table": table_name,
            "column": column_name,
            "average": result[0]
        }

    finally:
        cursor.close()
        connection.close()


# Insert one record into a table
@app.post("/insert/{table_name}")
def insert_record(table_name: str, request: InsertRequest):

    connection = get_db_connection()
    cursor = connection.cursor()

    try:
        cursor.execute("SHOW TABLES")
        tables = [row[0] for row in cursor.fetchall()]

        if table_name not in tables:
            raise HTTPException(status_code=404, detail="Table not found")

        cursor.execute(f"SHOW COLUMNS FROM `{table_name}`")
        columns = [row[0] for row in cursor.fetchall()]

        for column in request.values:
            if column not in columns:
                raise HTTPException(
                    status_code=400,
                    detail=f"Invalid column: {column}"
                )

        insert_columns = list(request.values.keys())
        placeholders = ", ".join(["%s"] * len(insert_columns))
        column_names = ", ".join([f"`{col}`" for col in insert_columns])

        query = f"INSERT INTO `{table_name}` ({column_names}) VALUES ({placeholders})"
        values = tuple(request.values[col] for col in insert_columns)

        cursor.execute(query, values)
        connection.commit()

        return {
            "message": "Record inserted successfully",
            "table": table_name,
            "inserted_values": request.values
        }

    except mysql.connector.Error as e:
        connection.rollback()
        raise HTTPException(status_code=400, detail=str(e))

    finally:
        cursor.close()
        connection.close()


# Delete records from a table based on specific conditions
@app.delete("/delete/{table_name}")
def delete_record(table_name: str, request: DeleteRequest):

    connection = get_db_connection()
    cursor = connection.cursor()

    try:
        cursor.execute("SHOW TABLES")
        tables = [row[0] for row in cursor.fetchall()]

        if table_name not in tables:
            raise HTTPException(status_code=404, detail="Table not found")

        cursor.execute(f"SHOW COLUMNS FROM `{table_name}`")
        columns = [row[0] for row in cursor.fetchall()]

        if not request.conditions:
            raise HTTPException(
                status_code=400,
                detail="Delete conditions cannot be empty"
            )

        for column in request.conditions:
            if column not in columns:
                raise HTTPException(
                    status_code=400,
                    detail=f"Invalid column: {column}"
                )

        where_clauses = []
        values = []

        for column, value in request.conditions.items():
            where_clauses.append(f"`{column}` = %s")
            values.append(value)

        where_query = " AND ".join(where_clauses)

        query = f"DELETE FROM `{table_name}` WHERE {where_query}"

        cursor.execute(query, tuple(values))
        connection.commit()

        return {
            "message": "Delete operation completed",
            "table": table_name,
            "rows_deleted": cursor.rowcount,
            "conditions": request.conditions
        }

    except mysql.connector.Error as e:
        connection.rollback()
        raise HTTPException(status_code=400, detail=str(e))

    finally:
        cursor.close()
        connection.close()