// Longchamp × LibreCorsa : physique F1 2026 de LibreCorsa (AGPL-3.0-or-later) sur le circuit ParisLongchamp.
// Pilote automatique repris de scripts/tracks/verify-tracks.ts (même licence). Assemblé par esbuild en un module.
import * as THREE from 'three';
import { setActiveTrack, getActiveTrackData, type RawTrackJson } from '@/lib/track-data';
import { F1Physics2026 } from '@/lib/f1-physics-2026';
import { aiLineOffsetM, computeSpeedProfile, createLc26ProfileCarModel, sampleProfile } from '@/lib/sim/speed-profile';
import RAW from './public/tracks/rwanda_official_short/track_data.json';

export const SOURCE = 'https://github.com/librecorsa/librecorsa (AGPL-3.0-or-later)';
const plannedDecel = (u: number) => 0.8 * 9.81 * (1.6 + 3.5 * Math.min(1, (u / 83) ** 2));

export function createLongchampDriver(root: THREE.Object3D, pace = 0.97) {
  setActiveTrack('paris_longchamp', RAW as unknown as RawTrackJson);
  const track = getActiveTrackData(1200);
  const c = new F1Physics2026(track);
  c.attachTrackRoot(root);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const cc = c as any;
  cc.setAssistPreset?.('assisted');
  const L = track.totalLengthM, wrap = (s: number) => ((s % L) + L) % L;
  const lineGeo = computeSpeedProfile(track.samples, createLc26ProfileCarModel(), 'f1');
  const lineCurvature = (s: number) => sampleProfile(lineGeo.curvature, wrap(s), L);
  const lineAt = (s: number) => aiLineOffsetM(track.getSampleAtDistance(wrap(s)), 'f1');
  const nT = track.samples.length, target = new Float64Array(nT);
  for (let i = 0; i < nT; i++) target[i] = pace * track.getSampleAtDistance((i / nT) * L).optimalSpeedKmh / 3.6;
  const targetAt = (s: number) => sampleProfile(target, wrap(s), L);
  const wheelbase: number = c.wheelbaseM ?? 3.4, maxLock: number = c.maxSteerAngleRad ?? 0.34;
  let steerLimit = 1, thr = 0, brakeCap = 1, yawI = 0, yawF = 0, eRate = 0, prevE = 0;
  const auto = { throttle: 0, brake: 0, steer: 0 };
  // un pas d'autopilote (ligne de course + vitesse du guide), comme le pilote de test de LibreCorsa
  function autoInput(DT: number) {
    const s = c.sMeters, v = Math.max(5, c.vxMs), cl = THREE.MathUtils.clamp;
    const eLine = c.lateralOffsetM - lineAt(s);
    eRate += ((eLine - prevE) / DT - eRate) * 0.5; prevE = eLine;
    const beta = Math.atan2(c.vyMs, Math.max(1, c.vxMs));
    const fronts = (cc.vehicle?.wheels ?? cc.wheels).slice(0, 2);
    const frontSlipDeg = Math.max(...fronts.map((w: { slipAngleRad?: number }) => Math.abs(w.slipAngleRad ?? 0))) * 180 / Math.PI;
    steerLimit = cl(steerLimit + (frontSlipDeg > 10 ? -2.5 : 1.0) * DT, 0.3, 1);
    const omega = cl(2.2 - v * 0.008, 1.4, 2.2), zeta = 0.9, course = cl(eRate / v, -0.35, 0.35);
    const yawRef = v * lineCurvature(s + Math.max(2, v * 0.12)) - 2 * zeta * omega * course - (omega * omega * cl(eLine, -3.5, 3.5)) / v;
    yawF += (c.yawRateRadS - yawF) * Math.min(1, DT / 0.05);
    const yawErr = yawRef - yawF, lv = wheelbase / v;
    if (frontSlipDeg < 6) yawI = cl(yawI + (0.5 + 3 * lv) * yawErr * DT, -0.05, 0.05);
    const steerWant = (Math.atan(lv * yawRef) + 3 * lv * yawErr + yawI) / maxLock - 0.3 * beta;
    const lim = steerWant * beta < 0 && Math.abs(beta) > 0.05 ? 1 : steerLimit;
    const steer = cl(steerWant, -lim, lim);
    let vTarget = targetAt(s + v * 0.4);
    for (let d = 0; d <= 300; d += 5) { const vc = targetAt(s + v * 0.15 + d); if (vc < vTarget) vTarget = Math.min(vTarget, Math.sqrt(vc * vc + 2 * plannedDecel(vc) * d)); }
    const e = vTarget - v, sr: number[] = cc.telemetry?.wheelSlipRatios ?? [0, 0, 0, 0];
    // départ arrêté (ajout Longchamp) : sous 15 m/s, plein gaz, l'embrayage automatique de LibreCorsa gère le patinage
    const thrCap = c.vxMs < 15 ? 1 : cl(1.15 - 5 * Math.abs(steer), 0.25, 1) * (Math.abs(beta) > 0.06 ? 0.4 : 1);
    thr = Math.min(thrCap, e >= 0 ? (c.vxMs < 15 ? 1 : Math.min(thr + 2.5 * DT, 0.3 + e * 0.5)) : 0);
    if (Math.max(sr[2], sr[3]) > 0.12) thr = Math.max(0, thr - 6 * DT);
    brakeCap = cl(brakeCap + (Math.min(...sr) < -0.14 ? -8 : 4) * DT, 0.1, 1);
    const brake = e < 0 ? Math.min(brakeCap, cl(-e * 0.25, 0, 1)) : 0;
    auto.throttle = e >= 0 ? thr : 0; auto.brake = brake; auto.steer = steer;
    return e >= 0 ? { throttle: thr, analogSteer: steer } : { brake, analogSteer: steer };
  }
  const SUB = 1 / 120;
  let acc = 0;
  return {
    sim: c, track, lengthM: L, modelOffset: (RAW as { metadata: { modelOffset: number[] } }).metadata.modelOffset, auto,
    /** input null = pilote automatique ; sinon { throttle, brake, analogSteer (+ = droite) } */
    step(dt: number, input: { throttle?: number; brake?: number; analogSteer?: number } | null) {
      acc = Math.min(acc + dt, 0.1);
      while (acc >= SUB) { acc -= SUB; c.step(SUB, input ?? autoInput(SUB)); }
    },
    teleport(s: number, v = 0) { c.teleportToDistance(wrap(s), v); thr = 0; yawI = 0; eRate = 0; prevE = c.lateralOffsetM - lineAt(c.sMeters); },
  };
}
