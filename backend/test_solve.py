from app.io import parse_hcp_file, parse_rep_file
from app.optimizer import run_optimization
import time

print("Parsing files...")
with open("../Expanded_HCP_Dataset_5000 (1) (1).xlsx", "rb") as f1, open("../Expanded_Sales_Representatives_With_Medicines.xlsx", "rb") as f2:
    class FileObj:
        def __init__(self, filename, file):
            self.filename = filename
            self.file = file
    hcps = parse_hcp_file(FileObj("hcp.xlsx", f1))
    reps = parse_rep_file(FileObj("rep.xlsx", f2))

print(f"Loaded {len(hcps)} HCPs and {len(reps)} Reps")

start = time.time()
try:
    res = run_optimization(
        hcps=hcps,
        reps=reps,
        locks={},
        city="Chennai",
        region="Chennai-North",
        priority="balance_territories",
        capacity="proportional",
        workload_tolerance=0.15,
        potential_tolerance=0.15,
        max_reassignment=0.2
    )
    print("SUCCESS in", time.time() - start, "seconds!")
    print("Keys:", res.keys())
except Exception as e:
    print("ERROR:", e)
