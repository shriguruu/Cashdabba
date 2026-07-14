# Service Engine — Improvement Log

Running list of possible improvements found while walking through the backend
service layer, one service at a time. Nothing here is applied yet — this is a
review/notes document. We revisit and decide what to actually implement after
all services are covered.

Severity legend:
- 🔴 **Bug / correctness** — produces wrong results or breaks
- 🟠 **Design / robustness** — works today but fragile or hard to defend
- 🟡 **Enhancement** — would raise quality / interview value (esp. for SI-DS)
- 🔵 **Cleanup** — style, clarity, dead code

---

## 1. `obligation_scorer.py`

### 🟡 Weights and thresholds are unjustified magic numbers — 🟨 PARTIAL (Phase 1b: extracted to named, documented constants; data-calibration still open for Phase 2)
- The four scoring weights (`0.30, 0.25, 0.30, 0.15`) and the urgency step
  thresholds (`90, 85, 70, 60, 40, 30`) are hand-picked with no derivation.
- Interview-facing weakness: "why 0.30 and not 0.35?" has no answer.
- **Options:** (a) frame explicitly as a transparent rule-based prioritizer and
  document the rationale per weight; (b) — higher value for data-science branding
  — calibrate the weights / urgency curve from labeled examples so the story
  becomes "I fit a scoring model" instead of "I hardcoded heuristics."

### 🟠 Urgency step function is discontinuous / not smoothly monotonic — ✅ FIXED (Phase 1b: exponential decay)
- `compute_urgency` has uneven jumps (e.g. 3 days → 85, 4–5 days → 70 is a
  15-point drop for one day; other buckets drop less). A one-day slip can move
  the score more than intuition expects.
- **Option:** replace the ladder with a smooth monotonic decay (e.g. linear or
  exponential in `days_until_due`), which removes cliff effects and is easier to
  justify mathematically.

### 🟠 No input validation / clamping on stored axes
- `score_payable` trusts `penalty_risk`, `operational_importance`, `flexibility`
  to be within 0–100. If a bad value is ever stored (e.g. >100 or negative), the
  score can leave the 0–100 range and silently break the priority thresholds.
- **Option:** clamp inputs to [0, 100] (defensively) before combining, or validate
  at write time in the schema.

### 🔵 `CATEGORY_DEFAULTS` omits `urgency` but that's fine — document it
- The defaults table only sets the three stored axes (urgency is always computed).
  Correct by design, but a one-line comment would prevent a reader thinking it's
  a missing key.

### 🟡 Score has no explanation of *which* axis dominated
- The function returns the axis breakdown in `factors`, but not which axis drove
  the score. For the LLM insight layer and for UI "why", a cheap win is to also
  return the top contributing term (weight × value) so downstream reasoning is
  grounded in the actual math rather than re-derived.

---

## 2. `days_to_zero.py`

### 🔴 Early return truncates the projections list — ✅ FIXED (Phase 1a)
- On the first day `running_balance <= 0`, the function `return`s immediately
  ([lines 61-63]), so `projections` contains only the days up to zero — not the
  full 31. The frontend cash-flow chart is therefore missing all days after the
  zero-crossing.
- Worse: the simulation cannot see **recovery**. If a large receivable lands a
  few days *after* the zero-crossing, the model never accounts for it — it stops
  at the first bad day.
- **Fix:** don't return early. Record `zero_date`/`days_to_zero` on the first
  crossing but keep iterating all 31 days so the projection series is complete.

### 🔴 Overdue payables (due_date < today) are silently dropped — ✅ FIXED (Phase 1a)
- The loop only adds a payable when `p.due_date == current_date`, and
  `current_date` starts at today. Any payable whose `due_date` is already in the
  past is never `==` any simulated date, so it vanishes from the runway entirely
  — even though that money still needs to go out.
- **Fix:** fold all past-due unpaid payables into day 0's outflows (or the first
  simulated day) so overdue obligations still reduce runway.

### 🟠 No intra-day ordering of inflows vs outflows
- Within a single day, inflows and outflows are netted (`- outflows + inflows`),
  implicitly assuming income arrives in time to cover same-day bills. In reality
  a bill due in the morning can bounce before an evening payment lands.
- **Option:** for a conservative forecast, apply outflows first and check for a
  negative dip *before* adding that day's inflows.

### 🟠 30-day horizon and `confidence` weighting are hardcoded
- Horizon `range(31)` and the expected-value model `amount * confidence` are
  fixed in code. Horizon should be a parameter; `confidence` is currently a
  hand-set field.
- **Enhancement (SI-DS):** learn each receivable's `confidence` from the
  counterparty's historical on-time payment rate instead of setting it manually —
  turns "I weighted by a guess" into "I estimated payment probability from data."

