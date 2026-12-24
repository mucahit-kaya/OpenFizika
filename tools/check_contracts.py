"""Executable examples of free fall and frame ordering. No production code is exercised."""
import math
import json
import sys
import unittest
from dataclasses import dataclass, replace

H, G = 40.0, 9.81
T = math.sqrt(2 * H / G)


@dataclass(frozen=True)
class Snapshot:
    run_id: int
    generation: int
    sequence: int
    time_s: float
    height_m: float
    velocity_m_s: float


def sample(t, generation=7, sequence=0):
    return Snapshot(1, generation, sequence, t, max(0, H - G*t*t/2), -G*t)


def accept(active, frame):
    # Reset/seek is a separate control operation, never an unsolicited frame.
    if (frame.run_id == active.run_id
            and frame.generation == active.generation
            and frame.sequence > active.sequence):
        return frame
    return active


def advance(t, dt):
    if not math.isfinite(dt) or dt < 0:
        raise ValueError("Invalid forward step")
    next_t = min(T, t + dt)
    return next_t, int(t < T and next_t == T)


class ContractExamples(unittest.TestCase):
    def close(self, actual, expected):
        self.assertAlmostEqual(actual, expected, delta=1e-8 + 1e-9*abs(expected))

    def test_signed_velocity(self):
        state = sample(1)
        self.close(state.height_m, 35.095)
        self.close(state.velocity_m_s, -9.81)
        self.close(abs(state.velocity_m_s), 9.81)

    def test_negative_control(self):
        bad = abs(sample(1).velocity_m_s)
        self.close(abs(bad - (-9.81)), 19.62)

    def test_half_flight(self):
        state = sample(T/2)
        self.close(state.height_m, 30)
        self.close(state.velocity_m_s, -math.sqrt(2*G*H)/2)

    def test_chart_fractions_from_top(self):
        state = sample(T/2)
        self.close(state.time_s/T, 0.5)
        self.close(1-state.height_m/H, 0.25)
        self.close(1-abs(state.velocity_m_s)/math.sqrt(2*G*H), 0.5)

    def test_cross_contact_once(self):
        self.close(sample(2.8).height_m, 1.5448)
        t, hits = advance(2.8, 0.1)
        self.close(t, 2.855686246)
        self.close(sample(t).height_m, 0)
        self.close(sample(t).velocity_m_s, -28.014282072)
        self.assertEqual(hits, 1)
        self.assertEqual(advance(t, 0.1), (t, 0))

    def test_invalid_steps(self):
        for dt in (-1, math.nan, math.inf):
            with self.assertRaises(ValueError):
                advance(0, dt)

    def test_reset_late_then_current(self):
        active = sample(0, 8, 0)
        self.assertIs(accept(active, sample(1, 7, 300)), active)
        current = sample(0.25, 8, 1)
        self.assertIs(accept(active, current), current)
        self.close(current.time_s, 0.25)

    def test_duplicate_and_out_of_order(self):
        active = sample(1, 8, 2)
        for seq in (1, 2):
            self.assertIs(accept(active, sample(0.5, 8, seq)), active)

    def test_wrong_run_or_future_generation(self):
        active = sample(0, 8, 0)
        self.assertIs(accept(active, replace(sample(1, 8, 1), run_id=2)), active)
        self.assertIs(accept(active, sample(1, 9, 1)), active)

    def test_reverse_seek(self):
        prior = sample(2, 8, 42)
        target = sample(1, 9, 0)
        self.assertLess(target.time_s, prior.time_s)
        self.assertIs(accept(target, prior), target)
        self.assertEqual(accept(target, sample(1.1, 9, 1)).sequence, 1)


    def test_interior_step(self):
        actual, hits = advance(0.25, 0.5)
        self.close(actual, 0.75)
        self.assertEqual(hits, 0)

    def test_sequence_gap(self):
        active = sample(0.1, 8, 1)
        newer = sample(0.4, 8, 7)
        self.assertIs(accept(active, newer), newer)

    def test_exact_endpoint(self):
        t, hits = advance(T/2, T/2)
        self.assertEqual((t, hits), (T, 1))
        self.assertEqual(advance(t, 0.05), (T, 0))


if __name__ == "__main__":
    if "--json" not in sys.argv:
        unittest.main(verbosity=2)
    result = unittest.TextTestRunner(verbosity=2).run(
        unittest.defaultTestLoader.loadTestsFromModule(sys.modules[__name__]))
    ok = result.wasSuccessful() and not result.skipped and not result.expectedFailures
    print(json.dumps({"completed": result.testsRun, "ok": ok}))
    sys.exit(0 if ok else 1)
