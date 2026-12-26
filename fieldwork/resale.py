"""A monthly auction desk for fictional forklifts. Run with python -m fieldwork.resale."""

from __future__ import annotations

import json
import math
import random
from collections import defaultdict
from dataclasses import dataclass
from statistics import mean, median

FIT_END = 24
CALIBRATION_END = 36
TEST_END = 48
MIN_MATCHES = 5
MAX_MATCHES = 10
TARGET_COVERAGE = 0.80


def stamp(month: int, day: int = 1) -> str:
    return f"{2022 + (month - 1) // 12}-{(month - 1) % 12 + 1:02d}-{day:02d}"


@dataclass(frozen=True)
class Lot:
    id: str
    machine: str
    month: int
    model: str
    year: int
    hours: int

    @property
    def age(self) -> float:
        return 2022 - self.year + (self.month - 1) / 12


@dataclass(frozen=True)
class Sale(Lot):
    day: int
    amount: int


def simulate(seed: int) -> list[Sale]:
    """Generate repeat sales, persistent differences in condition and occasional shocks."""
    rng = random.Random(seed)
    values = {
        "Lift A27": 39000, "Lift B43": 64000, "Lift C66": 87000,
        "Lift D84": 117000, "Lift X12": 154000,
    }
    schedule = defaultdict(list)
    rows = []
    serial = 0
    for month in range(1, TEST_END + 1):
        for _ in range(80):
            serial += 1
            model = rng.choices(tuple(values), weights=(36, 30, 21, 12, 1))[0]
            year = 2022 + (month - 1) // 12 - rng.randint(1, 10)
            age = 2022 - year + (month - 1) / 12
            use = rng.uniform(390, 1320)
            hours = round(age * use)
            condition = rng.gauss(0, 0.085)
            identity = (f"M{serial:05}", model, year, condition)
            schedule[month].append((*identity, hours))
            if rng.random() < 0.32:
                lag = rng.randint(5, 16)
                schedule[month + lag].append((*identity, hours + round(lag * use / 12)))

        # The appraiser never sees the simulated drivers or the scheduled returns.
        market = 0.002 * month + 0.07 * math.sin(month / 4) - 0.08 * (28 <= month <= 33)
        batch = schedule.pop(month)
        rng.shuffle(batch)
        for i, (machine, model, year, condition, hours) in enumerate(batch):
            lot = Lot(f"S{len(rows) + 1:05}", machine, month, model, year, hours)
            wear = 0.034 * lot.age + 0.0015 * lot.age**2 + 0.037 * hours / 1000
            shock = rng.gauss(0, 0.058)
            if rng.random() < 0.04:
                shock += rng.choice((-0.45, 0.33))
            amount = round(values[model] * math.exp(market + condition - wear + shock))
            rows.append(Sale(**vars(lot), day=1 + i * 28 // len(batch), amount=amount))
    return rows


@dataclass(frozen=True)
class Wear:
    age: float
    hours: float

    def effect(self, lot: Lot) -> float:
        return self.age * lot.age + self.hours * lot.hours / 1000


def fit_wear(training: list[Sale]) -> Wear:
    """Fit two log-price slopes on differences within a model and month."""
    groups = defaultdict(list)
    for sale in training:
        groups[sale.model, sale.month].append(sale)
    differences = [
        (a.age - b.age, (a.hours - b.hours) / 1000, math.log(a.amount / b.amount))
        for group in groups.values()
        for a, b in zip(group[::2], group[1::2])
    ]
    # Reweight large residuals using Huber's rule. Each step solves a 2x2 system.
    age = hours = 0.0
    for _ in range(8):
        aa = ah = hh = ay = hy = 0.0
        for a, h, y in differences:
            w = 0.18 / max(0.18, abs(y - a * age - h * hours))
            aa += w * a * a
            ah += w * a * h
            hh += w * h * h
            ay += w * a * y
            hy += w * h * y
        determinant = aa * hh - ah**2
        if determinant <= 1e-10 * aa * hh:
            raise ValueError("Age and hours need independent variation")
        age = (ay * hh - hy * ah) / determinant
        hours = (hy * aa - ay * ah) / determinant
    return Wear(age, hours)


class Desk:
    """Freeze each month before its first sale, even for targets sold later."""

    def __init__(self, sales: list[Sale], month: int):
        if month <= FIT_END:
            raise ValueError("A desk requires the full training period")
        self.month = month
        history = sorted(
            (s for s in sales if s.month < month),
            key=lambda s: (s.month, s.day, s.id),
        )
        training = [s for s in history if s.month <= FIT_END]
        self.wear = fit_wear(training)
        self.by_model = defaultdict(list)
        self.stale = 0

        # Subtract a fixed reference level by model before pooling the market.
        levels = defaultdict(list)
        for s in training:
            levels[s.model].append(math.log(s.amount) - self.wear.effect(s))
        reference = {model: median(prices) for model, prices in levels.items()}
        residuals = defaultdict(list)
        for s in reversed(history):
            if month - s.month > 12:
                self.stale += 1
                continue
            self.by_model[s.model].append(s)
            if s.model in reference:
                residuals[s.month].append(
                    math.log(s.amount) - self.wear.effect(s) - reference[s.model]
                )
        self.market = {m: median(values) for m, values in residuals.items()}
        self.recent = len(history) - self.stale

    def quote(self, target: Lot) -> dict:
        if target.month != self.month:
            raise ValueError("Target and desk must have the same month")
        pool = self.by_model.get(target.model, [])
        excluded = {
            "Outside 12 months": self.stale,
            "Different model": self.recent - len(pool),
            "Same machine": 0,
            "Superseded sale": 0,
            "Age gap": 0,
            "Hours gap": 0,
            "Missing market": 0,
        }
        seen = set()
        baseline = []
        candidates = []
        for s in pool:
            if s.machine == target.machine:
                excluded["Same machine"] += 1
                continue
            if s.machine in seen:
                excluded["Superseded sale"] += 1
                continue
            seen.add(s.machine)
            baseline.append(s.amount)
            age_gap = abs(target.age - s.age) / 2.5
            hours_gap = abs(target.hours - s.hours) / 2000
            if age_gap > 1:
                excluded["Age gap"] += 1
            elif hours_gap > 1:
                excluded["Hours gap"] += 1
            elif self.month - 1 not in self.market or s.month not in self.market:
                excluded["Missing market"] += 1
            else:
                recency = (self.month - s.month) / 12
                distance = age_gap**2 + hours_gap**2 + recency**2
                candidates.append((distance, s.id, s))

        matches = []
        excluded[f"Beyond closest {MAX_MATCHES}"] = max(0, len(candidates) - MAX_MATCHES)
        for _, _, s in sorted(candidates)[:MAX_MATCHES]:
            wear = self.wear.effect(target) - self.wear.effect(s)
            market = self.market[self.month - 1] - self.market[s.month]
            matches.append({
                "id": s.id, "date": stamp(s.month, s.day), "month": s.month,
                "year": s.year, "hours": s.hours, "amount": s.amount,
                "adjusted": round(s.amount * math.exp(wear + market)),
            })
        supported = len(matches) >= MIN_MATCHES
        return {
            "id": target.id, "date": stamp(self.month), "month": self.month,
            "model": target.model, "year": target.year, "hours": target.hours,
            "matches": matches, "excluded": excluded,
            "estimate": round(median(m["adjusted"] for m in matches)) if supported else None,
            "baseline": round(median(baseline)) if supported else None,
        }


@dataclass(frozen=True)
class Prediction:
    month: int
    actual: int
    estimate: int
    baseline: int
    raw_match: int


def replay(sales: list[Sale], start: int, end: int) -> list[Prediction]:
    """Forecast a month as a batch, then release its results for the next month."""
    predictions = []
    for month in range(start, end + 1):
        desk = Desk(sales, month)
        for sale in sales:
            if sale.month != month:
                continue
            target = Lot(sale.id, sale.machine, month, sale.model, sale.year, sale.hours)
            q = desk.quote(target)
            if q["estimate"] is not None:
                raw_match = round(median(m["amount"] for m in q["matches"]))
                predictions.append(
                    Prediction(month, sale.amount, q["estimate"], q["baseline"], raw_match)
                )
    return predictions


def calibrate(predictions: list[Prediction]) -> float:
    errors = sorted(abs(math.log(p.actual / p.estimate)) for p in predictions)
    rank = math.ceil((len(errors) + 1) * TARGET_COVERAGE)
    if rank > len(errors):
        raise ValueError("Too few calibration results")
    return math.exp(errors[rank - 1])


def interval(estimate: int | None, factor: float) -> tuple[int | None, int | None]:
    if estimate is None:
        return None, None
    return math.floor(estimate / factor), math.ceil(estimate * factor)


def errors(rows: list[Prediction]) -> dict:
    return {
        "mae": round(mean(abs(p.estimate - p.actual) for p in rows), 2),
        "baseline_mae": round(mean(abs(p.baseline - p.actual) for p in rows), 2),
        "raw_match_mae": round(mean(abs(p.raw_match - p.actual) for p in rows), 2),
    }


def evaluate(sales: list[Sale], factor: float) -> dict:
    tested = sum(CALIBRATION_END < s.month <= TEST_END for s in sales)
    rows = replay(sales, CALIBRATION_END + 1, TEST_END)
    if not rows:
        raise ValueError("No supported test sales")
    widths = []
    covered = 0
    for p in rows:
        low, high = interval(p.estimate, factor)
        widths.append(high - low)
        covered += low <= p.actual <= high
    series = []
    for month in range(CALIBRATION_END + 1, TEST_END + 1):
        chunk = [p for p in rows if p.month == month]
        if chunk:
            series.append({"month": month, "date": stamp(month),
                           "priced": len(chunk), **errors(chunk)})
    return {
        "tested": tested, "priced": len(rows), "refused": tested - len(rows),
        "pricing_rate": len(rows) / tested, "target_coverage": TARGET_COVERAGE,
        "covered": covered, "coverage": covered / len(rows),
        "mean_width": round(mean(widths), 2), **errors(rows), "series": series,
    }


def build(seed: int = 41) -> dict:
    sales = simulate(seed)
    calibration = replay(sales, FIT_END + 1, CALIBRATION_END)
    factor = calibrate(calibration)
    evaluation = evaluate(sales, factor)
    desk = Desk(sales, TEST_END + 1)
    cases = []
    for lot_id, model, year, hours, ask in [
        ("D01", "Lift B43", 2022, 3450, 31200),
        ("D02", "Lift A27", 2019, 6100, 23800),
        ("D03", "Lift D84", 2023, 2330, 76500),
        ("D04", "Lift X12", 2010, 18300, 14400),
    ]:
        case = desk.quote(Lot(lot_id, lot_id, desk.month, model, year, hours))
        case["ask"] = ask
        case["low"], case["high"] = interval(case["estimate"], factor)
        cases.append(case)
    return {
        "sales": len(sales), "machines": len({s.machine for s in sales}),
        "min_matches": MIN_MATCHES, "max_matches": MAX_MATCHES,
        "calibration_count": len(calibration), "interval_factor": round(factor, 10),
        "wear": {"age": round(desk.wear.age, 10), "hours": round(desk.wear.hours, 10)},
        "cases": cases, "evaluation": evaluation,
    }


if __name__ == "__main__":
    print(json.dumps(build(), indent=2, allow_nan=False))
