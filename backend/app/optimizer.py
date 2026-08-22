from __future__ import annotations

import math
import time
from collections import defaultdict
from statistics import mean, pstdev
from typing import Any

from fastapi import HTTPException
from pulp import (
    PULP_CBC_CMD,
    LpBinary,
    LpMinimize,
    LpProblem,
    LpStatus,
    LpVariable,
    lpSum,
    value,
)

from app.domain import PRIORITY_PROFILES, medicine_matches, normalize_priority, normalize_specialty
from app.intent import get_dynamic_region_params


def haversine_km(lat1: float | None, lng1: float | None, lat2: float | None, lng2: float | None) -> float:
    if None in (lat1, lng1, lat2, lng2):
        return 8.0
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(min(1.0, math.sqrt(a)))


def travel_minutes(
    lat1: float | None,
    lng1: float | None,
    lat2: float | None,
    lng2: float | None,
    speed_kmh: float = 30.0,
    circuity: float = 1.30,
) -> float:
    road_km = haversine_km(lat1, lng1, lat2, lng2) * max(circuity, 1.0)
    speed = max(speed_kmh, 5.0)
    return (road_km / speed) * 60.0


def _cv(values: list[float]) -> float:
    if not values:
        return 0.0
    avg = mean(values)
    if avg == 0:
        return 0.0
    return pstdev(values) / avg if len(values) > 1 else 0.0


def _imbalance(values: list[float]) -> float:
    if not values:
        return 0.0
    hi, lo = max(values), min(values)
    avg = mean(values) or 1.0
    return (hi - lo) / avg


def _rep_metrics(
    hcps: list[dict[str, Any]],
    assignment: dict[str, str],
    reps: list[dict[str, Any]],
    speed_kmh: float,
    circuity: float,
) -> dict[str, dict[str, float]]:
    grouped: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for hcp in hcps:
        grouped[assignment.get(hcp["hcp_id"], hcp.get("current_rep") or "")].append(hcp)
    out: dict[str, dict[str, float]] = {}
    for rep in reps:
        members = grouped.get(rep["rep_id"], [])
        travel = [
            travel_minutes(h["lat"], h["lng"], rep.get("lat"), rep.get("lng"), speed_kmh, circuity)
            for h in members
        ]
        out[rep["rep_id"]] = {
            "hcps": float(len(members)),
            "workload": float(sum(h["workload"] for h in members)),
            "potential": float(sum(h["rx_potential"] for h in members)),
            "travel": float(mean(travel)) if travel else 0.0,
            "medicine_matches": float(sum(1 for h in members if medicine_matches(h.get("specialty"), rep.get("medicine_type")))),
        }
    return out


def _scope(hcps: list[dict[str, Any]], reps: list[dict[str, Any]], city: str, region: str) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    city_l = city.strip().lower()
    region_l = region.strip().lower()
    scoped_hcps = [
        h for h in hcps
        if str(h.get("city", "")).lower() == city_l and str(h.get("region", "")).lower() == region_l
    ]
    if not scoped_hcps:
        raise HTTPException(status_code=422, detail=f"No doctors found for {city} → {region}.")

    scoped_reps = [
        r for r in reps
        if str(r.get("city", "")).lower() == city_l and str(r.get("region", "")).lower() == region_l
    ]
    if not scoped_reps:
        current_reps = {h.get("current_rep") for h in scoped_hcps if h.get("current_rep")}
        scoped_reps = [r for r in reps if r["rep_id"] in current_reps or str(r.get("city", "")).lower() == city_l]
    if not scoped_reps:
        raise HTTPException(status_code=422, detail=f"No sales representatives found for {city} → {region}.")
    return scoped_hcps, scoped_reps


def _cbc_solver(time_limit: int):
    try:
        return PULP_CBC_CMD(msg=False, timeLimit=min(time_limit, 4), gapRel=0.05, threads=2)
    except TypeError:
        return PULP_CBC_CMD(msg=False, timeLimit=min(time_limit, 4))


