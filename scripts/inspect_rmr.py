import os

repo_root = r"Logueo/GEMA-Logueo"
t_path = os.path.join(repo_root, "backend/tests/test_rule_engine.py")
with open(t_path, encoding="utf-8") as f:
    lines = f.readlines()

for i, l in enumerate(lines[318:364], 319):
    print(f"L{i}: {l.strip()[:100]}")
