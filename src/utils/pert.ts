import { Task, CPMResult, PERTResult, PERTTaskDetail } from "../types";

// Standard Normal CDF approximation (Abramowitz and Stegun)
export function standardNormalCDF(z: number): number {
  if (z < -6) return 0;
  if (z > 6) return 1;

  const b1 = 0.319381530;
  const b2 = -0.356563782;
  const b3 = 1.781477937;
  const b4 = -1.821255978;
  const b5 = 1.330274429;
  const p = 0.2316419;
  const c = 0.39894228; // 1 / sqrt(2 * PI)

  if (z >= 0) {
    const t = 1.0 / (1.0 + p * z);
    return 1.0 - c * Math.exp(-z * z / 2.0) * t * (t * (t * (t * (t * b5 + b4) + b3) + b2) + b1);
  } else {
    const t = 1.0 / (1.0 - p * z);
    return c * Math.exp(-z * z / 2.0) * t * (t * (t * (t * (t * b5 + b4) + b3) + b2) + b1);
  }
}

// Standard Normal PDF
export function standardNormalPDF(x: number, mean: number, stdDev: number): number {
  if (stdDev <= 0) return 0;
  const exponent = -0.5 * Math.pow((x - mean) / stdDev, 2);
  return (1 / (stdDev * Math.sqrt(2 * Math.PI))) * Math.exp(exponent);
}

// Inverse Standard Normal (Beasley-Springer-Moro algorithm)
export function inverseNormalCDF(p: number): number {
  if (p <= 0) return -4;
  if (p >= 1) return 4;

  const a = [
    -3.969683028665376e+01,
    2.209460984245205e+02,
    -2.759285104469687e+02,
    1.383577518672690e+02,
    -3.066479806614716e+01,
    2.506628277459239e+00
  ];
  const b = [
    -5.447609879822406e+01,
    1.615858368580409e+02,
    -1.556989798598866e+02,
    6.680131188771972e+01,
    -1.328068155288572e+01
  ];
  const c = [
    -7.784894002430293e-03,
    -3.223964580411365e-01,
    -2.400758277161838e+00,
    -2.549732539343734e+00,
    4.374664141464968e+00,
    2.938163982698783e+00
  ];
  const d = [
    7.784695709041462e-03,
    3.224671290700398e-01,
    2.445134137142996e+00,
    3.754408661907416e+00
  ];

  const p_low = 0.02425;
  const p_high = 1 - p_low;
  let q: number, r: number;

  if (p < p_low) {
    q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  } else if (p <= p_high) {
    q = p - 0.5;
    r = q * q;
    return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q /
      (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  } else {
    q = Math.sqrt(-2 * Math.log(1 - p));
    return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
}

export function calculatePERT(tasks: Task[], cpmResult: CPMResult): PERTResult {
  const taskDetails: Record<string, PERTTaskDetail> = {};
  
  let criticalExpectedDuration = 0;
  let criticalVariance = 0;

  const criticalPath = cpmResult.criticalPaths[0] || [];
  const criticalSet = new Set(criticalPath);

  tasks.forEach((t) => {
    const m = t.mostLikelyDuration !== undefined ? Number(t.mostLikelyDuration) : Number(t.duration) || 0;
    const a = t.optDuration !== undefined ? Number(t.optDuration) : m;
    const b = t.pessDuration !== undefined ? Number(t.pessDuration) : m;

    // Te = (a + 4m + b) / 6
    const te = (a + 4 * m + b) / 6;
    // Variance = ((b - a) / 6)^2 = ((P - O) / 6)^2
    const stdDev = Math.max(0, (b - a) / 6);
    const variance = Math.pow(stdDev, 2);

    const isCritical = criticalSet.has(t.id);

    taskDetails[t.id] = {
      id: t.id,
      name: t.name,
      a,
      m,
      b,
      te,
      variance,
      stdDev,
      isCritical,
    };

    if (isCritical) {
      criticalExpectedDuration += te;
      criticalVariance += variance;
    }
  });

  // If no critical path found yet, fallback to cpm duration
  if (criticalExpectedDuration === 0) {
    criticalExpectedDuration = cpmResult.projectDuration;
    criticalVariance = 1.0;
  }

  const criticalStdDev = Math.sqrt(criticalVariance);

  return {
    taskDetails,
    criticalExpectedDuration,
    criticalVariance,
    criticalStdDev,
  };
}

export function calculateCompletionProbability(
  targetDuration: number,
  expectedDuration: number,
  stdDev: number
): { z: number; probability: number } {
  if (stdDev <= 0.0001) {
    return {
      z: targetDuration >= expectedDuration ? 4 : -4,
      probability: targetDuration >= expectedDuration ? 1.0 : 0.0,
    };
  }
  const z = (targetDuration - expectedDuration) / stdDev;
  const probability = standardNormalCDF(z);
  return { z, probability };
}

export function calculateTargetDurationForConfidence(
  confidence: number, // 0.01 to 0.999
  expectedDuration: number,
  stdDev: number
): number {
  const z = inverseNormalCDF(confidence);
  return expectedDuration + z * stdDev;
}