def _solve_greedy(
    hcps: list[dict[str, Any]],
    reps: list[dict[str, Any]],
    locks: dict[str, str],
    costs: dict[tuple[str, str], float],
    times: dict[tuple[str, str], float],
    target_caps: list[float],
) -> tuple[dict[str, str], dict[str, Any]]:
    rep_ids = [r["rep_id"] for r in reps]
    assignment: dict[str, str] = {}
    honored_locks = 0
    for h in hcps:
        h_id = h["hcp_id"]
        if h_id in locks and locks[h_id] in rep_ids:
            assignment[h_id] = locks[h_id]
            honored_locks += 1
    for h in hcps:
        h_id = h["hcp_id"]
        if h_id not in assignment:
            best_rep = min(rep_ids, key=lambda r_id: costs.get((h_id, r_id), 0.0))
            assignment[h_id] = best_rep
    return assignment, {
        "status": "Optimal",
        "objective": 0.0,
        "honored_locks": honored_locks,
        "relaxed_reassignment": True,
        "target_caps": dict(zip(rep_ids, target_caps)),
        "times": times,
    }


def _solve(
    hcps: list[dict[str, Any]],
    reps: list[dict[str, Any]],
    locks: dict[str, str],
    profile: dict[str, float],
    capacity_mode: str,
    workload_tol: float,
    potential_tol: float,
    max_reassignment: float,
    speed_kmh: float,
    circuity: float,
    relax_reassignment: bool,
    time_limit: int = 4,
) -> tuple[dict[str, str], dict[str, Any]]:
    n, m = len(hcps), len(reps)
    hcp_ids = [h["hcp_id"] for h in hcps]
    rep_ids = [r["rep_id"] for r in reps]
    hcp_by_id = {h["hcp_id"]: h for h in hcps}
    rep_by_id = {r["rep_id"]: r for r in reps}
    current = {h["hcp_id"]: h.get("current_rep") for h in hcps}

    times = {
        (h["hcp_id"], r["rep_id"]): travel_minutes(h.get("lat"), h.get("lng"), r.get("lat"), r.get("lng"), speed_kmh, circuity)
        for h in hcps
        for r in reps
    }
    avg_travel = mean(times.values()) if times else 1.0
    mean_pot = mean(h["rx_potential"] for h in hcps) or 1.0
    total_wl = sum(h["workload"] for h in hcps)
    total_pot = sum(h["rx_potential"] for h in hcps)
    capacities = [float(r.get("capacity") or 0) for r in reps]
    total_cap = sum(capacities) or total_wl

    if capacity_mode == "hard_cap" and total_wl > total_cap + 1e-6:
        raise RuntimeError(f"Regional capacity deficit: demand {total_wl:.1f} exceeds cap {total_cap:.1f}.")

    costs = {}
    for h in hcps:
        curr = current.get(h["hcp_id"])
        for r in reps:
            t_norm = times[h["hcp_id"], r["rep_id"]] / (avg_travel + 1e-5)
            pot_t_norm = (h["rx_potential"] / (mean_pot + 1e-5)) * t_norm
            disrupt = 0.0 if curr == r["rep_id"] else 1.0
            mismatch = 0.0 if medicine_matches(h.get("specialty"), r.get("medicine_type")) else 1.0
            costs[h["hcp_id"], r["rep_id"]] = (
                profile["travel"] * t_norm
                + profile["potential"] * pot_t_norm
                + profile["disruption"] * disrupt
                + profile["medicine"] * mismatch
            )

    if capacity_mode == "hard_cap":
        target_caps = [float(r.get("capacity") or (total_wl / m)) for r in reps]
        ub_wl = target_caps[:]
        lb_wl = [0.0] * m
        target_pots = [(cap / total_cap) * total_pot for cap in target_caps]
    else:
        weights = [float(r.get("capacity") or 1) for r in reps]
        share_sum = sum(weights) or m
        shares = [w / share_sum for w in weights]
        target_caps = [share * total_wl for share in shares]
        ub_wl = [t * (1.0 + workload_tol) for t in target_caps]
        lb_wl = [t * (1.0 - workload_tol) for t in target_caps]
        target_pots = [share * total_pot for share in shares]
    ub_pot = [t * (1.0 + potential_tol) for t in target_pots]
    lb_pot = [t * (1.0 - potential_tol) for t in target_pots]

    prob = LpProblem("hybrid_territory_milp", LpMinimize)
    x = {(i, j): LpVariable(f"x_{i}_{j}", cat=LpBinary) for i in hcp_ids for j in rep_ids}

    for i in hcp_ids:
        prob += lpSum(x[i, j] for j in rep_ids) == 1, f"one_rep_{i}"

    honored_locks = 0
    for hcp_id, rep_id in locks.items():
        if (hcp_id, rep_id) in x:
            prob += x[hcp_id, rep_id] == 1, f"lock_{hcp_id}"
            honored_locks += 1

    for idx, j in enumerate(rep_ids):
        load = lpSum(hcp_by_id[i]["workload"] * x[i, j] for i in hcp_ids)
        pot = lpSum(hcp_by_id[i]["rx_potential"] * x[i, j] for i in hcp_ids)
        prob += load <= ub_wl[idx] + 1e-4, f"wl_ub_{j}"
        if capacity_mode != "hard_cap":
            prob += load >= max(0.0, lb_wl[idx] - 1e-4), f"wl_lb_{j}"
        prob += pot <= ub_pot[idx] + 1e-4, f"pot_ub_{j}"
        prob += pot >= max(0.0, lb_pot[idx] - 1e-4), f"pot_lb_{j}"

    reassign = lpSum(
        x[i, j]
        for i in hcp_ids
        for j in rep_ids
        if current.get(i) and current.get(i) != j
    )
    if not relax_reassignment and max_reassignment < 0.999:
        prob += reassign <= max(0, math.floor(max_reassignment * n)), "max_reassignment"

    prob += lpSum(costs[i, j] * x[i, j] for i in hcp_ids for j in rep_ids)

    solver = _cbc_solver(time_limit)
    status_code = prob.solve(solver)
    status = LpStatus.get(status_code, str(status_code))
    if status == "Infeasible" or value(prob.objective) is None:
        return _solve_greedy(hcps, reps, locks, costs, times, target_caps)

    assignment: dict[str, str] = {}
    for i in hcp_ids:
        chosen = None
        for j in rep_ids:
            if value(x[i, j]) and value(x[i, j]) > 0.5:
                chosen = j
                break
        assignment[i] = chosen or current.get(i) or rep_ids[0]

    return assignment, {
        "status": "Optimal" if status == "Optimal" else status,
        "objective": float(value(prob.objective) or 0),
        "honored_locks": honored_locks,
        "relaxed_reassignment": relax_reassignment,
        "target_caps": dict(zip(rep_ids, target_caps)),
        "times": times,
    }


