import { describe, expect, it } from "vitest";
import {
  checkAndAcquireRequestSlot,
  getUsageCounters,
  releaseRequestSlot,
  resetRateLimiterForTests,
} from "@/lib/sarvam/rate-limit";

describe("Sarvam credit protection rate limiter", () => {
  it("blocks duplicate concurrent in-flight requests and allows after release", () => {
    resetRateLimiterForTests();
    const first = checkAndAcquireRequestSlot("sess:1", "evaluate", "hash-a", 1000);
    expect(first.allowed).toBe(true);

    const dup = checkAndAcquireRequestSlot("sess:1", "evaluate", "hash-a", 1001);
    expect(dup.allowed).toBe(false);
    expect(dup.reason).toBe("duplicate_in_flight");

    releaseRequestSlot("sess:1", "evaluate", "hash-a");
    const afterRelease = checkAndAcquireRequestSlot(
      "sess:1",
      "evaluate",
      "hash-a",
      1002
    );
    expect(afterRelease.allowed).toBe(true);
  });

  it("enforces sliding window rate limits and tracks non-sensitive counters", () => {
    resetRateLimiterForTests();
    for (let i = 0; i < 12; i += 1) {
      const res = checkAndAcquireRequestSlot("sess:2", "tts", `k-${i}`, 5000 + i);
      expect(res.allowed).toBe(true);
      releaseRequestSlot("sess:2", "tts", `k-${i}`);
    }

    const blocked = checkAndAcquireRequestSlot("sess:2", "tts", "k-12", 5020);
    expect(blocked.allowed).toBe(false);
    expect(blocked.reason).toBe("rate_limited");

    const counters = getUsageCounters();
    expect(counters.ttsRequests).toBe(12);
    expect(counters.rateLimited).toBe(1);
  });
});
