"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Zap } from "lucide-react";

export interface CircuitComputation {
  valid: boolean;
  isShortCircuit: boolean;
  voltage: number;
  resistance: number;
  currentAmps: number | null;
  currentMilliamps: number | null;
  powerWatts: number | null;
  overWattage: boolean;
  errorMessage: string | null;
}

/**
 * Pure deterministic Ohm's Law computation with explicit guards for
 * zero/negative resistance, non-finite inputs, and 0.25 W resistor limits.
 */
export function computeOhmsLaw(
  rawVoltage: number,
  rawResistance: number
): CircuitComputation {
  if (!Number.isFinite(rawVoltage) || !Number.isFinite(rawResistance)) {
    return {
      valid: false,
      isShortCircuit: false,
      voltage: 0,
      resistance: 0,
      currentAmps: null,
      currentMilliamps: null,
      powerWatts: null,
      overWattage: false,
      errorMessage: "Enter finite numeric values for Voltage (V) and Resistance (Ω).",
    };
  }

  const voltage = Math.max(0, Math.min(24, rawVoltage));
  const resistance = Math.max(0, Math.min(2000, rawResistance));

  if (resistance <= 0) {
    return {
      valid: false,
      isShortCircuit: true,
      voltage,
      resistance: 0,
      currentAmps: null,
      currentMilliamps: null,
      powerWatts: null,
      overWattage: true,
      errorMessage:
        voltage > 0
          ? "Short-circuit hazard: R = 0 Ω across a live voltage source causes unbounded current (I → ∞). Increase R > 0 Ω."
          : "Resistance must be greater than 0 Ω to compute I = V / R.",
    };
  }

  const currentAmps = voltage / resistance;
  const currentMilliamps = currentAmps * 1000;
  const powerWatts = voltage * currentAmps;

  return {
    valid: true,
    isShortCircuit: false,
    voltage,
    resistance,
    currentAmps,
    currentMilliamps,
    powerWatts,
    overWattage: powerWatts > 0.25,
    errorMessage: null,
  };
}

