import { describe, expect, it } from "vitest";
import { computeOhmsLaw } from "@/components/playgrounds/OhmsLawCircuitLab";
import { evaluateTeachBackDemo } from "@/lib/evaluate-demo";
import { ohmsLaw01 } from "@/lib/lessons/ohms-law-01";
import { validateLesson } from "@/lib/lessons/schema";
import { evaluateWithPrism } from "@/lib/sarvam/prism";

describe("Ohm's Law ECE module", () => {
  it("passes LessonSchema validation", () => {
    const res = validateLesson(ohmsLaw01);
    expect(res.valid).toBe(true);
    expect(res.errors).toEqual([]);
  });

  it("computes I = V/R and P = VI accurately and blocks R = 0 or non-finite inputs", () => {
    const ok = computeOhmsLaw(12, 100);
    expect(ok.valid).toBe(true);
    expect(ok.isShortCircuit).toBe(false);
    expect(ok.currentAmps).toBeCloseTo(0.12, 5);
    expect(ok.currentMilliamps).toBeCloseTo(120, 3);
    expect(ok.powerWatts).toBeCloseTo(1.44, 5);
    expect(ok.overWattage).toBe(true);

    const short = computeOhmsLaw(12, 0);
    expect(short.valid).toBe(false);
    expect(short.isShortCircuit).toBe(true);
    expect(short.currentAmps).toBeNull();

    const nanInput = computeOhmsLaw(Number.NaN, 100);
    expect(nanInput.valid).toBe(false);
    expect(nanInput.currentAmps).toBeNull();
  });

  it("detects Ohm's Law misconceptions and rejects keyword stuffing", async () => {
    const stuffed = evaluateTeachBackDemo(ohmsLaw01, "voltage current resistance ohm watt power");
    expect(stuffed.score).toBe(0);

    const wrongCausality = evaluateTeachBackDemo(
      ohmsLaw01,
      "At constant voltage, increasing resistance increases current because of V = IR."
    );
    expect(wrongCausality.score).toBeLessThanOrEqual(33);
    expect(wrongCausality.summary.en).toContain("decreases current");

    const prism = await evaluateWithPrism(
      ohmsLaw01,
      "en",
      "A resistor consumes current as it flows through the circuit.",
      { liveEnabledOverride: false }
    );
    expect(prism.diagnostic.misconception.code).toBe("ohms_current_consumed");

    const strong = evaluateTeachBackDemo(
      ohmsLaw01,
      "Voltage is potential difference and current is charge flow opposed by resistance. Doubling resistance at constant voltage halves current (I = V/R) because resistors dissipate energy as heat, not current. Convert kΩ to Ω and check P = VI in watts."
    );
    expect(strong.score).toBe(100);
  });
});
