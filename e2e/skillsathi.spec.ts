import { expect, test } from "@playwright/test";

test.describe("SkillSathi E2E mastery, playgrounds & multilingual workflow", () => {
  test("completes dashboard -> playground preset sync -> teach-back -> quiz -> mastery & captures EN/HI/TE", async ({
    page,
  }, testInfo) => {
    const prefix = testInfo.project.name.includes("mobile")
      ? "mobile"
      : "desktop";

    await page.goto("/");
    await expect(page.getByRole("heading", { name: "SkillSathi" })).toBeVisible();

    // Verify no horizontal overflow
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasOverflow).toBe(false);

    // Exactly one active stage in navigation
    await expect(
      page.locator('nav[aria-label="Learning journey"] button[aria-current="step"]')
    ).toHaveCount(1);

    // 1. Dashboard screenshot (English)
    await page.screenshot({
      path: `e2e/screenshots/${prefix}-dashboard.png`,
      fullPage: true,
    });

    // Hindi & Telugu localized dashboard screenshots
    await page.getByRole("button", { name: "हिन्दी" }).click();
    await expect(
      page.getByText("अपनी भाषा में मुख्य तकनीकी कौशल सीखें।")
    ).toBeVisible();
    if (prefix === "desktop") {
      await page.screenshot({
        path: "e2e/screenshots/desktop-dashboard-hi.png",
        fullPage: true,
      });
    }

    await page.getByRole("button", { name: "తెలుగు" }).click();
    await expect(
      page.getByText("మీ స్వంత భాషలో కీలక టెక్నికల్ నైపుణ్యాలను నేర్చుకోండి.")
    ).toBeVisible();
    if (prefix === "desktop") {
      await page.screenshot({
        path: "e2e/screenshots/desktop-dashboard-te.png",
        fullPage: true,
      });
    }

    await page.getByRole("button", { name: "English" }).click();

    // 2. Start Linux Permissions lesson & verify preset sync
    await page.getByRole("button", { name: "Start Skill" }).first().click();
    await expect(
      page.getByRole("heading", { name: "Linux File Permissions & chmod" })
    ).toBeVisible();

    const playground = page.locator("#interactive-playground");
    await playground.scrollIntoViewIfNeeded();
    await playground.getByLabel("Group (g) Read (4)").uncheck();
    await expect(page.getByTestId("linux-octal-output")).toHaveText("600");
    await expect(playground.locator("[data-active-preset]")).toHaveAttribute(
      "data-active-preset",
      "600"
    );

    await page.screenshot({
      path: `e2e/screenshots/${prefix}-lesson-playground.png`,
      fullPage: false,
    });

    // 3. Teach-Back & Voice Tutor
    await page.getByRole("button", { name: /Continue to Teach-Back/i }).click();
    await expect(
      page.getByRole("heading", { name: "Explain in Your Own Words" })
    ).toBeVisible();

    await page
      .getByLabel("Explain in Your Own Words")
      .fill(
        "r means read, w means write, x means execute for owner, group, and others. chmod 640 gives owner rw and group read."
      );
    await page.getByRole("button", { name: /Check My Explanation/i }).click();
    await expect(page.getByText("Demo Score: 100/100")).toBeVisible();

    await page.screenshot({
      path: `e2e/screenshots/${prefix}-teachback.png`,
      fullPage: true,
    });

    // 4. Quiz (answer all 5 correctly)
    await page.getByRole("button", { name: /Continue to 5-Question Quiz/i }).click();
    await page
      .getByLabel("Owner: read & write; Group: read; Others: no access")
      .check();
    await page.getByLabel("r = 4, w = 2, x = 1").check();
    await page.getByLabel("chmod u+x script.sh").check();
    await page
      .getByLabel("Entering a directory requires execute (x) permission")
      .check();
    await page
      .getByLabel(
        "It grants read, write, and execute to every user on the system, violating least privilege"
      )
      .check();

    await expect(page.getByTestId("quiz-progress-fill")).toHaveAttribute(
      "style",
      /width:\s*100%/
    );

    await page.getByRole("button", { name: "Grade Quiz" }).click();
    await expect(page.getByText("Quiz Results: 5 / 5 correct")).toBeVisible();

    await page.screenshot({
      path: `e2e/screenshots/${prefix}-quiz.png`,
      fullPage: true,
    });

    // 5. Mastery & Review + Reset
    await page.getByRole("button", { name: /Update Mastery/i }).click();
    await expect(page.getByText("Demo-derived")).toBeVisible();
    await expect(page.getByText("100/100").first()).toBeVisible();

    await page.screenshot({
      path: `e2e/screenshots/${prefix}-mastery.png`,
      fullPage: true,
    });

    await page.getByRole("button", { name: "Reset Local Progress" }).click();
    await expect(page.getByText("Local progress cleared.")).toBeVisible();
  });

  test("verifies Python & Phishing playgrounds, mic denial, mocked TTS audio, failure recovery, and keyboard navigation", async ({
    page,
  }) => {
    // Mock mic permission denial in browser context
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "mediaDevices", {
        value: {
          getUserMedia: () => Promise.reject(new DOMException("Permission denied", "NotAllowedError")),
        },
        configurable: true,
      });
    });

    await page.goto("/");

    // Verify Python Input Validation Simulator in Hindi
    await page.getByRole("button", { name: "हिन्दी" }).click();
    await page.getByRole("button", { name: "शुरू करें" }).nth(1).click();
    await expect(
      page.getByRole("heading", { name: "Python इनपुट वैलिडेशन और सुरक्षित पार्सिंग" })
    ).toBeVisible();
    await page.getByRole("button", { name: '"abc"' }).click();
    await expect(
      page.getByText(/non-integer or code-like string safely rejected/i)
    ).toBeVisible();

    // Verify Phishing URL Lab in Telugu
    await page.getByRole("button", { name: "తెలుగు" }).click();
    await page.getByRole("button", { name: /ఫిషింగ్ URL గుర్తింపు/i }).click();
    await expect(
      page.getByRole("heading", { name: "ఫిషింగ్ URL తనిఖీ ల్యాబ్" })
    ).toBeVisible();
    await page.getByRole("button", { name: "అనుమానాస్పదం / ఫిషింగ్" }).first().click();
    await expect(page.getByText(/సరిగ్గా చెప్పారు!/)).toBeVisible();

    // Switch back to English and test Teach-Back voice denial, mocked TTS audio, and API failure recovery
    await page.getByRole("button", { name: "English" }).click();

    // Keyboard navigation to Teach-Back tab
    const teachBackTab = page.getByRole("button", { name: "2. Teach-Back" });
    await teachBackTab.focus();
    await page.keyboard.press("Enter");
    await expect(teachBackTab).toHaveAttribute("aria-current", "step");

    // Consent + Mic denial recovery
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: /Explain Using Voice/i }).click();
    await expect(
      page.getByText(/Microphone permission denied or unavailable/i)
    ).toBeVisible();

    // Mocked live TTS playback renders <audio>
    await page.route("**/api/tts", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ok: true,
          mode: "live",
          isLive: true,
          audioBase64: "UklGRg==",
          mimeType: "audio/wav",
          message: "Synthesized with Sarvam's latest TTS model.",
        }),
      });
    });
    await page.getByRole("button", { name: /Listen to Summary/i }).click();
    await expect(page.locator("audio")).toBeVisible();

    // Mocked /api/evaluate 500 failure recovery
    await page.route("**/api/evaluate", async (route) => {
      await route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ ok: false, error: "Upstream unavailable" }),
      });
    });
    await page
      .getByLabel("Explain in Your Own Words")
      .fill("Domain sits before the first slash.");
    await page.getByRole("button", { name: /Check My Explanation/i }).click();
    await expect(page.locator('p[role="alert"]')).toContainText(
      "Upstream unavailable"
    );
  });

  test("converts browser MediaRecorder WebM/Opus to 16 kHz mono PCM WAV before uploading to /api/stt", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      // Deterministic fake MediaRecorder + Web Audio decoder returning 48 kHz mono samples
      class FakeMediaRecorder {
        mimeType = "audio/webm;codecs=opus";
        state: "inactive" | "recording" = "inactive";
        ondataavailable: ((ev: { data: Blob }) => void) | null = null;
        onstop: (() => void) | null = null;
        start() {
          this.state = "recording";
        }
        stop() {
          this.state = "inactive";
          const fakeWebm = new Blob([new Uint8Array([0x1a, 0x45, 0xdf, 0xa3])], {
            type: this.mimeType,
          });
          this.ondataavailable?.({ data: fakeWebm });
          this.onstop?.();
        }
      }
      class FakeAudioContext {
        createMediaStreamSource() {
          return { connect() {} };
        }
        createAnalyser() {
          return { fftSize: 64, frequencyBinCount: 32, getByteFrequencyData() {} };
        }
        async decodeAudioData() {
          return {
            sampleRate: 48000,
            numberOfChannels: 1,
            getChannelData: () => new Float32Array(4800), // 0.1s @ 48 kHz
          };
        }
        async close() {}
      }
      Object.defineProperty(window, "MediaRecorder", {
        value: FakeMediaRecorder,
        configurable: true,
      });
      Object.defineProperty(window, "AudioContext", {
        value: FakeAudioContext,
        configurable: true,
      });
      Object.defineProperty(navigator, "mediaDevices", {
        value: {
          getUserMedia: () =>
            Promise.resolve({ getTracks: () => [{ stop() {} }] }),
        },
        configurable: true,
      });
    });

    let uploaded: {
      filename: string;
      mimeType: string;
      header: string;
      sampleRate: number;
      channels: number;
      bitsPerSample: number;
      byteLength: number;
    } | null = null;

    await page.route("**/api/stt", async (route) => {
      const req = route.request();
      const postBuf = req.postDataBuffer() ?? Buffer.alloc(0);
      const text = postBuf.toString("latin1");
      const filenameMatch = text.match(/filename="([^"]+)"/);
      const contentTypeMatch = text.match(/Content-Type:\s*([^\r\n]+)/i);
      const riffIdx = postBuf.indexOf(Buffer.from("RIFF", "ascii"));
      const wavSlice = riffIdx >= 0 ? postBuf.subarray(riffIdx) : Buffer.alloc(0);
      uploaded = {
        filename: filenameMatch?.[1] ?? "",
        mimeType: contentTypeMatch?.[1]?.trim() ?? "",
        header: wavSlice.subarray(0, 4).toString("ascii") + "/" + wavSlice.subarray(8, 12).toString("ascii"),
        sampleRate: wavSlice.length >= 28 ? wavSlice.readUInt32LE(24) : 0,
        channels: wavSlice.length >= 24 ? wavSlice.readUInt16LE(22) : 0,
        bitsPerSample: wavSlice.length >= 36 ? wavSlice.readUInt16LE(34) : 0,
        byteLength: wavSlice.length,
      };
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ok: true,
          mode: "live",
          isLive: true,
          transcript: "chmod 640 protects secret files.",
        }),
      });
    });

    await page.goto("/");
    await page.getByRole("button", { name: "Start Skill" }).first().click();
    await page.getByRole("button", { name: "2. Teach-Back" }).click();
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: /Explain Using Voice/i }).click();
    await page.waitForTimeout(1100);
    await page.getByRole("button", { name: /Stop & Transcribe/i }).click();

    await expect(page.getByLabel("Explain in Your Own Words")).toHaveValue(
      "chmod 640 protects secret files."
    );
    expect(uploaded).not.toBeNull();
    const captured = uploaded as unknown as {
      filename: string;
      mimeType: string;
      header: string;
      sampleRate: number;
      channels: number;
      bitsPerSample: number;
      byteLength: number;
    };
    expect(captured.filename).toBe("teachback.wav");
    expect(captured.mimeType).toBe("audio/wav");
    expect(captured.header).toBe("RIFF/WAVE");
    expect(captured.sampleRate).toBe(16000);
    expect(captured.channels).toBe(1);
    expect(captured.bitsPerSample).toBe(16);
    expect(captured.byteLength).toBeGreaterThanOrEqual(44 + 1600 * 2);
  });

  test("verifies SkillSathi 2.0 Prism diagnostic card, LID script badge, and 11-language selector", async ({
    page,
  }, testInfo) => {
    const prefix = testInfo.project.name.includes("mobile") ? "mobile" : "desktop";
    await page.goto("/");
    await page.getByRole("button", { name: "Start Skill" }).first().click();
    await page.getByRole("button", { name: "2. Teach-Back" }).click();

    // 11 languages present in Translate dropdown including Odia
    const optionCount = await page.locator("#translate-target option").count();
    expect(optionCount).toBe(11);
    await expect(page.locator('#translate-target option[value="or"]')).toHaveText(/Odia/);

    // Fill Hindi + chmod 777 misconception, detect script, and run Prism Check
    await page
      .getByLabel("Explain in Your Own Words")
      .fill("Linux में हमेशा chmod 777 safe है।");
    await page.getByRole("button", { name: "Detect Script" }).click();
    await expect(page.getByTestId("detected-script-badge")).toContainText("Deva");

    await page.getByRole("button", { name: "Prism Check" }).click();
    await expect(page.getByTestId("prism-diagnostic-card")).toBeVisible();
    await expect(page.getByTestId("prism-diagnostic-card")).toContainText(
      "Avoid chmod 777"
    );

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasOverflow).toBe(false);

    await page.screenshot({
      path: `e2e/screenshots/v2-${prefix}-prism-tools.png`,
      fullPage: true,
    });
  });

  test("completes Study Studio sample workflow -> gap analysis -> grounded lesson launch", async ({
    page,
  }, testInfo) => {
    const prefix = testInfo.project.name.includes("mobile") ? "mobile" : "desktop";
    await page.goto("/");
    await page.getByRole("button", { name: "Study Studio" }).click();
    await expect(page.getByRole("heading", { name: "Study Studio" })).toBeVisible();

    await page
      .getByRole("button", { name: /Linux Permissions Cheat Sheet/i })
      .click();
    await expect(page.locator("#studio-notes")).toContainText("chmod 600");

    await page.getByLabel("Semantic search query").fill("chmod 600 secrets");
    await page.getByRole("button", { name: /Analyze & Find Gaps/i }).click();
    await expect(page.getByTestId("studio-analysis-panel")).toBeVisible();
    await expect(page.getByTestId("studio-analysis-panel")).toContainText("[Note §1]");

    await page.getByRole("button", { name: /Generate Lesson & Quiz/i }).click();
    await expect(page.getByTestId("studio-generated-lesson")).toBeVisible();

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasOverflow).toBe(false);

    await page.screenshot({
      path: `e2e/screenshots/v2-${prefix}-study-studio.png`,
      fullPage: true,
    });

    await page.getByRole("button", { name: /Launch in SkillSathi Loop/i }).click();
    await expect(page.getByText(/\[Note §1\]/).first()).toBeVisible();

    // Complete Teach-Back (Prism Check) -> Quiz -> Mastery for the generated lesson
    await page.getByRole("button", { name: "2. Teach-Back" }).click();
    await page
      .getByLabel("Explain in Your Own Words")
      .fill("chmod 600 protects secret keys and chmod 640 is for team configs.");
    await page.getByRole("button", { name: "Prism Check" }).click();
    await expect(page.getByTestId("prism-diagnostic-card")).toBeVisible();

    await page.getByRole("button", { name: /Continue to 5-Question Quiz/i }).click();
    // Answer all 5 questions (radio buttons) and verify grading + Mastery tab
    const radios = page.locator('input[type="radio"]');
    const radioCount = await radios.count();
    expect(radioCount).toBe(20); // 5 questions x 4 options
    for (let i = 0; i < 5; i += 1) {
      await page.locator(`fieldset`).nth(i).locator('input[type="radio"]').first().check();
    }
    await page.getByRole("button", { name: "Grade Quiz" }).click();
    await expect(page.getByText(/Quiz Results:/)).toBeVisible();

    await page.getByRole("button", { name: /Update Mastery/i }).click();
    await expect(page.getByText("Custom / Unverified Rubric").first()).toBeVisible();
  });

  test("switches across all 11 Indian languages + English with zero overflow and captures desktop & mobile screenshots", async ({
    page,
  }, testInfo) => {
    const device = testInfo.project.name.includes("mobile") ? "mobile" : "desktop";
    const allLangs: Array<{ code: string; expectedAiChip: boolean; titlePattern: RegExp }> = [
      { code: "en", expectedAiChip: false, titlePattern: /Linux File Permissions/i },
      { code: "hi", expectedAiChip: false, titlePattern: /[\u0900-\u097F]/ },
      { code: "te", expectedAiChip: false, titlePattern: /[\u0C00-\u0C7F]/ },
      { code: "ta", expectedAiChip: true, titlePattern: /[\u0B80-\u0BFF]/ },
      { code: "kn", expectedAiChip: true, titlePattern: /[\u0C80-\u0CFF]/ },
      { code: "ml", expectedAiChip: true, titlePattern: /[\u0D00-\u0D7F]/ },
      { code: "mr", expectedAiChip: true, titlePattern: /[\u0900-\u097F]/ },
      { code: "bn", expectedAiChip: true, titlePattern: /[\u0980-\u09FF]/ },
      { code: "gu", expectedAiChip: true, titlePattern: /[\u0A80-\u0AFF]/ },
      { code: "pa", expectedAiChip: true, titlePattern: /[\u0A00-\u0A7F]/ },
      { code: "or", expectedAiChip: true, titlePattern: /[\u0B00-\u0B7F]/ },
    ];

    await page.goto("/");
    await page.getByRole("button", { name: "Start Skill" }).first().click();

    const select = page.getByTestId("platform-language-select");
    for (const lang of allLangs) {
      await select.selectOption(lang.code);
      await expect(page.getByTestId("lesson-title-heading")).toHaveText(lang.titlePattern);
      if (lang.expectedAiChip) {
        await expect(page.getByTestId("ai-translated-badge")).toBeVisible();
      } else {
        await expect(page.getByTestId("ai-translated-badge")).toHaveCount(0);
      }
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(overflow, `Horizontal overflow in ${lang.code} (${device})`).toBe(false);

      await page.screenshot({
        path: `e2e/screenshots/lang-${lang.code}-${device}.png`,
        fullPage: false,
      });
    }
  });

  test("verifies SkillSathi 3.0 AI Lab: Dictate -> Study Studio, Viva Tutor, Dubbing planner, and 10-Product Matrix", async ({
    page,
  }, testInfo) => {
    const device = testInfo.project.name.includes("mobile") ? "mobile" : "desktop";
    await page.goto("/");
    await expect(page.getByTestId("recommended-next-cta")).toBeVisible();
    await page.getByRole("button", { name: "AI Lab", exact: true }).click();

    // 1. Dictate note cleanup & handoff to Study Studio
    await expect(page.getByTestId("v3-dictate-panel")).toBeVisible();
    await page.getByRole("button", { name: /Clean & Format Note/i }).click();
    await expect(page.getByTestId("v3-dictate-output")).toContainText("chmod 640");
    await page.screenshot({
      path: `e2e/screenshots/v3-dictate-${device}.png`,
      fullPage: true,
    });

    // 2. Viva Voice Tutor (Voice Agents demo simulator)
    await page.getByRole("tab", { name: "Viva Voice Tutor" }).click();
    await page.getByRole("button", { name: "Start Viva Round" }).click();
    await page.getByLabel("Viva answer").fill("chmod 777 is safe");
    await page.getByRole("button", { name: "Reply" }).click();
    await expect(page.getByText(/Misconception spotted/i)).toBeVisible();
    await page.screenshot({
      path: `e2e/screenshots/v3-viva-${device}.png`,
      fullPage: true,
    });

    // 3. Content Studio Dubbing planner
    await page.getByRole("tab", { name: "Micro-Video Dubbing" }).click();
    await expect(page.getByTestId("v3-dub-cost")).toContainText("80.00");
    await page.getByRole("button", { name: /Preview Dubbing Job/i }).click();
    await expect(page.getByTestId("v3-dub-status")).toContainText("editor_flow locked to false");
    await page.screenshot({
      path: `e2e/screenshots/v3-dubbing-${device}.png`,
      fullPage: true,
    });

    // 4. Honest 10-Product Matrix
    await page.getByRole("tab", { name: "10-Product Matrix" }).click();
    await expect(page.getByTestId("v3-matrix-panel")).toContainText("Sarvam Cowork");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflow, `Horizontal overflow in V3 AI Lab (${device})`).toBe(false);
    await page.screenshot({
      path: `e2e/screenshots/v3-matrix-${device}.png`,
      fullPage: true,
    });

    // Handoff smoke check from Dictate -> Study Studio
    await page.getByRole("tab", { name: "Dictate Study Notes" }).click();
    await page.getByRole("button", { name: "Send to Study Studio" }).click();
    await expect(page.locator("#studio-notes")).toContainText("chmod 640");
  });

  test("verifies misconception-to-remediation loop, 10/10 matrix deep-link, and 360px mobile layout", async ({
    page,
  }, testInfo) => {
    const device = testInfo.project.name.includes("mobile") ? "mobile" : "desktop";
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto("/");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
    ).toBe(false);

    // 10/10 Sarvam Proof opens straight to Matrix with clickable tool links
    await page.getByRole("button", { name: /10\/10 Sarvam Proof/i }).click();
    await expect(page.getByTestId("v3-matrix-panel")).toBeVisible();
    await page.screenshot({ path: `e2e/screenshots/after-360-matrix-${device}.png`, fullPage: true });
    await page.getByRole("button", { name: /Play 15s MP4/i }).first().click();
    await expect(page.getByTestId("v3-dubbing-panel")).toBeVisible();

    // Teach-Back misconception -> direct remediation inside Micro-Lesson lab
    await page.getByRole("button", { name: /2\. Teach-Back/i }).click();
    await page.fill("#teach-back-input", "Always use chmod 777 because it is safe.");
    await page.getByRole("button", { name: "Prism Check" }).click();
    await expect(page.getByTestId("remediate-in-lab-btn")).toBeVisible();
    await page.getByTestId("remediate-in-lab-btn").click();
    await expect(page.getByTestId("remediation-focus-banner")).toBeVisible();
    await page.screenshot({ path: `e2e/screenshots/after-360-remediation-${device}.png` });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
    ).toBe(false);
  });

  test("completes 90s Judge Tour: diagnostic -> personalized lesson -> transfer -> learning impact report", async ({
    page,
  }, testInfo) => {
    const isMobile = testInfo.project.name.includes("mobile");
    const device = isMobile ? "mobile" : "desktop";
    if (isMobile) {
      await page.setViewportSize({ width: 360, height: 780 });
    }
    await page.goto("/");

    // Start 90s Judge Tour
    await page.getByTestId("start-judge-tour-btn").click();
    await expect(page.getByTestId("judge-walkthrough-bar")).toBeVisible();
    await expect(page.getByTestId("adaptive-diagnostic-panel")).toBeVisible();

    // Answer Diagnostic with 1 intentional gap (Q1 right, Q2 wrong, Q3 right -> 67%)
    await page.locator('input[name="dx-linux-1-bits"][value="b"]').check();
    await page.locator('input[name="dx-linux-2-ugo"][value="a"]').check();
    await page.locator('input[name="dx-linux-3-chmod"][value="a"]').check();
    await page.getByTestId("submit-diagnostic-btn").click();
    await expect(page.getByTestId("diagnostic-result-summary")).toContainText("67%");
    await page.screenshot({ path: `e2e/screenshots/v4-judge-tour-${device}.png`, fullPage: false });

    // Open personalized lesson -> confirm missed concept section is highlighted
    await page.getByTestId("diagnostic-continue-btn").click();
    await expect(page.getByTestId("adaptive-lesson-plan-banner")).toContainText("1 highlighted concept");
    await expect(page.locator('[data-diagnostic-focus="priority"]')).toHaveCount(1);

    // Jump to Teach-Back via walkthrough bar -> flag chmod 777 misconception
    await page.getByTestId("judge-walkthrough-bar").getByRole("button", { name: /3\. Teach-Back/i }).click();
    await page.fill("#teach-back-input", "Always use chmod 777 because it is safe.");
    await page.getByRole("button", { name: "Prism Check" }).click();
    await expect(page.getByTestId("prism-diagnostic-card")).toBeVisible();

    // Jump to Transfer Assessment via walkthrough bar -> score 3/3 (100%, +33 delta)
    await page.getByTestId("judge-walkthrough-bar").getByRole("button", { name: /5\. Transfer/i }).click();
    await expect(page.getByTestId("adaptive-transfer-panel")).toBeVisible();
    await page.locator('input[name="tr-linux-1-dir"][value="a"]').check();
    await page.locator('input[name="tr-linux-2-scope"][value="b"]').check();
    await page.locator('input[name="tr-linux-3-harden"][value="b"]').check();
    await page.getByTestId("submit-transfer-btn").click();
    await expect(page.getByTestId("transfer-result-summary")).toContainText("100%");

    // Open Learning Impact Report -> confirm delta, local session badge, and honest illustrative toggle
    await page.getByTestId("transfer-continue-btn").click();
    await expect(page.getByTestId("learning-impact-report")).toBeVisible();
    await expect(page.getByTestId("impact-source-badge")).toHaveText("Your Local Session");
    await expect(page.getByTestId("impact-delta-badge")).toHaveText("+33 pts");
    await page.screenshot({ path: `e2e/screenshots/v4-impact-${device}.png`, fullPage: false });

    // Toggle Illustrative Sample -> must clearly warn NOT real data
    await page.getByTestId("toggle-sample-impact-btn").click();
    await expect(page.getByTestId("impact-source-badge")).toContainText("Not Real Learner Data");

    expect(
      await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
    ).toBe(false);
  });

  test("verifies SkillSathi 5.0 hints, 7-day revision plan, inline Sarvam proof, and 320px/1920px layouts", async ({
    page,
  }, testInfo) => {
    const isMobile = testInfo.project.name.includes("mobile");
    const device = isMobile ? "mobile" : "desktop";
    await page.setViewportSize(isMobile ? { width: 320, height: 740 } : { width: 1920, height: 1080 });
    await page.goto("/");

    // Start 90s Judge Tour -> reveal a concept hint (tracked as assisted)
    await page.getByTestId("start-judge-tour-btn").click();
    await page.getByTestId("hint-btn-dx-linux-1-bits").click();
    await expect(page.getByTestId("hint-text-dx-linux-1-bits")).toBeVisible();
    await page.locator('input[name="dx-linux-1-bits"][value="b"]').check();
    await page.locator('input[name="dx-linux-2-ugo"][value="b"]').check();
    await page.locator('input[name="dx-linux-3-chmod"][value="a"]').check();
    await page.getByTestId("submit-diagnostic-btn").click();
    await page.getByTestId("diagnostic-continue-btn").click();

    // Inline genuine Sarvam audio/video proof present right inside Micro-Lesson
    await expect(page.getByTestId("lesson-inline-sarvam-proof")).toBeVisible();
    await expect(page.locator('video[src="/evidence/dubbing-15s-hi.mp4"]')).toBeVisible();
    await expect(page.locator('audio[src="/evidence/samvaad-v3-hindi-turn.mp3"]')).toBeVisible();

    // Jump to Impact Report -> verify 7-Day Revision Plan (local, Cowork unclaimed)
    await page.getByTestId("judge-walkthrough-bar").getByRole("button", { name: /6\. Impact Report/i }).click();
    await page.getByTestId("toggle-revision-plan-btn").click();
    await expect(page.getByTestId("seven-day-revision-plan")).toBeVisible();
    await expect(page.getByTestId("seven-day-revision-plan")).toContainText("Day 1:");
    await expect(page.getByTestId("seven-day-revision-plan")).toContainText("Day 7:");
    await page.screenshot({ path: `e2e/screenshots/v5-plan-${device}.png`, fullPage: false });

    expect(
      await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
    ).toBe(false);
  });
});
