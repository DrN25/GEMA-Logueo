import os
import re

repo_root = r"Logueo/GEMA-Logueo"
tests_dir = os.path.join(repo_root, "tests")

print("Searching tests for structural/est...")
for root, _, files in os.walk(tests_dir):
    for f in files:
        if f.endswith((".py", ".mjs", ".ts", ".js")):
            fpath = os.path.join(root, f)
            with open(fpath, encoding="utf-8", errors="ignore") as tf:
                content = tf.read()
            if any(k in content for k in ["R200", "R201", "R202", "R204", "R210", "STRUCT_", "LogueoEstructural"]):
                print(f"Match in: {os.path.relpath(fpath, repo_root)}")
