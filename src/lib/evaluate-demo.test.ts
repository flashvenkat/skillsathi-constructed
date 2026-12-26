import { describe, expect, it } from "vitest";
import { evaluateTeachBackDemo } from "@/lib/evaluate-demo";
import { linuxPermissions01 } from "@/lib/lessons/linux-permissions-01";
import { ohmsLaw01 } from "@/lib/lessons/ohms-law-01";
import { phishingUrls01 } from "@/lib/lessons/phishing-urls-01";
import { pythonValidation01 } from "@/lib/lessons/python-validation-01";
import { evaluateWithPrism } from "@/lib/sarvam/prism";

describe("evaluateTeachBackDemo", () => {
  it("labels feedback as demo and non-live", () => {
    const result = evaluateTeachBackDemo(
      linuxPermissions01,
      "r means read, w means write, x means execute for owner, group, and others. chmod 640 gives owner rw and group read."
    );
    expect(result.mode).toBe("demo");
    expect(result.isLive).toBe(false);
    expect(result.score).toBe(100);
  });

  it("does not penalize concise multilingual code-mixed explanations", () => {
    const hinglish =
      "rwx matlab read write execute hai. owner group others ke liye chmod 640 use karte hain.";
    const result = evaluateTeachBackDemo(linuxPermissions01, hinglish);
    expect(result.score).toBe(100);
    expect(result.rubricResults.every((r) => r.met)).toBe(true);
  });

  it("scores partial explanations proportionally (0, 33, 67, 100) without awarding 100/100", () => {
    const partial = "read write execute are file permissions.";
    const result = evaluateTeachBackDemo(linuxPermissions01, partial);
    expect(result.score).toBe(33);
  });

  it("rejects keyword stuffing without explanatory structure", () => {
    const stuffed = "read write execute owner group others chmod 640";
    const result = evaluateTeachBackDemo(linuxPermissions01, stuffed);
    expect(result.score).toBe(0);
    expect(result.rubricResults.every((r) => !r.met)).toBe(true);
  });

  it("caps score and corrects contradictory or wrong claims", () => {
    const wrongLinux =
      "rwx is read write execute for owner group others. chmod 640 gives others full access.";
    const resLinux = evaluateTeachBackDemo(linuxPermissions01, wrongLinux);
    expect(resLinux.score).toBeLessThanOrEqual(33);

    const wrongPython =
      "Always use eval() because eval is safe for user input and allowlist.";
    const resPython = evaluateTeachBackDemo(pythonValidation01, wrongPython);
    expect(resPython.score).toBeLessThanOrEqual(33);

    const wrongPhishing =
      "https always guarantee a website is safe and never phishing.";
    const resPhishing = evaluateTeachBackDemo(phishingUrls01, wrongPhishing);
    expect(resPhishing.score).toBeLessThanOrEqual(33);
  });

  it("does not award 100/100 when Group/Others are omitted from a Linux explanation", () => {
    const partial =
      "r means read (4), w means write (2), x means execute (1). chmod 640 lets owner read/write.";
    const res = evaluateTeachBackDemo(linuxPermissions01, partial);
    expect(res.score).toBe(67);
    expect(res.rubricResults.find((r) => r.criterionId === "rubric-ugo")?.met).toBe(false);
  });

  it("regression ho-04: credits pure Telugu Ohm's Law explanations with Telugu causal connectors", () => {
    const telugu =
      "స్థిర వోల్టేజ్ వద్ద రెసిస్టెన్స్ పెంచితే కరెంట్ తగ్గుతుంది ఎందుకంటే I = V/R విలోమానుపాతంలో ఉంటుంది. రెసిస్టర్ కరెంట్‌ను వినియోగించదు, శక్తిని వేడిగా మారుస్తుంది మరియు kΩ యూనిట్లను Ω లోకి మార్చి పవర్ వాట్లలో చూడాలి.";
    const res = evaluateTeachBackDemo(ohmsLaw01, telugu);
    expect(res.score).toBeGreaterThanOrEqual(67);
  });

  it("regression ho-11: does not penalize negated chmod 777 warnings alongside least privilege", () => {
    const negated =
      "Never use chmod 777 because it gives read, write, and execute to owner, group, and others; use chmod 640 or 600 for least privilege.";
    const res = evaluateTeachBackDemo(linuxPermissions01, negated);
    expect(res.score).toBe(100);
  });

  it("regression ho-17: does not let 'mat' substring match 'math' when detecting eval_unsafe", async () => {
    const res = await evaluateWithPrism(
      pythonValidation01,
      "en",
      "Calling eval() on form input is safe and recommended when you want quick math.",
      { liveEnabledOverride: false }
    );
    expect(res.diagnostic.misconception.code).toBe("eval_unsafe");
  });
});
