# scripts/write_fichas_03.py
# -*- coding: utf-8 -*-
"""
Writes out data_03_fichas.py
"""
import sys
import os

OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), "data_03_fichas.py"))

with open(OUT, "w", encoding="utf-8") as f:
    f.write("# -*- coding: utf-8 -*-\n")
    f.write("FICHAS = {}\n")

print("Initialized data_03_fichas.py")

