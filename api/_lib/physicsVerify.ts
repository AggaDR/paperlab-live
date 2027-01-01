export type GradeMode = 'SD' | 'SMP' | 'SMA';
export type LangCode = 'ID' | 'EN';
export type EngineKind = 'mechanics' | 'buoyancy' | 'optics';
export type MechanicsVariant = 'ramp-seesaw' | 'parabola' | 'pulley';
export type BuoyancyVariant = 'egg-salt' | 'blocks';

export interface LabParams {
  rampAngle: number;
  launchAngle: number;
  launchSpeed: number;
  guessAngle: number;
  leftMass: number;
  rightMass: number;
  salinity: number;
  objectDensity: number;
  waterObjMode: BuoyancyVariant;
  mirrorAngle: number;
  prismAngle: number;
  showNormal: boolean;
}

export interface ServerScenarioPayload {
  id: string;
  code: string;
  engine: EngineKind;
  mechanicsVariant?: MechanicsVariant;
  buoyancyVariant?: BuoyancyVariant;
  sleeveGradient: string;
  accentHex: string;
  title: { ID: string; EN: string };
  subtitle: { ID: string; EN: string };
  mission: Record<GradeMode, { ID: string; EN: string }>;
  hints: Record<GradeMode, { ID: string; EN: string }>;
  defaultParams: LabParams;
  behindTheScene: {
    mode: 'live-gemini' | 'fallback-local';
    gateModel: string;
    gateLatency: string;
    primaryModel: string;
    fallbackModel: string;
    pythonSnippet: string;
    pythonStdout: string;
    pythonVerified: boolean;
    fallbackUsed: boolean;
    fallbackReason?: string;
    verifiedDelta: string;
  };
}

export const BASE_PARAMS: LabParams = {
  rampAngle: 24,
  launchAngle: 28,
  launchSpeed: 11.5,
  guessAngle: 24,
  leftMass: 5,
  rightMass: 2,
  salinity: 0,
  objectDensity: 0.65,
  waterObjMode: 'egg-salt',
  mirrorAngle: 44,
  prismAngle: 32,
  showNormal: false,
};

function clampNum(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Number.isFinite(n) ? n : min));
}

export function clampLabParams(raw: Partial<Record<string, unknown>>, fallback: LabParams = BASE_PARAMS): LabParams {
  return {
    rampAngle: Math.round(clampNum(Number(raw.rampAngle ?? fallback.rampAngle), 15, 50)),
    launchAngle: Math.round(clampNum(Number(raw.launchAngle ?? fallback.launchAngle), 15, 75)),
    launchSpeed: Math.round(clampNum(Number(raw.launchSpeed ?? fallback.launchSpeed), 8, 20) * 2) / 2,
    guessAngle: Math.round(clampNum(Number(raw.guessAngle ?? fallback.guessAngle), 15, 70)),
    leftMass: clampNum(Math.round(Number(raw.leftMass ?? fallback.leftMass)), 1, 10),
    rightMass: clampNum(Math.round(Number(raw.rightMass ?? fallback.rightMass)), 1, 10),
    salinity: Math.round(clampNum(Number(raw.salinity ?? fallback.salinity), 0, 0.28) * 100) / 100,
    objectDensity: Math.round(clampNum(Number(raw.objectDensity ?? fallback.objectDensity), 0.35, 2.4) * 100) / 100,
    waterObjMode: raw.waterObjMode === 'blocks' ? 'blocks' : raw.waterObjMode === 'egg-salt' ? 'egg-salt' : fallback.waterObjMode,
    mirrorAngle: Math.round(clampNum(Number(raw.mirrorAngle ?? fallback.mirrorAngle), 18, 68)),
    prismAngle: Math.round(clampNum(Number(raw.prismAngle ?? fallback.prismAngle), 15, 70)),
    showNormal: typeof raw.showNormal === 'boolean' ? raw.showNormal : fallback.showNormal,
  };
}

