from __future__ import annotations

from pathlib import Path

import pandas as pd

CITIES = {
    "Chennai": {
        "center": (13.0827, 80.2707),
        "regions": ["Chennai East", "Chennai West", "Chennai North", "Chennai South"],
    },
    "Mumbai": {
        "center": (19.0760, 72.8777),
        "regions": ["Mumbai Central", "Mumbai North", "Mumbai South", "Mumbai West"],
    },
}

SPECIALTIES = ["Cardiology", "Endocrinology", "Oncology", "Internal Medicine", "Neurology", "Pulmonology"]
FIRST = ["Arvind", "Sunita", "Vikram", "Deepa", "Karthik", "Meera", "Rahul", "Anita", "Suresh", "Priya"]
LAST = ["Iyer", "Menon", "Reddy", "Nair", "Rao", "Kumar", "Shah", "Pillai", "Gupta", "Desai"]


def build_frames() -> tuple[pd.DataFrame, pd.DataFrame]:
    reps = []
    hcps = []
    rep_n = 1
    hcp_n = 1
    for city, meta in CITIES.items():
        lat0, lng0 = meta["center"]
        for r_i, region in enumerate(meta["regions"]):
            for local in range(2):
                dx = (r_i - 1.5) * 0.08 + local * 0.03
                dy = (local - 0.5) * 0.06
                rep_id = f"REP{rep_n:03d}"
                reps.append(
                    {
                        "rep_id": rep_id,
                        "rep_name": f"Sales Rep {rep_n}",
                        "city": city,
                        "region": region,
                        "capacity": 12 + (rep_n % 4),
                        "lat": round(lat0 + dx, 4),
                        "lng": round(lng0 + dy, 4),
                    }
                )
                for k in range(8):
                    jitter_x = ((k % 4) - 1.5) * 0.02
                    jitter_y = ((k // 4) - 0.5) * 0.025
                    uneven = 18 if local == 0 and k < 6 else 6
                    workload = 28 + (k * 3) + (8 if local == 0 else -4)
                    hcps.append(
                        {
                            "hcp_id": f"HCP{hcp_n:04d}",
                            "hcp_name": f"Dr. {FIRST[hcp_n % len(FIRST)]} {LAST[hcp_n % len(LAST)]}",
                            "city": city,
                            "region": region,
                            "lat": round(lat0 + dx + jitter_x, 4),
                            "lng": round(lng0 + dy + jitter_y, 4),
                            "specialty": SPECIALTIES[hcp_n % len(SPECIALTIES)],
                            "rx_potential": 420 + hcp_n * 7 + k * 35,
                            "workload": max(12, workload + (uneven if k % 2 == 0 else 0) // 3),
                            "current_rep": rep_id,
                            "travel_time": 18 + k * 2,
                        }
                    )
                    hcp_n += 1
                rep_n += 1
    return pd.DataFrame(hcps), pd.DataFrame(reps)


def main() -> None:
    out = Path(__file__).resolve().parent
    hcps, reps = build_frames()
    hcps.to_csv(out / "hcp_sample.csv", index=False)
    reps.to_csv(out / "rep_sample.csv", index=False)
    print(f"Wrote {len(hcps)} HCPs and {len(reps)} reps to {out}")


if __name__ == "__main__":
    main()