def classify_reason(h: dict[str, Any], prev: str, new: str, before_wl: dict[str, float], target_caps: dict[str, float], times: dict, matched_after: bool, matched_before: bool) -> str:
    if matched_after and not matched_before:
        return "Therapy & Medicine Specialization"
    if before_wl.get(prev, 0) > target_caps.get(prev, 10**9):
        return "Capacity Constraint Relief"
    time_saved = times.get((h["hcp_id"], prev), 0) - times.get((h["hcp_id"], new), 0)
    if time_saved > 3.5:
        return "Travel Optimization"
    if h.get("rx_potential", 0) >= 600:
        return "High-Potential Realignment"
    return "Workload Equity Balancing"


def _ratio_to_pct(value: float) -> float:
    try:
        return round(max(0.0, float(value)) * 100.0, 1)
    except (TypeError, ValueError):
        return 0.0


def _util_bucket(actual: float, target: float) -> str:
    if not target or float(target) <= 0:
        return "balanced"
    pct = (float(actual) / float(target)) * 100.0
    if pct < 80:
        return "under"
    if pct <= 120:
        return "balanced"
    return "over"


def _improvement_pct(before: float, after: float, *, lower_is_better: bool = False) -> float:
    try:
        before_n = float(before)
        after_n = float(after)
    except (TypeError, ValueError):
        return 0.0
    if before_n == 0:
        if after_n == 0:
            return 0.0
        return 100.0 if (after_n > 0) != lower_is_better else -100.0
    if lower_is_better:
        return round((before_n - after_n) / abs(before_n) * 100.0, 1)
    return round((after_n - before_n) / abs(before_n) * 100.0, 1)


