/** Options for the 3D build configurator. The build lives in the URL so it can be shared. */
export interface ConfigOption { id: string; label: string; color: string }

export const configOptions = {
  paint: [
    { id: 'red', label: 'Racing Red', color: '#a3121a' },
    { id: 'obsidian', label: 'Obsidian Black', color: '#0e0f11' },
    { id: 'chalk', label: 'Chalk White', color: '#e3e0d8' },
    { id: 'silver', label: 'Silver Metallic', color: '#9da1a7' },
    { id: 'gunmetal', label: 'Gunmetal Gray', color: '#40444b' },
    { id: 'bronze', label: 'Carbon Bronze', color: '#8a6a3d' },
    { id: 'yellow', label: 'Giallo Yellow', color: '#e2b007' },
    { id: 'orange', label: 'Arancio Orange', color: '#d2560f' },
    { id: 'blue', label: 'Deep Blue', color: '#16284a' },
    { id: 'green', label: 'Forest Green', color: '#1d3a2a' },
  ],
  // Clearcoat and flake settings for each are in paintFinishes.
  coat: [
    { id: 'metallic', label: 'Metallic', color: 'linear-gradient(135deg,#f2f2f0,#55585c 60%,#c9cbcf)' },
    { id: 'gloss', label: 'Solid gloss', color: 'linear-gradient(160deg,#ffffff 0 18%,#6c6f74 19%)' },
    { id: 'satin', label: 'Satin', color: 'linear-gradient(135deg,#a6a9ad,#6d7075)' },
    { id: 'matte', label: 'Matte', color: '#6d7075' },
  ],
  carbon: [
    { id: 'carbon', label: 'Exposed carbon fiber', color: '#1d1f22' },
    { id: 'black', label: 'Gloss black', color: '#0b0b0c' },
    { id: 'body', label: 'Body color', color: 'body' },
  ],
  wheels: [
    { id: 'silver', label: 'Silver', color: '#c2c5ca' },
    { id: 'black', label: 'Satin Black', color: '#1a1a1c' },
    { id: 'gunmetal', label: 'Gunmetal', color: '#4a4d52' },
    { id: 'bronze', label: 'Bronze', color: '#8a6a3d' },
    { id: 'gold', label: 'Gold', color: '#b8923a' },
  ],
  finish: [
    { id: 'polished', label: 'Polished', color: 'linear-gradient(135deg,#f2f2f0,#6a6d72)' },
    { id: 'satin', label: 'Satin', color: 'linear-gradient(135deg,#b6b8bc,#7c7f84)' },
    { id: 'matte', label: 'Matte', color: '#8a8c90' },
  ],
  calipers: [
    { id: 'yellow', label: 'Yellow', color: '#e2b007' },
    { id: 'red', label: 'Red', color: '#b3141c' },
    { id: 'black', label: 'Black', color: '#141416' },
    { id: 'bronze', label: 'Bronze', color: '#8a6a3d' },
    { id: 'blue', label: 'Blue', color: '#1f4fa0' },
  ],
  interior: [
    { id: 'black', label: 'Black Leather', color: '#1b1b1c' },
    { id: 'tan', label: 'Cognac Leather', color: '#7a4a24' },
    { id: 'red', label: 'Red Leather', color: '#7d1515' },
    { id: 'cream', label: 'Cream Leather', color: '#d4c4a2' },
  ],
} satisfies Record<string, ConfigOption[]>

export type PaintId = (typeof configOptions.paint)[number]['id']
/** The owner's paint chip files are named with plain color words; this maps each paint id to its chip (see paintChip). */
export const paintChipNames: Record<PaintId, string> = { red: 'red', obsidian: 'black', chalk: 'white', silver: 'silver', gunmetal: 'gray', bronze: 'bronze', yellow: 'yellow', orange: 'orange', blue: 'blue', green: 'green' }

/** Paint finishes: metallic has flakes under the clearcoat, solid gloss a deep lacquer, satin and matte a diffused top layer. */
export const paintFinishes = {
  metallic: { metalness: 0.45, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.02, flakes: 1 },
  gloss: { metalness: 0.05, roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.015, flakes: 0 },
  satin: { metalness: 0.3, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.38, flakes: 0.35 },
  matte: { metalness: 0.15, roughness: 0.72, clearcoat: 0, clearcoatRoughness: 1, flakes: 0 },
}

export type ConfigGroup = keyof typeof configOptions
export type Build = Record<ConfigGroup, ConfigOption>
export const configGroups = Object.keys(configOptions) as ConfigGroup[]