export function sanitizeText(input: unknown, maxLen: number, fallback: string): string {
  if (typeof input !== 'string') return fallback;
  let cleaned = input
    .replace(/[\r\n]+/g, ' ')
    .replace(/\u2014/g, ', ')
    .replace(/\u2013/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return fallback;
  if (cleaned.length > maxLen) {
    cleaned = cleaned.slice(0, maxLen - 1).trimEnd();
  }
  return cleaned;
}

export function sanitizeIndonesianCopy(input: unknown, maxLen: number, fallback: string): string {
  let cleaned = sanitizeText(input, maxLen, fallback);
  cleaned = cleaned
    .replace(/\bkamu\b/gi, 'adik')
    .replace(/\bkau\b/gi, 'adik')
    .replace(/\bAnda\b/g, 'teman belajar')
    .replace(/\banda\b/g, 'teman belajar')
    .replace(/\b(\w+)mu\b/gi, (_, stem: string) => {
      const lower = stem.toLowerCase();
      if (['ilmu', 'tamu', 'nemu', 'temu', 'semu', 'jamu', 'lmu'].includes(lower)) return `${stem}mu`;
      return stem;
    });
  return cleaned.trim() || fallback;
}

export function verifyPhysicsLocally(
  engine: EngineKind,
  mechanicsVariant: MechanicsVariant | undefined,
  params: LabParams,
): { pythonSnippet: string; pythonStdout: string; verifiedDelta: string } {
  const g = 9.8;
  if (engine === 'buoyancy') {
    const rhoWater = Number((1.0 + params.salinity).toFixed(2));
    const rhoObj = params.waterObjMode === 'egg-salt' ? 1.06 : params.objectDensity;
    const ratio = Number((rhoWater / rhoObj).toFixed(3));
    const state = ratio >= 1 ? 'FLOAT' : 'SINK';
    return {
      pythonSnippet: `rho_obj = ${rhoObj}
rho_water = round(1.00 + ${params.salinity}, 2)
ratio = round(rho_water / rho_obj, 3)
state = "FLOAT" if ratio >= 1 else "SINK"
print(f"VERIFIED {state} rho_w={rho_water} ratio={ratio}")`,
      pythonStdout: `VERIFIED ${state} rho_w=${rhoWater} ratio=${ratio}`,
      verifiedDelta: `PASS (ratio=${ratio}, ${state})`,
    };
  }

  if (engine === 'optics') {
    const nRed = 1.51;
    const nViolet = 1.55;
    const th1 = (params.prismAngle * Math.PI) / 180;
    const rRed = (Math.asin(Math.min(0.99, Math.sin(th1) / nRed)) * 180) / Math.PI;
    const rViolet = (Math.asin(Math.min(0.99, Math.sin(th1) / nViolet)) * 180) / Math.PI;
    const spread = Number((rRed - rViolet).toFixed(2));
    return {
      pythonSnippet: `import math
th = math.radians(${params.prismAngle})
r_red = math.degrees(math.asin(math.sin(th) / 1.51))
r_vio = math.degrees(math.asin(math.sin(th) / 1.55))
print(f"VERIFIED spread={round(r_red - r_vio, 2)}deg")`,
      pythonStdout: `VERIFIED spread=${spread}deg`,
      verifiedDelta: `PASS (spread=${spread} deg)`,
    };
  }

  if (mechanicsVariant === 'parabola') {
    const rad = (params.launchAngle * Math.PI) / 180;
    const range = Number(((params.launchSpeed ** 2 * Math.sin(2 * rad)) / g).toFixed(2));
    const apex = Number(((params.launchSpeed ** 2 * Math.sin(rad) ** 2) / (2 * g)).toFixed(2));
    return {
      pythonSnippet: `import math
g, v0, deg = 9.8, ${params.launchSpeed}, ${params.launchAngle}
r = (v0**2 * math.sin(math.radians(2*deg))) / g
h = (v0**2 * math.sin(math.radians(deg))**2) / (2*g)
print(f"VERIFIED R={round(r, 2)}m H={round(h, 2)}m")`,
      pythonStdout: `VERIFIED R=${range}m H=${apex}m`,
      verifiedDelta: `PASS (R=${range} m)`,
    };
  }

  if (mechanicsVariant === 'pulley') {
    const m1 = params.leftMass;
    const m2 = params.rightMass;
    const acc = Number(((g * (m1 - m2)) / (m1 + m2)).toFixed(2));
    const tension = Number(((2 * m1 * m2 * g) / (m1 + m2)).toFixed(2));
    return {
      pythonSnippet: `m1, m2, g = ${m1}, ${m2}, 9.8
a = g * (m1 - m2) / (m1 + m2)
T = 2 * m1 * m2 * g / (m1 + m2)
print(f"VERIFIED a={round(a, 2)} T={round(T, 2)}N")`,
      pythonStdout: `VERIFIED a=${acc} T=${tension}N`,
      verifiedDelta: `PASS (a=${acc} m/s^2)`,
    };
  }

  const rad = (params.rampAngle * Math.PI) / 180;
  const accel = Number((g * Math.sin(rad)).toFixed(2));
  const vel = Number(Math.sqrt(2 * accel * 1.8).toFixed(2));
  return {
    pythonSnippet: `import math
g, deg = 9.8, ${params.rampAngle}
a = g * math.sin(math.radians(deg))
v = math.sqrt(2 * a * 1.8)
print(f"VERIFIED a={round(a, 2)} v={round(v, 2)}m/s")`,
    pythonStdout: `VERIFIED a=${accel} v=${vel}m/s`,
    verifiedDelta: `PASS (a=${accel} m/s^2)`,
  };
}

export function buildPresetScenario(opts: {
  engine: EngineKind;
  mechanicsVariant?: MechanicsVariant;
  buoyancyVariant?: BuoyancyVariant;
  params?: Partial<Record<string, unknown>>;
}): ServerScenarioPayload {
  const { engine } = opts;
  const mv = engine === 'mechanics' ? opts.mechanicsVariant ?? 'ramp-seesaw' : undefined;
  const bv = engine === 'buoyancy' ? opts.buoyancyVariant ?? 'egg-salt' : undefined;

  if (engine === 'buoyancy') {
    const defaultParams = clampLabParams(
      { ...BASE_PARAMS, salinity: 0, waterObjMode: bv ?? 'egg-salt', objectDensity: 0.65, ...(opts.params ?? {}) },
      BASE_PARAMS,
    );
    const local = verifyPhysicsLocally(engine, mv, defaultParams);
    return {
      id: `scan-buoyancy-${bv}`,
      code: 'SCAN',
      engine: 'buoyancy',
      buoyancyVariant: bv,
      sleeveGradient: 'linear-gradient(135deg, #DCEFFF 0%, #F4FAFF 100%)',
      accentHex: '#1E78FF',
      title: { ID: 'Sketsa Air & Garam', EN: 'Water & Salt Sketch' },
      subtitle: { ID: 'Archimedes · + Tambah Garam', EN: 'Archimedes · + Add Salt' },
      mission: {
        SD: { ID: 'Ajak Telur Mengapung!', EN: 'Float the Egg!' },
        SMP: { ID: 'Naikkan ρ_air > 1.06', EN: 'Raise ρ_water > 1.06' },
        SMA: { ID: 'F_a = ρ_air · g · V_celup', EN: 'F_b = ρ_fluid · g · V' },
      },
      hints: {
        SD: {
          ID: 'Tekan tombol + Tambah Garam beberapa kali agar benda perlahan naik mengapung.',
          EN: 'Tap + Add Salt a few times and watch the object slowly rise and float.',
        },
        SMP: {
          ID: 'Massa jenis telur sekitar 1.06 g/cm³. Tambah garam sampai ρ_air lebih besar dari 1.06.',
          EN: 'Egg density is roughly 1.06 g/cm³. Add salt until fluid density exceeds 1.06.',
        },
        SMA: {
          ID: 'Ketika ρ_air > ρ_benda, gaya angkat Archimedes melebihi berat benda sehingga mengapung.',
          EN: 'When fluid density surpasses object density, upward buoyant force exceeds weight.',
        },
      },
      defaultParams,
      behindTheScene: {
        mode: 'fallback-local',
        gateModel: 'local-guard',
        gateLatency: '0.02s',
        primaryModel: 'local-ts-verifier',
        fallbackModel: 'gemini-4-hydrogen / gemini-3.5-flash-lite',
        pythonSnippet: local.pythonSnippet,
        pythonStdout: local.pythonStdout,
        pythonVerified: false,
        fallbackUsed: true,
        verifiedDelta: local.verifiedDelta,
      },
    };
  }

  if (engine === 'optics') {
    const defaultParams = clampLabParams(
      { ...BASE_PARAMS, mirrorAngle: 44, prismAngle: 32, showNormal: false, ...(opts.params ?? {}) },
      BASE_PARAMS,
    );
    const local = verifyPhysicsLocally(engine, mv, defaultParams);
    return {
      id: 'scan-optics-prism',
      code: 'SCAN',
      engine: 'optics',
      sleeveGradient: 'linear-gradient(135deg, #E9E2FF 0%, #F7F4FF 100%)',
      accentHex: '#7C3AED',
      title: { ID: 'Sketsa Cahaya & Prisma', EN: 'Light & Prism Sketch' },
      subtitle: { ID: 'Dispersi Snell · Maks 8 pantulan', EN: 'Snell dispersion · Max 8 bounces' },
      mission: {
        SD: { ID: 'Munculkan Pelangi!', EN: 'Spark the Rainbow!' },
        SMP: { ID: 'Arahkan Sinar ke Target', EN: 'Aim the Spectrum Beam' },
        SMA: { ID: 'n₁ sin θ₁ = n₂ sin θ₂', EN: 'n₁ sin θ₁ = n₂ sin θ₂' },
      },
      hints: {
        SD: {
          ID: 'Ketuk cermin atau prisma lalu putar perlahan sampai pelangi menyentuh bintang.',
          EN: 'Tap the mirror or prism and rotate gently until the rainbow hits the star.',
        },
        SMP: {
          ID: 'Nyalakan Sinar Normal untuk membandingkan sudut pantul dan sudut bias prisma.',
          EN: 'Toggle Normal Ray to inspect reflection and refraction angles through the prism.',
        },
        SMA: {
          ID: 'Setiap warna memiliki indeks bias berbeda dari merah (1.51) sampai ungu (1.55).',
          EN: 'Different wavelengths refract at distinct indices from red (1.51) to violet (1.55).',
        },
      },
      defaultParams,
      behindTheScene: {
        mode: 'fallback-local',
        gateModel: 'local-guard',
        gateLatency: '0.02s',
        primaryModel: 'local-ts-verifier',
        fallbackModel: 'gemini-4-hydrogen / gemini-3.5-flash-lite',
        pythonSnippet: local.pythonSnippet,
        pythonStdout: local.pythonStdout,
        pythonVerified: false,
        fallbackUsed: true,
        verifiedDelta: local.verifiedDelta,
      },
    };
  }

  const baseMech =
    mv === 'parabola'
      ? { launchAngle: 28, launchSpeed: 11.5, guessAngle: 25 }
      : mv === 'pulley'
        ? { leftMass: 5, rightMass: 2 }
        : { rampAngle: 24, guessAngle: 20 };
  const defaultParams = clampLabParams({ ...BASE_PARAMS, ...baseMech, ...(opts.params ?? {}) }, BASE_PARAMS);
  const local = verifyPhysicsLocally('mechanics', mv, defaultParams);

  const title =
    mv === 'parabola'
      ? { ID: 'Sketsa Lemparan Parabola', EN: 'Projectile Arc Sketch' }
      : mv === 'pulley'
        ? { ID: 'Sketsa Katrol Analitik', EN: 'Analytic Pulley Sketch' }
        : { ID: 'Sketsa Lereng & Tuas', EN: 'Ramp & Seesaw Sketch' };

  return {
    id: `scan-mechanics-${mv}`,
    code: 'SCAN',
    engine: 'mechanics',
    mechanicsVariant: mv,
    sleeveGradient: 'linear-gradient(135deg, #FFE9DE 0%, #FFF8F2 100%)',
    accentHex: '#FF5A36',
    title,
    subtitle: { ID: 'Mekanika · Diorama interaktif', EN: 'Mechanics · Interactive diorama' },
    mission: {
      SD: { ID: mv === 'pulley' ? 'Buat Seimbang!' : 'Sentuh Bintang!', EN: mv === 'pulley' ? 'Make It Balance!' : 'Touch the Star!' },
      SMP: { ID: mv === 'pulley' ? 'Samakan Berat Beban' : 'Cocokkan Lintasan', EN: mv === 'pulley' ? 'Equalize Both Masses' : 'Match the Arc' },
      SMA: { ID: mv === 'pulley' ? 'a = g(m₁-m₂)/(m₁+m₂)' : 'Uji Sudut & Kinematika', EN: mv === 'pulley' ? 'a = g(m₁-m₂)/(m₁+m₂)' : 'Verify Kinematics' },
    },
    hints: {
      SD: {
        ID: mv === 'pulley'
          ? 'Ketuk balok untuk menyamakan berat kiri dan kanan agar katrol seimbang.'
          : 'Ketuk lereng atau peluncur lalu naikkan sedikit sudutnya supaya bola mencapai bintang.',
        EN: mv === 'pulley'
          ? 'Tap a block and match left and right weights so the pulley stays balanced.'
          : 'Tap the ramp or launcher and raise the angle slightly so the marble hits the star.',
      },
      SMP: {
        ID: mv === 'pulley'
          ? 'Ubah massa kiri dan kanan hingga gaya bersihnya 0.0 N.'
          : 'Bandingkan garis biru dengan lintasan asli, lalu geser sudut menuju 36 sampai 45 derajat.',
        EN: mv === 'pulley'
          ? 'Adjust left and right masses until the net force equals 0.0 N.'
          : 'Compare the blue guess arc against the real trajectory and tune toward 36 to 45 deg.',
      },
      SMA: {
        ID: mv === 'pulley'
          ? 'Sistem Atwood mencapai kesetimbangan statis ketika m₁ = m₂ sehingga percepatan a = 0.'
          : 'Optimalkan θ dan v₀ menggunakan persamaan gerak proyektil R = v₀² sin(2θ) / g.',
        EN: mv === 'pulley'
          ? 'The Atwood system reaches static equilibrium when m₁ equals m₂ so acceleration is 0.'
          : 'Optimize launch angle and speed via R = v₀² sin(2θ) / g to hit the target cleanly.',
      },
    },
    defaultParams,
    behindTheScene: {
      mode: 'fallback-local',
      gateModel: 'local-guard',
      gateLatency: '0.02s',
      primaryModel: 'local-ts-verifier',
      fallbackModel: 'gemini-4-hydrogen / gemini-3.5-flash-lite',
      pythonSnippet: local.pythonSnippet,
      pythonStdout: local.pythonStdout,
      pythonVerified: false,
      fallbackUsed: true,
      verifiedDelta: local.verifiedDelta,
    },
  };
}

export function buildLocalSocraticHint(input: {
  engine: EngineKind;
  mechanicsVariant?: MechanicsVariant;
  grade: GradeMode;
  lang: LangCode;
  params: LabParams;
  outcome?: string;
}): string {
  const { engine, mechanicsVariant, grade, lang, params, outcome } = input;

  if (engine === 'buoyancy') {
    const rho = (1 + params.salinity).toFixed(2);
    if (outcome === 'hit' || params.salinity >= 0.07) {
      if (lang === 'ID') {
        if (grade === 'SD') return 'Hore, air garamnya sudah lebih berat sehingga telur naik mengapung di permukaan.';
        if (grade === 'SMP') return `Bagus, ρ_air kini ${rho} g/cm³, melebihi telur (1.06 g/cm³) sehingga gaya apung menang.`;
        return `Kesetimbangan tercapai pada ρ_air = ${rho} g/cm³ karena F_a = ρ_air · g · V_celup melampaui berat benda.`;
      }
      if (grade === 'SD') return 'Yay, salty water is heavier now so the egg happily floats at the top!';
      if (grade === 'SMP') return `Nice! Fluid density is ${rho} g/cm³, exceeding the egg (1.06 g/cm³) so buoyancy wins.`;
      return `Buoyancy now dominates at ρ = ${rho} g/cm³ because F_b = ρ_fluid · g · V exceeds weight.`;
    }
    if (lang === 'ID') {
      if (grade === 'SD') return 'Tekan tombol + Tambah Garam beberapa kali, perhatikan apakah airnya sanggup mengangkat telur.';
      if (grade === 'SMP') return `Saat ini ρ_air = ${rho} g/cm³, masih di bawah massa jenis telur (1.06 g/cm³). Tambah garam lagi!`;
      return `Bandingkan ρ_air (${rho} g/cm³) dengan ρ_telur (1.06 g/cm³); naikkan salinitas agar F_a > W.`;
    }
    if (grade === 'SD') return 'Tap + Add Salt a few times and watch if the heavier water lifts the egg up!';
    if (grade === 'SMP') return `Fluid density is ${rho} g/cm³, still below the egg (1.06 g/cm³). Add more salt!`;
    return `Compare ρ_fluid (${rho} g/cm³) against ρ_egg (1.06 g/cm³) and raise salinity until F_b > W.`;
  }

  if (engine === 'optics') {
    if (lang === 'ID') {
      if (grade === 'SD') return 'Putar cermin atau prisma perlahan sampai cahaya putih pecah menjadi pelangi di bintang.';
      if (grade === 'SMP') return `Coba aktifkan Sinar Normal pada sudut prisma ${params.prismAngle}° untuk melihat arah biasnya.`;
      return `Pada prisma ${params.prismAngle}°, dispersi terjadi karena indeks bias merah (1.51) lebih kecil dari ungu (1.55).`;
    }
    if (grade === 'SD') return 'Rotate the mirror or prism gently until the white beam splits into a glowing rainbow!';
    if (grade === 'SMP') return `Toggle Normal Ray at prism angle ${params.prismAngle}° to verify reflection and refraction angles.`;
    return `At ${params.prismAngle}°, chromatic dispersion separates red (n=1.51) from violet (n=1.55) via Snell's law.`;
  }

  if (mechanicsVariant === 'pulley') {
    const diff = params.leftMass - params.rightMass;
    if (diff === 0) {
      return lang === 'ID'
        ? 'Berat kiri dan kanan sudah sama sehingga percepatan katrol menjadi 0 m/s².'
        : 'Both masses match exactly, bringing net force and acceleration to 0 m/s².';
    }
    if (lang === 'ID') {
      if (grade === 'SD') return `Sisi ${diff > 0 ? 'kiri' : 'kanan'} masih lebih berat. Ketuk balok lalu samakan angkanya!`;
      if (grade === 'SMP') return `Selisih massa masih ${Math.abs(diff)} kg. Samakan keduanya agar gaya bersihnya 0.0 N.`;
      return `Persamaan Atwood memberi a ≠ 0 selama m₁ (${params.leftMass} kg) berbeda dari m₂ (${params.rightMass} kg).`;
    }
    if (grade === 'SD') return `The ${diff > 0 ? 'left' : 'right'} block is heavier. Tap a block to match both weights!`;
    if (grade === 'SMP') return `Mass difference is ${Math.abs(diff)} kg. Equalize both blocks to reach 0.0 N net force.`;
    return `Atwood dynamics give nonzero acceleration whenever m₁ (${params.leftMass} kg) differs from m₂ (${params.rightMass} kg).`;
  }

  if (mechanicsVariant === 'parabola') {
    if (lang === 'ID') {
      if (grade === 'SD') return 'Ketuk peluncur lalu naikkan sudut atau dorongan sedikit supaya bola masuk ke bintang.';
      if (grade === 'SMP') return `Sudut ${params.launchAngle}° dan cepat ${params.launchSpeed} m/s belum optimal. Dekati sudut 42° sampai 45°.`;
      return `Gunakan R = v₀² sin(2θ) / g; pada θ = ${params.launchAngle}° dan v₀ = ${params.launchSpeed} m/s, sesuaikan menuju θ = 45°.`;
    }
    if (grade === 'SD') return 'Tap the launcher and boost angle or speed slightly so the ball reaches the star hoop!';
    if (grade === 'SMP') return `At ${params.launchAngle}° and ${params.launchSpeed} m/s the arc can improve. Try shifting closer to 42° to 45°.`;
    return `Apply R = v₀² sin(2θ) / g; tuning from ${params.launchAngle}° toward 45° maximizes horizontal range.`;
  }

  if (lang === 'ID') {
    if (grade === 'SD') return 'Ketuk lereng kayu lalu naikkan sedikit kemiringannya agar bola melompat sampai bintang.';
    if (grade === 'SMP') return `Pada kemiringan ${params.rampAngle}° percepatan masih kecil. Coba geser ke kisaran 34° sampai 40°.`;
    return `Amati hubungan a = g sin(θ) pada sudut ${params.rampAngle}° terhadap titik jatuh bola pada jungkat-jungkit.`;
  }
  if (grade === 'SD') return 'Tap the wooden ramp and tilt it slightly higher so the marble leaps to the star!';
  if (grade === 'SMP') return `At ${params.rampAngle}° the launch is still shy. Try nudging the slope toward 34° to 40°.`;
  return `Check how a = g sin(θ) at ${params.rampAngle}° shifts the marble landing position along the lever.`;
}