### 🔵 `max(payable.amount, 1)` guard lives in decision_engine, not here
- Note for later: division-by-zero guards for amounts are inconsistent across
  services (see decision_engine). Worth standardizing.

---

## 3. `decision_engine.py`

### 🔴 `baseline_dtz` computed but never used — ✅ FIXED (Phase 1c: now feeds the reasoning context as pre-decision runway)
- [lines 42-44] calculate the baseline days-to-zero, then the variable is never
  read again. Either it was meant to feed the reasoning ("paying this drops
  runway from X to Y") or it's dead code. Right now it's wasted work.
- **Fix:** either use it (show runway delta in the reasoning strings) or remove it.

### 🟠 Greedy draw-down ignores due dates when spending
- The wallet (`simulated_cash`) is drained strictly in **obligation-score order**,
  not in **due-date order**. A high-score bill due in 10 days can consume cash
  that a lower-score bill due tomorrow needed. The lookahead uses `days_to_zero`
  but the *spend order* itself is not time-aware.
- **Option:** incorporate due date into the sequencing (e.g. sort by a blend of
  score and urgency, or process a due-date-ordered schedule), so the engine
  doesn't spend next week's priority ahead of tomorrow's obligation.

### 🟠 Lookahead re-simulates but doesn't account for already-committed spends — ✅ FIXED (Phase 1a)
- Inside branch (A), the lookahead builds `remaining_payables` = everything except
  the current one, and simulates from `simulated_cash - payable.amount`. But
  `remaining` still includes bills the loop *already recommended paying* on
  earlier iterations (they aren't marked paid), so the runway lookahead may be
  double-counting outflows already reflected in the drained `simulated_cash`.
- **Fix:** exclude already-actioned payables from the lookahead set, or drive the
  whole thing off one consistent schedule.

### 🟠 `negotiate_partial` / `cancel` / `delay` branches never drain the wallet — ✅ PARTIAL drain FIXED (Phase 1a)
- Only the successful (A) branch decrements `simulated_cash`. A `negotiate_partial`
  recommendation implies paying ~50%, but that 50% is never subtracted, so
  subsequent bills see cash that has conceptually already been spent.
- **Fix:** if partial payment is recommended, draw down the partial amount too.

### 🟠 Reasoning is templated strings, not LLM (naming/expectation mismatch) — ✅ FIXED (Phase 1c: LLM wired via injected reasoning_provider, opt-in flag, template fallback)
- `_build_action_reasoning` is pure string templating. The product framing implies
  LLM reasoning here; the LLM actually only runs in `llm_service`. Not a bug, but
  worth documenting so the demo narrative matches the code.

### 🟡 Magic thresholds again (`sim_dtz < 2`, `score >= 50`, `flexibility >= 70`,
`op_importance < 20`, `amount * 0.5`) — ✅ FIXED (Phase 1b: named constants)
- Same class of issue as the scorer: cutoffs are hand-picked. Consolidate these
  into named constants at minimum, so they're tunable and self-documenting.

### 🟠 Negative-ID hack to distinguish receivables from payables — ⏸️ DEFERRED (touches schema + frontend; revisit in a frontend pass)
- `_receivable_action` sets `id = receivable.id * -1` so the frontend can tell
  action types apart ([line 152]). Fragile — collides conceptually if IDs are
  ever reused and couples frontend logic to a sign trick.
- **Fix:** add an explicit `type` field ("payable" / "receivable") to the action
  dict instead of overloading the sign of `id`.

### 🔵 Repeated `p.status != "paid"` filtering
- The paid-filter is applied in several places (list comp, inner loops). Filter
  once up front and reuse.

---

## 4. `ocr_parser.py`

### 🔴 Hardcoded fake API key breaks the Gemini fallback
- `genai.configure(api_key="GOOGLE_API_KEY")` ([line 95]) passes the literal
  string, not the real key. The regex fallback path can never succeed.
- **Fix:** use `config.GEMINI_API_KEY` exactly as `llm_service.py` already does.
  Reuse that pattern rather than re-configuring genai here at all.

### 🔴 Module-level Gemini configuration + mid-file imports (import side effects)
- `import json`, `import google.generativeai`, `genai.configure(...)`, and model
  construction all live in the middle of the file ([lines 92-96]) and run at
  import time. Importing the module has the side effect of configuring Gemini.
- **Fix:** move imports to the top; lazily construct the model (or reuse the
  `llm_service` singleton) so import is side-effect-free and works without a key.

### 🔵 Dead code and disabled config
- Commented-out original `process_bank_statement` ([lines 70-73]) and the disabled
  `TESSERACT_CMD` wiring ([lines 14-16]) should be removed / re-enabled. Currently
  Tesseract is found only via PATH, not the configured path.

### 🟠 Parser is rigidly coupled to one bank's one layout
- The SBI regex assumes exact column order `date desc amount Cr|Dr balance` on a
  single line. Any reordering, missing balance column, or multi-line description
  breaks it and silently yields zero rows (then hits the broken fallback).
- **Option:** loosen to token-based parsing, or make the Gemini fallback actually
  work so imperfect layouts still parse.

### 🟠 No image preprocessing before OCR
- `image_to_string` is called on the raw upload — no grayscale/threshold/deskew.
  Real phone photos will OCR poorly. A short preprocessing step (PIL/Pillow
  grayscale + binarize) would materially improve extraction.

### 🟠 Silent skips on bad dates/amounts
- Malformed rows are `continue`-skipped with no logging or user feedback, so a
  partially-misread statement quietly drops transactions.

---

## 5. `llm_service.py`  (overall the best-written service — mostly wiring notes)

### 🟠 `generate_action_reasoning` exists but is never called
- The engine (`decision_engine.py`) uses templated strings and never invokes this
  method, so the "LLM reasoning" product claim is only half-true.
- **Fix:** wire it into the engine with the existing template as the fallback (so
  it degrades gracefully with no key). Makes the claim real and removes dead code.

### 🟠 Magic numbers duplicated from the decision engine
- `_fallback_insights` re-hardcodes `dtz <= 3`, `dtz <= 7`, `flexibility >= 70`,
  `0.1` burn-reduction, etc. — the same thresholds as the engine, copy-pasted.
- **Fix:** share a single constants module so thresholds are defined once.

### 🟠 No schema validation on Gemini's returned JSON
- `generate_insights` trusts the parsed JSON to match the `InsightCache` fields
  (type/priority enums, numeric `potential_savings`). Drifted output could persist
  bad rows.
- **Option:** validate each insight against a Pydantic model before returning /
  storing; drop or coerce invalid ones.

### 🔵 Model name pinned inline
- `gemini-2.0-flash` is hardcoded in the constructor; move to config for easy
  swapping.

### ✅ Keep (do NOT "fix" these — they're good, and worth calling out in interview)
- Config-based key with `self.model = None` guard.
- Try/except → deterministic fallback on every LLM path (app works with no key).
- Markdown code-fence stripping before `json.loads`.

---

## 6. `rss_fetcher.py`  (cleanest service — minor notes)

### 🟠 `severity` is always hardcoded to "info"
- Every news item is stored with `severity="info"` ([line 89]), so the model's
  `info/warning/critical` scale and any UI coloring are effectively dead, and the
  LLM insight prompt gets no signal about which news is urgent.
- **Option (small DS win):** classify severity from title/description keywords
  (price spike, shortage, festival) — a lightweight text classifier. Could serve
  as a *secondary* DS talking point (text classification) beyond the confidence
  estimator.

### 🟠 Feed-fetch failures are silently swallowed
- `except Exception: continue` ([lines 62-65]) hides a dead/broken feed — can't
  distinguish "no news" from "feed down." Add logging.

### 🔵 Category derived only from source feed, not content
- `_get_category_for_url` maps the *feed domain* to a category; the article's
  actual topic is ignored. Fine for MVP; content-based categorization would pair
  naturally with the severity classifier above.

### ✅ Keep (good practices worth noting in interview)
- Double dedup (explicit query + `IntegrityError` rollback) against the unique
  `source_url` constraint.
- Timezone-aware date parsing, HTML stripping, null-guards on missing fields.

---

## Cross-cutting themes (say these in an interview)
- **Magic numbers everywhere** (scorer weights, urgency ladder, decision cutoffs,
  fallback-insight thresholds) — consolidate into one documented constants module.
- **Two broken-vs-correct twins:** `ocr_parser` configures Gemini wrong while
  `llm_service` does it right — the fix is to reuse the good pattern.
- **Half-wired LLM:** `generate_action_reasoning` exists but is unused.
- **No tests** anywhere — adding a small pytest suite for the pure engine
  functions is the single highest-signal, lowest-risk improvement.
  — ✅ DONE (Phase 1d): `backend/tests/` with 25 unit tests covering the scorer,
  the days-to-zero simulation (incl. regression tests for the truncation and
  overdue-payable bugs), and the decision engine (incl. runway-protection and the
  injected reasoning provider). Run: `venv/Scripts/python -m pytest`.
- **No learned component** — the confidence estimator (Phase 2) is what turns this
  from "heuristics app" into a defensible data-science project.

---