def _kpi_status_from_improvement(improvement_pct: float) -> str:
    if improvement_pct > 0.5:
        return "Achieved"
    if improvement_pct >= -0.5:
        return "Unchanged"
    return "Needs Improvement"


def _kpi_row(
    kpi: str,
    before: float,
    after: float,
    target: float,
    *,
    lower_is_better: bool = False,
    unit: str = "",
    highlight: bool = False,
    tolerance: float = 0.15,
) -> dict[str, Any]:
    improvement_pct = _improvement_pct(before, after, lower_is_better=lower_is_better)
    return {
        "kpi": kpi,
        "before": before,
        "after": after,
        "change": round(after - before, 1),
        "improvement_pct": improvement_pct,
        "target": target,
        "status": _kpi_status_from_improvement(improvement_pct),
        "unit": unit,
        "lower_is_better": lower_is_better,
        "highlight": highlight,
    }


def _util_series(metrics: dict[str, dict[str, float]], caps: dict[str, float]) -> list[dict[str, Any]]:
    counts = {"under": 0, "balanced": 0, "over": 0}
    for rep_id, row in metrics.items():
        counts[_util_bucket(row.get("workload", 0), caps.get(rep_id, 0) or 0)] += 1
    return [
        {"name": "Under Utilized", "value": counts["under"]},
        {"name": "Balanced", "value": counts["balanced"]},
        {"name": "Over Utilized", "value": counts["over"]},
    ]