export const groupTitles: Record<ConfigGroup, string> = {
  paint: 'Exterior color',
  coat: 'Paint finish',
  carbon: 'Carbon-fiber parts',
  wheels: 'Wheel color',
  finish: 'Wheel finish',
  calipers: 'Brake calipers',
  interior: 'Interior leather',
}

/** Configurator steps: each shows one or more option groups. */
export const configSteps = [
  { id: 'exterior', label: 'Exterior', groups: ['paint', 'coat', 'carbon'] },
  { id: 'wheels', label: 'Wheels', groups: ['wheels', 'finish', 'calipers'] },
  { id: 'interior', label: 'Interior', groups: ['interior'] },
] as const satisfies readonly { id: string; label: string; groups: readonly ConfigGroup[] }[]
export type ConfigStep = (typeof configSteps)[number]['id']

/** Reads a build from URL params; unknown or missing values fall back to the first option. */
export function parseBuild(params: URLSearchParams): Build {
  const pick = (g: ConfigGroup) => configOptions[g].find((o) => o.id === params.get(g)) ?? configOptions[g][0]
  return Object.fromEntries(configGroups.map((g) => [g, pick(g)])) as Build
}

export function describeBuild(b: Build): string {
  return `${b.paint.label} ${b.coat.label.toLowerCase()} paint, ${b.carbon.label.toLowerCase()} trim, ${b.finish.label.toLowerCase()} ${b.wheels.label} wheels, ${b.calipers.label.toLowerCase()} calipers, ${b.interior.label} interior`
}

type Vec3 = readonly [number, number, number]

/** Camera presets in meters. The car points towards -z. */
export const cameraViews = {
  front: { pos: [4.6, 1.6, -5.9], target: [0, 0.5, 0] },
  side: { pos: [7.4, 1.2, 0], target: [0, 0.5, 0] },
  rear: { pos: [-4.6, 1.8, 5.9], target: [0, 0.5, 0] },
  nose: { pos: [0, 1.05, -8.2], target: [0, 0.55, 0] },
  tail: { pos: [0, 1.25, 8.2], target: [0, 0.55, 0] },
  wheel: { pos: [2.6, 0.7, -2.6], target: [0.8, 0.35, -1.25] },
  top: { pos: [0.01, 7.5, 0.01], target: [0, 0, 0] },
  interior: { pos: [1.15, 2.05, 1.05], target: [-0.05, 0.55, -0.45] },
} satisfies Record<string, { pos: Vec3; target: Vec3 }>
export type CameraView = keyof typeof cameraViews

/**
 * The studio car's moving parts (cut out of the model in components/carRig.ts). The bonnet is the front lid over the
 * luggage space: the engine sits behind the seats, and the model has neither an engine nor a separate rear lid.
 */
export const carParts = {
  doors: { label: 'Doors' },
  bonnet: { label: 'Bonnet' },
} satisfies Record<string, { label: string }>
export type CarPart = keyof typeof carParts
/** Lights and parts as the visitor left them: lights on, everything closed. Not part of the build. */
export interface CarState { headlights: boolean; doors: boolean; bonnet: boolean }
export const carStateDefault: CarState = { headlights: false, doors: false, bonnet: false }

/** Which camera view best shows each step. */
export const stepViews: Record<ConfigStep | 'summary', CameraView> = { exterior: 'front', wheels: 'wheel', interior: 'interior', summary: 'front' }

/** Camera names shown on the buttons. */
export const cameraLabels: Record<CameraView, string> = { front: 'Front 3/4', side: 'Profile', rear: 'Rear 3/4', nose: 'Front', tail: 'Rear', wheel: 'Wheel', top: 'Top', interior: 'Cabin' }

/** Studio backdrops: background, the pool of light on the floor, and how bright the reflections are. Visual only, not part of the build. */
export const backdrops = [
  { id: 'studio', label: 'Dark studio', bg: '#080808', pool: ['rgb(30 30 33 / 0.86)', 'rgb(18 18 20 / 0.92)'], light: 1, exposure: 1.1 },
  { id: 'gallery', label: 'Bright showroom', bg: '#cfccc5', pool: ['rgb(236 233 227 / 0.9)', 'rgb(214 211 204 / 0.92)'], light: 1.35, exposure: 1.2 },
  { id: 'dusk', label: 'Evening', bg: '#161311', pool: ['rgb(58 42 32 / 0.85)', 'rgb(30 24 20 / 0.92)'], light: 0.55, exposure: 1 },
] as const satisfies readonly { id: string; label: string; bg: string; pool: readonly [string, string]; light: number; exposure: number }[]
export type Backdrop = (typeof backdrops)[number]