export function OhmsLawCircuitLab() {
  const [voltage, setVoltage] = useState<number>(12);
  const [resistance, setResistance] = useState<number>(100);
  const [prediction, setPrediction] = useState<"double" | "halve" | "same" | null>(null);

  const circuit = useMemo(
    () => computeOhmsLaw(voltage, resistance),
    [voltage, resistance]
  );

  // Build I vs R curve points at current voltage for 25..1000 Ohm
  const curvePoints = useMemo(() => {
    const pts: string[] = [];
    const maxI = Math.max(0.25, voltage / 25);
    for (let r = 25; r <= 1000; r += 25) {
      const i = voltage / r;
      const x = ((r - 25) / 975) * 260 + 20;
      const y = 110 - Math.min(1, i / maxI) * 90;
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
    return pts.join(" ");
  }, [voltage]);

  const markerPos = useMemo(() => {
    if (!circuit.valid || circuit.currentAmps === null) return null;
    const maxI = Math.max(0.25, voltage / 25);
    const clampedR = Math.max(25, Math.min(1000, circuit.resistance));
    const x = ((clampedR - 25) / 975) * 260 + 20;
    const y = 110 - Math.min(1, circuit.currentAmps / maxI) * 90;
    return { x, y };
  }, [circuit, voltage]);

  return (
    <section
      data-testid="ohms-law-circuit-lab"
      className="rounded-xl border border-paper-border bg-paper-card p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-terracotta">
            Interactive Circuit Lab (Zero-Execution Simulation)
          </p>
          <h3 className="mt-0.5 text-lg font-bold text-ink">
            Ohm&apos;s Law Causality &amp; Power Explorer (I = V / R)
          </h3>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { label: "12 V / 100 Ω", v: 12, r: 100 },
            { label: "12 V / 200 Ω", v: 12, r: 200 },
            { label: "5 V / 1 kΩ", v: 5, r: 1000 },
            { label: "Short Test (0 Ω)", v: 12, r: 0 },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setVoltage(preset.v);
                setResistance(preset.r);
              }}
              className="rounded-lg border border-paper-border bg-paper px-2.5 py-1 text-xs font-semibold text-ink hover:border-terracotta hover:text-terracotta"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        {/* Controls + Readouts */}
        <div className="space-y-4">
          <div className="rounded-lg border border-paper-border bg-paper p-4">
            <label htmlFor="ohms-voltage-slider" className="flex justify-between text-xs font-semibold text-ink">
              <span>Supply Voltage (V)</span>
              <span className="font-mono text-terracotta">{voltage.toFixed(1)} V</span>
            </label>
            <input
              id="ohms-voltage-slider"
              type="range"
              min={0}
              max={24}
              step={0.5}
              value={voltage}
              onChange={(e) => setVoltage(Number(e.target.value))}
              className="mt-2 w-full accent-terracotta"
            />
          </div>

          <div className="rounded-lg border border-paper-border bg-paper p-4">
            <label htmlFor="ohms-resistance-slider" className="flex justify-between text-xs font-semibold text-ink">
              <span>Load Resistance (R)</span>
              <span className="font-mono text-forest">{resistance} Ω</span>
            </label>
            <input
              id="ohms-resistance-slider"
              type="range"
              min={0}
              max={1000}
              step={5}
              value={resistance}
              onChange={(e) => setResistance(Number(e.target.value))}
              className="mt-2 w-full accent-forest"
            />
          </div>

          {circuit.errorMessage ? (
            <div
              role="alert"
              data-testid="ohms-circuit-error"
              className="flex items-start gap-2.5 rounded-lg border border-terracotta-border bg-terracotta-soft p-3.5 text-xs font-medium text-terracotta"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{circuit.errorMessage}</span>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-lg border border-paper-border bg-paper p-3 text-center">
                <p className="text-[11px] font-medium text-ink-muted">Current (I)</p>
                <p data-testid="ohms-current-readout" className="mt-1 font-mono text-base font-bold text-ink">
                  {circuit.currentAmps!.toFixed(3)} A
                </p>
                <p className="font-mono text-[11px] text-ink-muted">
                  ({circuit.currentMilliamps!.toFixed(1)} mA)
                </p>
              </div>
              <div className="rounded-lg border border-paper-border bg-paper p-3 text-center">
                <p className="text-[11px] font-medium text-ink-muted">Power (P = VI)</p>
                <p data-testid="ohms-power-readout" className="mt-1 font-mono text-base font-bold text-ink">
                  {circuit.powerWatts!.toFixed(2)} W
                </p>
                <p className="text-[11px] text-ink-muted">
                  {circuit.overWattage ? "> 0.25 W limit" : "Within 0.25 W"}
                </p>
              </div>
              <div className="rounded-lg border border-paper-border bg-paper p-3 text-center">
                <p className="text-[11px] font-medium text-ink-muted">Series Check</p>
                <p className="mt-1 font-mono text-xs font-bold text-forest">
                  I_in = I_out
                </p>
                <p className="text-[11px] text-ink-muted">Charge conserved</p>
              </div>
            </div>
          )}

          {circuit.valid && circuit.overWattage && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-lg border border-ochre-border bg-ochre-soft p-3 text-xs font-medium text-ochre"
            >
              <Zap className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Thermal warning: {circuit.powerWatts!.toFixed(2)} W exceeds a standard 0.25 W lab resistor rating.
              </span>
            </div>
          )}
        </div>

        {/* SVG Circuit + Dynamic I-R Curve */}
        <div className="space-y-4">
          <div className="rounded-lg border border-paper-border bg-[#231F1C] p-4 text-[#FAF6EE]">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#DFD5C8]">
              Live Series Loop &amp; Current Conservation
            </p>
            <svg viewBox="0 0 300 120" className="mt-2 h-28 w-full" role="img" aria-label="Series Ohm's Law circuit diagram">
              <rect x="30" y="20" width="240" height="80" rx="8" fill="none" stroke="#8C7E70" strokeWidth="2.5" />
              {/* Battery */}
              <rect x="14" y="42" width="32" height="36" fill="#231F1C" />
              <line x1="20" y1="54" x2="40" y2="54" stroke="#E07A5F" strokeWidth="3" />
              <line x1="25" y1="66" x2="35" y2="66" stroke="#FAF6EE" strokeWidth="2" />
              <text x="50" y="64" fill="#FAF6EE" fontSize="11" fontFamily="monospace">{voltage.toFixed(1)}V</text>
              {/* Resistor */}
              <rect
                x="195"
                y="42"
                width="30"
                height="36"
                rx="4"
                fill={circuit.overWattage ? "#7F2D1D" : "#2D4A3E"}
                stroke={circuit.overWattage ? "#F28482" : "#81B29A"}
                strokeWidth="2"
              />
              <text x="232" y="64" fill="#FAF6EE" fontSize="11" fontFamily="monospace">{resistance}Ω</text>
              {/* Top & bottom current labels */}
              <text x="112" y="14" fill="#81B29A" fontSize="10" fontFamily="monospace">
                I_in: {circuit.valid ? `${circuit.currentMilliamps!.toFixed(0)} mA` : "FAULT"} →
              </text>
              <text x="108" y="114" fill="#81B29A" fontSize="10" fontFamily="monospace">
                ← I_out: {circuit.valid ? `${circuit.currentMilliamps!.toFixed(0)} mA` : "FAULT"}
              </text>
            </svg>
          </div>

          <div className="rounded-lg border border-paper-border bg-paper p-3.5">
            <p className="text-[11px] font-semibold text-ink">
              Inverse Relationship Curve: I vs R at {voltage.toFixed(1)} V
            </p>
            <svg viewBox="0 0 300 125" className="mt-1 h-28 w-full" role="img" aria-label="Current versus resistance inverse curve">
              <line x1="20" y1="110" x2="285" y2="110" stroke="#CBD5E1" strokeWidth="1.5" />
              <line x1="20" y1="15" x2="20" y2="110" stroke="#CBD5E1" strokeWidth="1.5" />
              <polyline fill="none" stroke="#C85A32" strokeWidth="2.5" points={curvePoints} />
              {markerPos && (
                <circle cx={markerPos.x} cy={markerPos.y} r="5" fill="#2D6A4F" stroke="#FFFFFF" strokeWidth="1.5" />
              )}
              <text x="235" y="122" fill="#64748B" fontSize="9">R (Ω)</text>
              <text x="24" y="22" fill="#64748B" fontSize="9">I (A)</text>
            </svg>
          </div>
        </div>
      </div>

      {/* Predict-before-test conceptual check */}
      <div className="mt-4 rounded-lg border border-paper-border bg-paper p-4">
        <p className="text-xs font-semibold text-ink">
          Predict Before Testing: At constant 12 V, if you double R from 100 Ω to 200 Ω, what happens to I?
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {(
            [
              { id: "double", label: "Current doubles" },
              { id: "halve", label: "Current halves" },
              { id: "same", label: "Current stays the same" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPrediction(opt.id)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                prediction === opt.id
                  ? "border-terracotta bg-terracotta-soft text-terracotta"
                  : "border-paper-border bg-paper-card text-ink hover:border-terracotta"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        {prediction && (
          <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-ink">
            <CheckCircle2
              className={`h-4 w-4 ${prediction === "halve" ? "text-forest" : "text-terracotta"}`}
              aria-hidden="true"
            />
            {prediction === "halve"
              ? "Correct! By I = V / R, doubling R halves I (120 mA → 60 mA). Try the 12 V / 100 Ω vs 200 Ω presets above."
              : "Test the 12 V / 100 Ω and 12 V / 200 Ω presets above: current drops from 120 mA to 60 mA (halves)."}
          </p>
        )}
      </div>
    </section>
  );
}
