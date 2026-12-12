# -*- coding: utf-8 -*-
import os
import re

MD_PATH = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "02_LOGUEO_GENERAL_LGG.md"))

with open(MD_PATH, "r", encoding="utf-8") as f:
    text = f.read()

sections = re.split(r'\n(?=#### `)', text)

for sec in sections:
    first_line = sec.strip().splitlines()[0] if sec.strip() else ""
    for target in ['rqd_m', 'lrf_m', 'small_frag_m', 'sum_frags', 'rqd_pct', 'frf']:
        if first_line.startswith(f"#### `{target}`"):
            print(f"\n============================== {target} ==============================")
            print(sec.strip())

