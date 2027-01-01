import {
  type SimulationDomain,
  type SimulationSpec,
  validateSimulationSpec,
} from '../types/simulation';

const RAW_SAMPLES: unknown[] = [
  {
    schemaVersion: '1.0',
    id: 'sample-circuit-01',
    code: '01 Broken Circuit',
    domain: 'circuit',
    title: '01 Broken Circuit',
    tabLabel: 'Circuit',
    emoji: '⚡',
    summary: '9V battery, filament bulb, and a sneaky shortcut wire bypassing the load.',
    studentNote: '"I added an extra copper bridge so electricity gets there faster!"',
    pins: [
      {
        id: 'pin-circuit-01',
        label: 'Pin 01',
        title: 'Wire shortcut!',
        explanation:
          'Electricity takes the zero-resistance path right across the battery, skipping the bulb completely.',
        xPercent: 52,
        yPercent: 57,
        severity: 'error',
      },
    ],
    prompts: {
      idle: 'Notice that extra wire crossing the middle? Tap Run My Sketch to see where the 9V current decides to go!',
      failed:
        'ZAP! Why did the extra wire spark while the bulb stayed dark? Try snipping that shortcut wire right on the canvas.',
      thinking:
        'Bypass wire removed! Now there is only one path through the bulb. Hit Run My Sketch to test your fix.',
      fixed:
        'Bright and steady at 4.5W! With the shortcut gone, every electron flows straight through the bulb filament.',
    },
    params: {
      voltageV: 9.0,
      bulbResistanceOhm: 18.0,
      hasBypassShort: true,
      switchClosed: true,
    },
  },
  {
    schemaVersion: '1.0',
    id: 'sample-pulley-02',
    code: '02 Unbalanced Pulley',
    domain: 'pulley',
    title: '02 Unbalanced Pulley',
    tabLabel: 'Pulley',
    emoji: '⚖️',
    summary: 'Overhead workshop pulley with mismatched hanging masses pulling at 29.4N net force.',
    studentNote: '"I thought a strong rope alone would keep both blocks level."',
    pins: [
      {
        id: 'pin-pulley-01',
        label: 'Pin 01',
        title: 'Too light on the right!',
        explanation: '5.0 kg pulls much harder than 2.0 kg, leaving a 29.4N net force downward on the left.',
        xPercent: 72,
        yPercent: 66,
        severity: 'error',
      },
    ],
    prompts: {
      idle: 'Left holds 5.0 kg and right holds 2.0 kg. Hit Run My Sketch and watch which side gravity wins!',
      failed:
        'Crash! Gravity pulled 29.4N harder on the heavier side. Use the + / - controls until both masses match.',
      thinking: 'Nice adjustment! Tap Run My Sketch to see if the two weights hold steady in balance.',
      fixed:
        'Perfect 0.0N equilibrium! Equal masses mean equal gravitational pull on both sides of the pulley.',
    },
    params: {
      leftMassKg: 5.0,
      rightMassKg: 2.0,
      gravityMs2: 9.8,
      toleranceKg: 0.05,
    },
  },
  {
    schemaVersion: '1.0',
    id: 'sample-projectile-03',
    code: '03 Projectile Arc',
    domain: 'projectile',
    title: '03 Projectile Arc',
    tabLabel: 'Arc',
    emoji: '🎯',
    summary: 'Toy spring launcher aimed at 25° and 14 m/s toward a target hoop sitting at 24m.',
    studentNote: '"A low flat shot feels fastest, so it should reach the hoop!"',
    pins: [
      {
        id: 'pin-projectile-01',
        label: 'Pin 01',
        title: 'Angle too shallow!',
        explanation:
          'At 25° and 14 m/s the ball lands near 15.3m, well short of the 24m target hoop.',
        xPercent: 34,
        yPercent: 68,
        severity: 'error',
      },
    ],
    prompts: {
      idle: 'The spring launcher is aimed low at 25° and 14 m/s. Tap Run My Sketch to trace its real parabolic path!',
      failed:
        'Bonk at 15.3m, short of the 24m hoop! Try raising the launch angle closer to 45° and bumping the speed.',
      thinking: 'Launcher dialed in! Hit Run My Sketch to see if this parabola clears the 24m hoop.',
      fixed:
        'Bullseye through the 24m hoop! Combining a steeper launch angle with enough speed maximized the arc.',
    },
    params: {
      angleDeg: 25,
      speedMs: 14,
      gravityMs2: 9.8,
      targetX: 24,
      targetRadius: 1.4,
    },
  },
];

function loadValidatedSamples(): Record<SimulationDomain, SimulationSpec> {
  const map: Partial<Record<SimulationDomain, SimulationSpec>> = {};

  for (const raw of RAW_SAMPLES) {
    const result = validateSimulationSpec(raw);
    if (!result.ok) {
      throw new Error(`Invalid built-in sample sketch: ${result.errors.join('; ')}`);
    }
    map[result.value.domain] = result.value;
  }

  return map as Record<SimulationDomain, SimulationSpec>;
}

export const SAMPLE_SKETCHES: Record<SimulationDomain, SimulationSpec> = loadValidatedSamples();

export const SAMPLE_LIST: SimulationSpec[] = [
  SAMPLE_SKETCHES.circuit,
  SAMPLE_SKETCHES.pulley,
  SAMPLE_SKETCHES.projectile,
];
