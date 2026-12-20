export interface Point2D {
  x: number;
  y: number;
}

export interface EyelashStrand {
  d: string;
  opacity: number;
  root: Point2D;
  tip: Point2D;
  length: number;
}

export interface FemaleEyeLashGeometry {
  upperSoftShadowD: string;
  upperTightlineD: string;
  upperStrands: EyelashStrand[];
  lowerRimD: string;
  lowerStrands: EyelashStrand[];
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function fmt(p: Point2D): string {
  return `${round2(p.x)} ${round2(p.y)}`;
}

export function evalCubicBezier(
  p0: Point2D,
  p1: Point2D,
  p2: Point2D,
  p3: Point2D,
  t: number
): Point2D {
  const u = 1 - t;
  const u2 = u * u;
  const t2 = t * t;
  return {
    x: u2 * u * p0.x + 3 * u2 * t * p1.x + 3 * u * t2 * p2.x + t2 * t * p3.x,
    y: u2 * u * p0.y + 3 * u2 * t * p1.y + 3 * u * t2 * p2.y + t2 * t * p3.y,
  };
}

function evalCubicTangent(
  p0: Point2D,
  p1: Point2D,
  p2: Point2D,
  p3: Point2D,
  t: number
): Point2D {
  const u = 1 - t;
  return {
    x:
      3 * u * u * (p1.x - p0.x) +
      6 * u * t * (p2.x - p1.x) +
      3 * t * t * (p3.x - p2.x),
    y:
      3 * u * u * (p1.y - p0.y) +
      6 * u * t * (p2.y - p1.y) +
      3 * t * t * (p3.y - p2.y),
  };
}

function normalize(v: Point2D): Point2D {
  const len = Math.hypot(v.x, v.y) || 1;
  return { x: v.x / len, y: v.y / len };
}

function mirrorX(p: Point2D, side: 'left' | 'right'): Point2D {
  return side === 'left' ? p : { x: 160 - p.x, y: p.y };
}

function buildSmoothPolylinePath(points: Point2D[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${fmt(points[0])}`;
  let d = `M ${fmt(points[0])}`;
  for (let i = 1; i < points.length - 1; i++) {
    const mid: Point2D = {
      x: (points[i].x + points[i + 1].x) * 0.5,
      y: (points[i].y + points[i + 1].y) * 0.5,
    };
    d += ` Q ${fmt(points[i])}, ${fmt(mid)}`;
  }
  d += ` L ${fmt(points[points.length - 1])}`;
  return d;
}

/**
 * Computes anatomically anchored, naturally tapered female eyelashes along
 * the exact upper & lower eyelid cubic Bézier curves of AvatarPortrait.
 * All roots sit directly on the lid margin (zero floating sticks) and taper
 * from a soft root into a needle-fine curled tip.
 */
export function buildFemaleEyeLashes(
  side: 'left' | 'right',
  eyeScaleY: number,
  isYoungMinor: boolean
): FemaleEyeLashGeometry {
  // Exact Left-Eye upper lid cubic Bézier (t = 0 outer corner -> t = 1 inner corner)
  const uP0: Point2D = { x: 44.2, y: 75.2 };
  const uP1: Point2D = { x: 47.6, y: 74.8 - 8.2 * eyeScaleY };
  const uP2: Point2D = { x: 61.4, y: 74.8 - 8.2 * eyeScaleY };
  const uP3: Point2D = { x: 66.6, y: 75.0 };

  // Exact Left-Eye lower lid cubic Bézier (t = 0 outer corner -> t = 1 inner corner)
  const lP0: Point2D = { x: 45.2, y: 75.5 };
  const lP1: Point2D = { x: 48.2, y: 75.0 + 6.5 * eyeScaleY };
  const lP2: Point2D = { x: 60.8, y: 75.0 + 6.5 * eyeScaleY };
  const lP3: Point2D = { x: 65.8, y: 75.2 };

  // 1. Soft upper lash-root shadow stroke following the eyelid contour
  const shadowStart = mirrorX(uP0, side);
  const shadowC1 = mirrorX({ x: uP1.x, y: uP1.y - 0.55 }, side);
  const shadowC2 = mirrorX({ x: uP2.x, y: uP2.y - 0.55 }, side);
  const shadowEnd = mirrorX(uP3, side);
  const upperSoftShadowD = `M ${fmt(shadowStart)} C ${fmt(shadowC1)}, ${fmt(shadowC2)}, ${fmt(shadowEnd)}`;

  // 2. Variable-width tapered upper tightline crescent (thin inner corner -> lush outer arch -> soft natural taper)
  const sampleCount = 12;
  const outerPts: Point2D[] = [];
  const innerPts: Point2D[] = [];
  const thicknessScale = isYoungMinor ? 0.76 : 1.0;

  // Delicate outer corner micro-lift (natural lash root fullness, not a cartoon wing)
  const outerRootTip: Point2D = {
    x: uP0.x - (isYoungMinor ? 0.35 : 0.75),
    y: uP0.y - (isYoungMinor ? 0.25 : 0.65),
  };
  outerPts.push(mirrorX(outerRootTip, side));

  for (let i = 0; i <= sampleCount; i++) {
    const t = i / sampleCount;
    const p = evalCubicBezier(uP0, uP1, uP2, uP3, t);
    const tang = normalize(evalCubicTangent(uP0, uP1, uP2, uP3, t));
    // Upward outward normal from upper lid (for left eye, dx > 0 -> (dy, -dx) points upward-outward)
    const normal = { x: tang.y, y: -tang.x };

    // Smooth anatomical thickness profile: fuller across outer-mid (t ~ 0.12..0.48), ultra-fine at inner corner
    const outerFullness = Math.sin(Math.pow(1 - t, 1.15) * Math.PI * 0.88);
    const thickness = (0.34 + 1.18 * Math.max(0, outerFullness)) * thicknessScale;

    outerPts.push(
      mirrorX(
        {
          x: p.x + normal.x * thickness,
          y: p.y + normal.y * thickness,
        },
        side
      )
    );
    // Inner margin tucked 0.22px inside lid line so no sclera gap ever shows
    innerPts.push(
      mirrorX(
        {
          x: p.x - normal.x * 0.22,
          y: p.y - normal.y * 0.22,
        },
        side
      )
    );
  }

  const innerReversed = [...innerPts].reverse();
  const upperTightlineD = `${buildSmoothPolylinePath(outerPts)} L ${fmt(innerReversed[0])} ${buildSmoothPolylinePath(innerReversed).slice(1)} Z`;

  // 3. Twelve delicate, naturally layered, needle-tapered upper eyelash filaments
  const upperSpecs = [
    { t: 0.02, lenFactor: 0.84, sweep: 0.72, curl: 0.36, baseW: 0.24, op: 0.76 },
    { t: 0.06, lenFactor: 0.98, sweep: 0.64, curl: 0.40, baseW: 0.28, op: 0.88 },
    { t: 0.11, lenFactor: 0.90, sweep: 0.56, curl: 0.38, baseW: 0.26, op: 0.84 },
    { t: 0.16, lenFactor: 1.04, sweep: 0.48, curl: 0.42, baseW: 0.29, op: 0.90 },
    { t: 0.22, lenFactor: 0.94, sweep: 0.40, curl: 0.38, baseW: 0.27, op: 0.86 },
    { t: 0.28, lenFactor: 0.98, sweep: 0.33, curl: 0.36, baseW: 0.27, op: 0.85 },
    { t: 0.35, lenFactor: 0.88, sweep: 0.26, curl: 0.34, baseW: 0.25, op: 0.80 },
    { t: 0.42, lenFactor: 0.91, sweep: 0.20, curl: 0.32, baseW: 0.24, op: 0.78 },
    { t: 0.50, lenFactor: 0.80, sweep: 0.14, curl: 0.28, baseW: 0.22, op: 0.72 },
    { t: 0.59, lenFactor: 0.70, sweep: 0.08, curl: 0.24, baseW: 0.20, op: 0.64 },
    { t: 0.69, lenFactor: 0.56, sweep: 0.02, curl: 0.18, baseW: 0.18, op: 0.52 },
    { t: 0.79, lenFactor: 0.44, sweep: -0.04, curl: 0.14, baseW: 0.16, op: 0.42 },
  ];

  const maxUpperLen = isYoungMinor ? 1.85 : 2.85;
  const upperStrands: EyelashStrand[] = upperSpecs.map((spec) => {
    const lidPt = evalCubicBezier(uP0, uP1, uP2, uP3, spec.t);
    const tang = normalize(evalCubicTangent(uP0, uP1, uP2, uP3, spec.t));
    const normal = { x: tang.y, y: -tang.x };

    // Anchor slightly into the tightline so strands emerge seamlessly from the eyelid
    const rootL: Point2D = {
      x: lidPt.x + normal.x * 0.12,
      y: lidPt.y + normal.y * 0.12,
    };

    const dir = normalize({
      x: normal.x - spec.sweep,
      y: normal.y - 0.16,
    });
    const length = maxUpperLen * spec.lenFactor * (0.94 + 0.06 * Math.min(1.2, eyeScaleY));

    const tipL: Point2D = {
      x: rootL.x + dir.x * length,
      y: rootL.y + dir.y * length,
    };

    // Organic upward lash curl: control point bows slightly outward before sweeping up to the fine tip
    const midL: Point2D = {
      x: rootL.x + dir.x * length * 0.52 - spec.curl * 0.55,
      y: rootL.y + dir.y * length * 0.52 + spec.curl * 0.42,
    };

    const halfW = spec.baseW * (isYoungMinor ? 0.82 : 1.0);
    const baseA: Point2D = {
      x: rootL.x - tang.x * halfW,
      y: rootL.y - tang.y * halfW,
    };
    const baseB: Point2D = {
      x: rootL.x + tang.x * halfW,
      y: rootL.y + tang.y * halfW,
    };
    const ctrlA: Point2D = {
      x: midL.x - tang.x * (halfW * 0.34),
      y: midL.y - tang.y * (halfW * 0.34),
    };
    const ctrlB: Point2D = {
      x: midL.x + tang.x * (halfW * 0.34),
      y: midL.y + tang.y * (halfW * 0.34),
    };

    const mBaseA = mirrorX(baseA, side);
    const mBaseB = mirrorX(baseB, side);
    const mCtrlA = mirrorX(ctrlA, side);
    const mCtrlB = mirrorX(ctrlB, side);
    const mTip = mirrorX(tipL, side);
    const mRoot = mirrorX(rootL, side);

    return {
      d: `M ${fmt(mBaseA)} Q ${fmt(mCtrlA)}, ${fmt(mTip)} Q ${fmt(mCtrlB)}, ${fmt(mBaseB)} Z`,
      opacity: round2(spec.op * (isYoungMinor ? 0.82 : 1)),
      root: { x: round2(mRoot.x), y: round2(mRoot.y) },
      tip: { x: round2(mTip.x), y: round2(mTip.y) },
      length: round2(length),
    };
  });

  // 4. Subtle lower rim shading & ultra-fine lower lash wisps (teen/adult females only)
  const lowerRimPts: Point2D[] = [];
  for (let i = 0; i <= 6; i++) {
    const t = 0.04 + (i / 6) * 0.58;
    lowerRimPts.push(mirrorX(evalCubicBezier(lP0, lP1, lP2, lP3, t), side));
  }
  const lowerRimD = buildSmoothPolylinePath(lowerRimPts);

  const lowerStrands: EyelashStrand[] = isYoungMinor
    ? []
    : [
        { t: 0.08, len: 1.15, sweep: 0.45, op: 0.40 },
        { t: 0.17, len: 1.25, sweep: 0.36, op: 0.44 },
        { t: 0.27, len: 1.10, sweep: 0.26, op: 0.40 },
        { t: 0.38, len: 1.00, sweep: 0.18, op: 0.35 },
        { t: 0.49, len: 0.85, sweep: 0.10, op: 0.28 },
      ].map((spec) => {
        const lidPt = evalCubicBezier(lP0, lP1, lP2, lP3, spec.t);
        const tang = normalize(evalCubicTangent(lP0, lP1, lP2, lP3, spec.t));
        // Downward outward normal from lower lid
        const normal = { x: -tang.y, y: tang.x };
        const dir = normalize({
          x: normal.x - spec.sweep,
          y: Math.max(0.45, normal.y),
        });

        const tipL: Point2D = {
          x: lidPt.x + dir.x * spec.len,
          y: lidPt.y + dir.y * spec.len,
        };
        const midL: Point2D = {
          x: lidPt.x + dir.x * spec.len * 0.55 - 0.15,
          y: lidPt.y + dir.y * spec.len * 0.55 - 0.08,
        };

        const halfW = 0.15;
        const mBaseA = mirrorX({ x: lidPt.x - tang.x * halfW, y: lidPt.y - tang.y * halfW }, side);
        const mBaseB = mirrorX({ x: lidPt.x + tang.x * halfW, y: lidPt.y + tang.y * halfW }, side);
        const mCtrlA = mirrorX({ x: midL.x - tang.x * 0.05, y: midL.y - tang.y * 0.05 }, side);
        const mCtrlB = mirrorX({ x: midL.x + tang.x * 0.05, y: midL.y + tang.y * 0.05 }, side);
        const mTip = mirrorX(tipL, side);
        const mRoot = mirrorX(lidPt, side);

        return {
          d: `M ${fmt(mBaseA)} Q ${fmt(mCtrlA)}, ${fmt(mTip)} Q ${fmt(mCtrlB)}, ${fmt(mBaseB)} Z`,
          opacity: spec.op,
          root: { x: round2(mRoot.x), y: round2(mRoot.y) },
          tip: { x: round2(mTip.x), y: round2(mTip.y) },
          length: spec.len,
        };
      });

  return {
    upperSoftShadowD,
    upperTightlineD,
    upperStrands,
    lowerRimD,
    lowerStrands,
  };
}