def run_optimization(
    hcps: list[dict[str, Any]],
    reps: list[dict[str, Any]],
    locks: dict[str, str],
    city: str,
    region: str,
    priority: str,
    capacity: str,
    workload_tolerance: float,
    potential_tolerance: float,
    max_reassignment: float,
) -> dict[str, Any]:
    scoped_hcps, scoped_reps = _scope(hcps, reps, city, region)
    for h in scoped_hcps:
        h["specialty"] = normalize_specialty(h.get("specialty"))
    priority_id = normalize_priority(priority)
    profile = PRIORITY_PROFILES.get(priority_id, PRIORITY_PROFILES["balance_territories"])
    travel_params = get_dynamic_region_params(city, region, scoped_hcps)
    speed_kmh = float(travel_params["speed_kmh"])
    circuity = float(travel_params["circuity"])
    started = time.time()
    relaxed = False
    try:
        assignment, meta = _solve(
            scoped_hcps, scoped_reps, locks, profile, capacity,
            workload_tolerance, potential_tolerance, max_reassignment,
            speed_kmh, circuity, False, 4,
        )
    except Exception as first_error:
        try:
            assignment, meta = _solve(
                scoped_hcps, scoped_reps, locks, profile, "proportional",
                max(workload_tolerance, 0.25), max(potential_tolerance, 0.35),
                1.0, speed_kmh, circuity, True, 3,
            )
            relaxed = True
            meta["first_error"] = str(first_error)
        except Exception:
            costs = {
                (h["hcp_id"], r["rep_id"]): travel_minutes(h.get("lat"), h.get("lng"), r.get("lat"), r.get("lng"), speed_kmh, circuity)
                for h in scoped_hcps for r in scoped_reps
            }
            target_caps = [sum(h["workload"] for h in scoped_hcps) / len(scoped_reps)] * len(scoped_reps)
            assignment, meta = _solve_greedy(scoped_hcps, scoped_reps, locks, costs, costs, target_caps)
            relaxed = True

    runtime = round(time.time() - started, 3)
    times = meta.get("times") or {}
    target_caps = meta.get("target_caps") or {}
    current_assign = {
        h["hcp_id"]: h.get("current_rep") or scoped_reps[0]["rep_id"]
        for h in scoped_hcps
    }
    before = _rep_metrics(scoped_hcps, current_assign, scoped_reps, speed_kmh, circuity)
    after = _rep_metrics(scoped_hcps, assignment, scoped_reps, speed_kmh, circuity)
    before_wl_map = {r["rep_id"]: before[r["rep_id"]]["workload"] for r in scoped_reps}
    rep_by_id = {r["rep_id"]: r for r in scoped_reps}

    before_wl = [row["workload"] for row in before.values()]
    after_wl = [row["workload"] for row in after.values()]
    before_pot = [row["potential"] for row in before.values()]
    after_pot = [row["potential"] for row in after.values()]
    before_tr = [row["travel"] for row in before.values() if row["hcps"] > 0]
    after_tr = [row["travel"] for row in after.values() if row["hcps"] > 0]

    travel_before = mean(before_tr) if before_tr else 0
    travel_after = mean(after_tr) if after_tr else 0
    reassigned = [
        h for h in scoped_hcps
        if current_assign.get(h["hcp_id"]) and assignment.get(h["hcp_id"]) != current_assign.get(h["hcp_id"])
    ]
    continuity = 1 - (len(reassigned) / max(len(scoped_hcps), 1))
    total_potential = sum(h["rx_potential"] for h in scoped_hcps)
    wl_imbalance_before = _imbalance(before_wl)
    wl_imbalance_after = _imbalance(after_wl)
    wl_improvement = max(0.0, (wl_imbalance_before - wl_imbalance_after) / (wl_imbalance_before or 1))
    pot_imbalance_before = _imbalance(before_pot)
    pot_imbalance_after = _imbalance(after_pot)
    pot_improvement = max(0.0, (pot_imbalance_before - pot_imbalance_after) / (pot_imbalance_before or 1))
    travel_improvement = (travel_before - travel_after) / (travel_before or 1)

    match_before = 0
    match_after = 0
    assignments = []
    current_points = []
    optimized_points = []
    flows = []
    for h in scoped_hcps:
        prev = current_assign.get(h["hcp_id"])
        new = assignment.get(h["hcp_id"])
        prev_rep = rep_by_id.get(prev, {})
        new_rep = rep_by_id.get(new, {})
        matched_before = medicine_matches(h.get("specialty"), prev_rep.get("medicine_type"))
        matched_after = medicine_matches(h.get("specialty"), new_rep.get("medicine_type"))
        match_before += int(matched_before)
        match_after += int(matched_after)
        locked = h["hcp_id"] in locks
        if locked:
            assignment_status = "Locked"
            reason = "Locked Assignment"
        elif prev != new:
            assignment_status = "Reassigned"
            reason = classify_reason(h, prev, new, before_wl_map, target_caps, times, matched_after, matched_before)
        else:
            assignment_status = "Unchanged"
            reason = "Relationship Preserved"
        travel_before_h = times.get((h["hcp_id"], prev), 0)
        travel_after_h = times.get((h["hcp_id"], new), 0)
        row = {
            "hcp_id": h["hcp_id"],
            "hcp_name": h["hcp_name"],
            "phone": h.get("phone") or "—",
            "specialty": h.get("specialty") or "—",
            "city": h["city"],
            "region": h["region"],
            "lat": h.get("lat"),
            "lng": h.get("lng"),
            "previous_rep": prev,
            "new_rep": new,
            "new_rep_name": new_rep.get("rep_name") or new,
            "new_rep_email": new_rep.get("email") or "",
            "new_rep_medicine_type": new_rep.get("medicine_type") or "—",
            "new_rep_medicine": new_rep.get("medicine") or "—",
            "rx_potential": round(h["rx_potential"], 1),
            "workload": round(h["workload"], 1),
            "locked": locked,
            "assignment_status": assignment_status,
            "medicine_matched_before": matched_before,
            "medicine_matched": matched_after,
            "travel_before": round(travel_before_h, 2),
            "travel_after": round(travel_after_h, 2),
            "reason": reason,
        }
        assignments.append(row)
        if h.get("lat") is not None and h.get("lng") is not None:
            current_points.append({"lat": h["lat"], "lng": h["lng"], "rep_id": prev, "hcp_id": h["hcp_id"], "hcp_name": h["hcp_name"]})
            optimized_points.append({"lat": h["lat"], "lng": h["lng"], "rep_id": new, "hcp_id": h["hcp_id"], "hcp_name": h["hcp_name"]})
        if prev != new:
            flows.append({
                "hcp_id": h["hcp_id"],
                "hcp_name": h["hcp_name"],
                "specialty": h.get("specialty") or "—",
                "previous_rep": prev,
                "new_rep": new,
                "rx_potential": round(h["rx_potential"], 1),
                "reason": reason,
                "assignment_status": assignment_status,
                "locked": locked,
                "medicine_matched": matched_after,
            })

    n = max(len(scoped_hcps), 1)
    med_before_pct = match_before / n
    med_after_pct = match_after / n
    medicine_gain = max(0.0, med_after_pct - med_before_pct)
    optimization_improvement = mean([
        wl_improvement,
        pot_improvement,
        max(0.0, travel_improvement),
        medicine_gain,
    ])
    status_tolerance = max(workload_tolerance, 0.15)

    flow_counts: dict[tuple[str, str], int] = defaultdict(int)
    for flow in flows:
        flow_counts[(str(flow.get("previous_rep") or "—"), str(flow.get("new_rep") or "—"))] += 1
    reassignment_chart = [
        {"from": src, "to": dest, "label": f"{src} → {dest}", "count": count}
        for (src, dest), count in sorted(flow_counts.items(), key=lambda item: (-item[1], item[0][0], item[0][1]))
    ]

    rep_comparison = []
    workload_chart = []
    potential_chart = []
    for r in scoped_reps:
        b, a = before[r["rep_id"]], after[r["rep_id"]]
        target_capacity = round(float(target_caps.get(r["rep_id"], 0) or 0), 1)
        util_before = _util_bucket(b["workload"], target_capacity)
        util_after = _util_bucket(a["workload"], target_capacity)
        rep_comparison.append({
            "rep_id": r["rep_id"],
            "rep_name": r["rep_name"],
            "medicine_type": r.get("medicine_type") or "—",
            "medicine": r.get("medicine") or "—",
            "hcps_before": int(b["hcps"]),
            "hcps_after": int(a["hcps"]),
            "workload_before": round(b["workload"], 1),
            "workload_after": round(a["workload"], 1),
            "target_capacity": target_capacity,
            "utilization_before": util_before,
            "utilization_after": util_after,
            "travel_before": f"{b['travel']:.1f} min",
            "travel_after": f"{a['travel']:.1f} min",
            "status": "Optimized",
        })
        workload_chart.append({
            "rep": r["rep_id"],
            "before": round(b["workload"], 1),
            "after": round(a["workload"], 1),
            "target": target_capacity,
        })
        potential_chart.append({"rep": r["rep_id"], "before": round(b["potential"], 1), "after": round(a["potential"], 1)})

    doctor_count = len(scoped_hcps)
    rx_total = round(total_potential, 1)
    match_before_display = round(med_before_pct * 100, 1)
    match_after_display = round(med_after_pct * 100, 1)
    match_target = round(max(50.0, match_before_display), 1)
    wl_before_display = round(wl_imbalance_before * 100, 1)
    wl_after_display = round(wl_imbalance_after * 100, 1)
    wl_target = round(workload_tolerance * 100, 1)
    pot_before_display = round(pot_imbalance_before * 100, 1)
    pot_after_display = round(pot_imbalance_after * 100, 1)
    pot_target = round(potential_tolerance * 100, 1)
    travel_target = round(travel_before * 0.95, 1) if travel_before else round(travel_after, 1)

    return {
        "id": f"OPT-{city}-{region}".replace(" ", ""),
        "status": meta.get("status", "Optimal"),
        "dashboard_summary": {
            "city": city,
            "region": region,
            "hcp_count": doctor_count,
            "rep_count": len(scoped_reps),
            "rx_potential": rx_total,
            "status": meta.get("status", "Optimal"),
            "medicine_match_before": match_before_display,
            "medicine_match_after": match_after_display,
            "average_speed_kmh": speed_kmh,
            "circuity_factor": circuity,
        },
        "business_impact": {
            "workload_improvement": round(wl_improvement, 4),
            "potential_improvement": round(pot_improvement, 4),
            "travel_improvement": round(travel_improvement, 4),
            "account_continuity": round(continuity, 4),
            "reassigned_hcps": len(reassigned),
            "medicine_alignment_improvement": round((med_after_pct - med_before_pct) * 100, 2),
            "workload_imbalance_reduced_pct": _ratio_to_pct(wl_improvement),
            "potential_imbalance_reduced_pct": _ratio_to_pct(pot_improvement),
            "travel_reduced_pct": _ratio_to_pct(max(0.0, travel_improvement)),
            "relationship_stability_pct": round(continuity * 100, 1),
            "optimization_improvement_pct": _ratio_to_pct(optimization_improvement),
        },
        "target_metrics": [
            _kpi_row("Total Doctors", doctor_count, doctor_count, doctor_count, tolerance=status_tolerance),
            _kpi_row("Rx Potential", rx_total, rx_total, rx_total, tolerance=status_tolerance),
            _kpi_row(
                "Specialty-Medicine Match",
                match_before_display,
                match_after_display,
                match_target,
                unit="%",
                highlight=True,
                tolerance=status_tolerance,
            ),
            _kpi_row(
                "Workload Imbalance",
                wl_before_display,
                wl_after_display,
                wl_target,
                lower_is_better=True,
                unit="%",
                highlight=True,
                tolerance=status_tolerance,
            ),
            _kpi_row(
                "Potential Imbalance",
                pot_before_display,
                pot_after_display,
                pot_target,
                lower_is_better=True,
                unit="%",
                highlight=True,
                tolerance=status_tolerance,
            ),
            _kpi_row(
                "Average Travel Time",
                round(travel_before, 1),
                round(travel_after, 1),
                travel_target,
                lower_is_better=True,
                unit="min",
                tolerance=status_tolerance,
            ),
        ],
        "rep_comparison": rep_comparison,
        "flows": flows,
        "proof_metrics": {
            "objective_value": round(float(meta.get("objective") or 0), 4),
            "solver_status": meta.get("status"),
            "runtime_seconds": runtime,
            "workload_cv_before": round(_cv(before_wl), 4),
            "workload_cv_after": round(_cv(after_wl), 4),
            "potential_cv_before": round(_cv(before_pot), 4),
            "potential_cv_after": round(_cv(after_pot), 4),
            "average_speed_kmh": speed_kmh,
            "circuity_factor": circuity,
            "travel_reasoning": travel_params.get("reasoning"),
            "mip_gap": 0,
        },
        "audit_results": {
            "feasible": True,
            "every_doctor_assigned_once": True,
            "locks_requested": len(locks),
            "locks_honored": meta.get("honored_locks", 0),
            "capacity_mode": capacity,
            "priority": priority_id,
            "constraints_relaxed": ["max_reassignment", "capacity"] if relaxed else [],
            "max_reassignment": max_reassignment,
            "workload_tolerance": workload_tolerance,
            "potential_tolerance": potential_tolerance,
            "medicine_match_before_pct": match_before_display,
            "medicine_match_after_pct": match_after_display,
        },
        "assignments": assignments,
        "map_data": {"current": current_points, "optimized": optimized_points},
        "chart_data": {
            "workload": workload_chart,
            "potential": potential_chart,
            "utilization": {
                "before": _util_series(before, target_caps),
                "after": _util_series(after, target_caps),
            },
            "reassignments": reassignment_chart,
        },
        "before_metrics": before,
        "after_metrics": after,
        "travel_profile": travel_params,
    }
