import base64
import json
import sqlite3
import sys

db = sqlite3.connect(f"file:{sys.argv[1]}?mode=ro", uri=True)
objects = db.execute("SELECT type, name, sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' ORDER BY CASE type WHEN 'table' THEN 0 WHEN 'index' THEN 1 ELSE 2 END, rowid").fetchall()
fixture = {"schema": [sql for _, _, sql in objects], "tables": []}
column_types = {}
for kind, name, _ in objects:
    if kind != 'table':
        continue
    quoted = '"' + name.replace('"', '""') + '"'
    for _, column, datatype, *_ in db.execute(f'PRAGMA table_info({quoted})'):
        column_types.setdefault(column, set()).add(datatype.upper())
    cursor = db.execute(f'SELECT * FROM {quoted}')
    columns = [column[0] for column in cursor.description]
    rows = [[{"blob": base64.b64encode(value).decode()} if isinstance(value, bytes) else value for value in row] for row in cursor]
    fixture['tables'].append({"name": name, "columns": columns, "rows": rows})
fixture['date_columns'] = [name for name, types in column_types.items() if types and types <= {'DATE', 'DATETIME', 'TIMESTAMP'}]
json.dump(fixture, sys.stdout)
