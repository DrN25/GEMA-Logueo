# -*- coding: utf-8 -*-
import os
import re

MD_PATH = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "02_LOGUEO_GENERAL_LGG.md"))

with open(MD_PATH, "r", encoding="utf-8") as f:
    text = f.read()

sections = re.split(r'\n(?=#### `)', text)
target_names = ['de', 'a', 'rec_m']

for sec in sections:
    first_line = sec.strip().splitlines()[0] if sec.strip() else ""
    for name in target_names:
        if first_line.startswith(f"#### `{name}`"):
            print(f"\n==================== FULL SECTION: {name} ====================")
            print(sec.strip())

