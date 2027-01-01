import { SampleScenario } from '../types/simulation';

const BASE_DEFAULT = {
  rampAngle: 24,
  launchAngle: 28,
  launchSpeed: 11.5,
  guessAngle: 24,
  leftMass: 5,
  rightMass: 2,
  salinity: 0,
  objectDensity: 0.65,
  waterObjMode: 'egg-salt' as const,
  mirrorAngle: 36,
  prismAngle: 30,
  showNormal: false,
};

export const SAMPLES: SampleScenario[] = [
  {
    id: '01-ramp-seesaw',
    code: '#01',
    engine: 'mechanics',
    mechanicsVariant: 'ramp-seesaw',
    paperImage: './art/sample-ramp-paper.webp',
    thumbImage: './art/thumb-ramp.webp',
    sleeveGradient: 'linear-gradient(135deg, #FFE9DE 0%, #FFF8F2 100%)',
    accentHex: '#FF5A36',
    title: { ID: 'Lereng & Tuas', EN: 'Ramp & Seesaw' },
    subtitle: { ID: 'Mekanika · Bola & bintang', EN: 'Mechanics · Marble & star' },
    mission: {
      SD: { ID: 'Sentuh Bintang!', EN: 'Touch the Star!' },
      SMP: { ID: 'Cocokkan Lintasan', EN: 'Match the Arc' },
      SMA: { ID: 'Uji Proyektil & Sudut', EN: 'Verify Launch Angle' },
    },
    hints: {
      SD: {
        ID: 'Coba ketuk lereng kayu lalu naikkan sedikit agar bola melompat sampai bintang!',
        EN: 'Tap the wooden ramp and tilt it slightly higher so the marble reaches the star!',
      },
      SMP: {
        ID: 'Sudut 24° masih kurang jauh. Naikkan sudut lereng ke kisaran 34°-40° lalu tekan Jalan.',
        EN: 'At 24° the arc falls short. Raise the ramp angle toward 34°-40° and press Run.',
      },
      SMA: {
        ID: 'Bandingkan garis biru Your Guess dengan trajektori emas. Optimalkan θ pada v = g·sin(θ)·t.',
        EN: 'Compare the blue Your Guess arc against real kinematics. Tune θ to hit the seesaw tip.',
      },
    },
    defaultParams: { ...BASE_DEFAULT, rampAngle: 24, guessAngle: 20 },
    behindTheScene: {
      gateLatency: '0.62s (simulated)',
      primaryModel: 'gemini-helium (low thinking)',
      fallbackModel: 'gemini-4-hydrogen / 3.5-flash-lite',
      verifiedDelta: 'PASS (Δ = 0.01 m)',
      pythonSnippet: `import math
g = 9.8
theta = math.radians(36)
a = g * math.sin(theta)       # 5.76 m/s^2
v = math.sqrt(2 * a * 1.8)    # 4.55 m/s
t_flight = (2 * v * math.sin(theta*0.5)) / g
print(round(a, 2), round(v, 2))`,
    },
  },
  {
    id: '02-parabola-guess',
    code: '#02',
    engine: 'mechanics',
    mechanicsVariant: 'parabola',
    paperImage: './art/sample-ramp-paper.webp',
    thumbImage: './art/thumb-arc.webp',
    sleeveGradient: 'linear-gradient(135deg, #FFF3D6 0%, #FFFBF2 100%)',
    accentHex: '#F59E0B',
    title: { ID: 'Lemparan Parabola', EN: 'Projectile Arc' },
    subtitle: { ID: 'Mekanika · Garis Your Guess', EN: 'Mechanics · Your Guess arc' },
    mission: {
      SD: { ID: 'Lempar Ke Bintang!', EN: 'Hit the Star Hoop!' },
      SMP: { ID: 'Capai Jarak 18 m', EN: 'Reach 18 m Range' },
      SMA: { ID: 'R = v₀² sin(2θ) / g', EN: 'R = v₀² sin(2θ) / g' },
    },
    hints: {
      SD: {
        ID: 'Ketuk peluncur lalu naikkan dorongan atau sudut supaya bolanya masuk ke ring bintang!',
        EN: 'Tap the launcher and boost speed or angle so the ball sails right into the star ring!',
      },
      SMP: {
        ID: 'Pada 28° dan 11.5 m/s bola jatuh pendek. Coba sudut sekitar 42° dan kecepatan 13.5 m/s.',
        EN: 'At 28° and 11.5 m/s it lands short. Try roughly 42° and 13.5 m/s.',
      },
      SMA: {
        ID: 'Jarak maksimum tercapai di θ = 45°. Gunakan R = v₀² sin(2θ)/g untuk mengenai target x = 18 m.',
        EN: 'Maximum range occurs at θ = 45°. Use R = v₀² sin(2θ)/g to land at x = 18 m.',
      },
    },
    defaultParams: { ...BASE_DEFAULT, launchAngle: 28, launchSpeed: 11.5, guessAngle: 25 },
    behindTheScene: {
      gateLatency: '0.58s (simulated)',
      primaryModel: 'gemini-helium (low thinking)',
      fallbackModel: 'gemini-4-hydrogen / 3.5-flash-lite',
      verifiedDelta: 'PASS (Δ = 0.02 m)',
      pythonSnippet: `import math
g, v0, deg = 9.8, 13.5, 42
r = (v0**2 * math.sin(math.radians(2*deg))) / g
h = (v0**2 * math.sin(math.radians(deg))**2) / (2*g)
print(round(r, 2), round(h, 2))`,
    },
  },
  {
    id: '03-pulley-analytic',
    code: '#03',
    engine: 'mechanics',
    mechanicsVariant: 'pulley',
    paperImage: './art/sample-ramp-paper.webp',
    thumbImage: './art/thumb-pulley.webp',
    sleeveGradient: 'linear-gradient(135deg, #E2F7EC 0%, #F5FCF9 100%)',
    accentHex: '#10B981',
    title: { ID: 'Katrol Analitik', EN: 'Analytic Pulley' },
    subtitle: { ID: 'Mekanika · Stabil bebas getar', EN: 'Mechanics · Zero-jitter solver' },
    mission: {
      SD: { ID: 'Buat Seimbang!', EN: 'Make It Balance!' },
      SMP: { ID: 'Samakan Berat Kiri & Kanan', EN: 'Equalize Both Masses' },
      SMA: { ID: 'T = 2m₁m₂g / (m₁+m₂)', EN: 'a = g(m₁-m₂) / (m₁+m₂)' },
    },
    hints: {
      SD: {
        ID: 'Beban kiri terlalu berat! Ketuk balok atau pakai slider untuk menyamakan beratnya.',
        EN: 'The left block is too heavy! Tap a block and match both weights to balance it.',
      },
      SMP: {
        ID: 'Gaya bersih masih 29.4 N ke kiri. Ubah kedua massa hingga sama (misal 5 kg dan 5 kg).',
        EN: 'Net force is still 29.4 N left. Set both masses equal (e.g. 5 kg and 5 kg).',
      },
      SMA: {
        ID: 'Persamaan Atwood memberi a = 0 saat m₁ = m₂ sehingga sistem mencapai kesetimbangan statis.',
        EN: 'Atwood equation yields a = 0 when m₁ = m₂, giving exact static equilibrium.',
      },
    },
    defaultParams: { ...BASE_DEFAULT, leftMass: 5, rightMass: 2 },
    behindTheScene: {
      gateLatency: '0.54s (simulated)',
      primaryModel: 'gemini-helium (low thinking)',
      fallbackModel: 'gemini-4-hydrogen / 3.5-flash-lite',
      verifiedDelta: 'PASS (Δ = 0.00 N)',
      pythonSnippet: `m1, m2, g = 5.0, 2.0, 9.8
a = g * (m1 - m2) / (m1 + m2)     # 4.20 m/s^2
T = 2 * m1 * m2 * g / (m1 + m2)   # 28.0 N
print(round(a, 2), round(T, 2))`,
    },
  },
  {
    id: '04-egg-saltwater',
    code: '#04',
    engine: 'buoyancy',
    buoyancyVariant: 'egg-salt',
    paperImage: './art/sample-egg-paper.webp',
    thumbImage: './art/thumb-egg.webp',
    sleeveGradient: 'linear-gradient(135deg, #DCEFFF 0%, #F4FAFF 100%)',
    accentHex: '#1E78FF',
    title: { ID: 'Telur & Air Garam', EN: 'Egg & Salt Water' },
    subtitle: { ID: 'Archimedes · + Tambah Garam', EN: 'Archimedes · + Add Salt' },
    mission: {
      SD: { ID: 'Ajak Telur Mengapung!', EN: 'Float the Egg!' },
      SMP: { ID: 'Naikkan ρ_air > 1.06', EN: 'Raise ρ_water > 1.06' },
      SMA: { ID: 'F_a = ρ_air · g · V_celup', EN: 'F_b = ρ_fluid · g · V' },
    },
    hints: {
      SD: {
        ID: 'Tekan tombol + Tambah Garam beberapa kali dan lihat telurnya perlahan naik!',
        EN: 'Tap + Add Salt a few times and watch the egg gently float up!',
      },
      SMP: {
        ID: 'Massa jenis telur ~1.06 g/cm³. Tambah garam hingga ρ_air melebihi angka tersebut.',
        EN: 'The egg density is ~1.06 g/cm³. Add salt until ρ_water exceeds it.',
      },
      SMA: {
        ID: 'Saat ρ_air > ρ_telur (1.06 g/cm³), gaya angkat Archimedes melampaui berat benda.',
        EN: 'Once ρ_water > ρ_egg (1.06 g/cm³), buoyant force surpasses gravitational weight.',
      },
    },
    defaultParams: { ...BASE_DEFAULT, salinity: 0, waterObjMode: 'egg-salt', objectDensity: 0.65 },
    behindTheScene: {
      gateLatency: '0.49s (simulated)',
      primaryModel: 'gemini-helium (low thinking)',
      fallbackModel: 'gemini-4-hydrogen / 3.5-flash-lite',
      verifiedDelta: 'PASS (Δ = 0.004 g/cm³)',
      pythonSnippet: `rho_egg = 1.06   # g/cm^3
rho_water = 1.00 + 0.12  # +3 salt scoops
buoyant_ratio = rho_water / rho_egg
state = "FLOAT" if buoyant_ratio > 1 else "SINK"
print(state, round(buoyant_ratio, 3))`,
    },
  },
  {
    id: '05-optics-prism',
    code: '#05',
    engine: 'optics',
    paperImage: './art/sample-ramp-paper.webp',
    thumbImage: './art/thumb-optics.webp',
    sleeveGradient: 'linear-gradient(135deg, #E9E2FF 0%, #F7F4FF 100%)',
    accentHex: '#7C3AED',
    title: { ID: 'Cermin & Prisma Pelangi', EN: 'Mirror & Rainbow Prism' },
    subtitle: { ID: 'Dispersi Snell · Maks 8 pantulan', EN: 'Snell dispersion · Max 8 bounces' },
    mission: {
      SD: { ID: 'Munculkan Pelangi!', EN: 'Spark the Rainbow!' },
      SMP: { ID: 'Arahkan Sinar ke Target', EN: 'Aim the Spectrum Beam' },
      SMA: { ID: 'n₁ sin θ₁ = n₂ sin θ₂', EN: 'n₁ sin θ₁ = n₂ sin θ₂' },
    },
    hints: {
      SD: {
        ID: 'Ketuk cermin atau prisma lalu putar pelan sampai cahaya pelanginya mengenai bintang!',
        EN: 'Tap the mirror or prism and rotate it gently until the rainbow hits the star!',
      },
      SMP: {
        ID: 'Aktifkan Sinar Normal untuk melihat sudut pantul θᵢ = θᵣ dan biasan prisma.',
        EN: 'Toggle Normal Ray to inspect θᵢ = θᵣ reflection and prism refraction.',
      },
      SMA: {
        ID: 'Dispersi chromatic memisahkan indeks bias n(λ) dari merah (1.51) ke ungu (1.55).',
        EN: 'Chromatic dispersion splits refractive index n(λ) from red (1.51) to violet (1.55).',
      },
    },
    defaultParams: { ...BASE_DEFAULT, mirrorAngle: 44, prismAngle: 32, showNormal: false },
    behindTheScene: {
      gateLatency: '0.67s (simulated)',
      primaryModel: 'gemini-helium (low thinking)',
      fallbackModel: 'gemini-4-hydrogen / 3.5-flash-lite',
      verifiedDelta: 'PASS (Δ = 0.05°)',
      pythonSnippet: `import math
n_air, n_red, n_violet = 1.0, 1.51, 1.55
th1 = math.radians(42)
r_red = math.degrees(math.asin(n_air*math.sin(th1)/n_red))
r_vio = math.degrees(math.asin(n_air*math.sin(th1)/n_violet))
print(round(r_red - r_vio, 2))  # dispersion spread`,
    },
  },
];

export function getSampleById(id: string): SampleScenario {
  return SAMPLES.find((s) => s.id === id) ?? SAMPLES[0];
}
