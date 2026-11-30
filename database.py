import mysql.connector

def get_db_connection():
    connection = mysql.connector.connect(
        host="localhost",
        user="root",
        password="Atk9677361324@",
        database="las_palmas_medical"
    )

    return connection