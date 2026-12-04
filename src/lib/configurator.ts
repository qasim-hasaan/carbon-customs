/** Options for the 3D build configurator. The build lives in the URL so it can be shared. */
export interface ConfigOption { id: string; label: string; color: string }

export const configOptions = {
  paint: [
    { id: 'red', label: 'Racing Red', color: '#a3121a' },
    { id: 'obsidian', label: 'Obsidian Black', color: '#0e0f11' },
    { id: 'chalk', label: 'Chalk White', color: '#e3e0d8' },
    { id: 'silver', label: 'Silver Metallic', color: '#9da1a7' },
    { id: 'gunmetal', label: 'Gunmetal Grey', color: '#40444b' },
    { id: 'bronze', label: 'Carbon Bronze', color: '#8a6a3d' },
    { id: 'yellow', label: 'Giallo Yellow', color: '#e2b007' },
    { id: 'blue', label: 'Deep Blue', color: '#16284a' },
    { id: 'green', label: 'Forest Green', color: '#1d3a2a' },
  ],
  wheels: [
    { id: 'silver', label: 'Silver', color: '#c2c5ca' },
    { id: 'black', label: 'Satin Black', color: '#1a1a1c' },
    { id: 'gunmetal', label: 'Gunmetal', color: '#4a4d52' },
    { id: 'bronze', label: 'Bronze', color: '#8a6a3d' },
  ],
  interior: [
    { id: 'black', label: 'Black Leather', color: '#1b1b1c' },
    { id: 'tan', label: 'Cognac Leather', color: '#7a4a24' },
    { id: 'red', label: 'Red Leather', color: '#7d1515' },
    { id: 'cream', label: 'Cream Leather', color: '#d4c4a2' },
  ],
} satisfies Record<string, ConfigOption[]>

export type ConfigGroup = keyof typeof configOptions
export type Build = Record<ConfigGroup, ConfigOption>
export const configGroups = Object.keys(configOptions) as ConfigGroup[]

/** Reads a build from URL params; unknown or missing values fall back to the first option. */
export function parseBuild(params: URLSearchParams): Build {
  const pick = (g: ConfigGroup) => configOptions[g].find((o) => o.id === params.get(g)) ?? configOptions[g][0]
  return { paint: pick('paint'), wheels: pick('wheels'), interior: pick('interior') }
}

export function describeBuild(b: Build): string {
  return `${b.paint.label} paint, ${b.wheels.label} wheels, ${b.interior.label} interior`
}

type Vec3 = readonly [number, number, number]

/** Camera presets in metres. The car points towards -z. */
export const cameraViews = {
  front: { pos: [4.6, 1.6, -5.9], target: [0, 0.5, 0] },
  side: { pos: [7.4, 1.2, 0], target: [0, 0.5, 0] },
  rear: { pos: [-4.6, 1.8, 5.9], target: [0, 0.5, 0] },
  top: { pos: [0.01, 7.5, 0.01], target: [0, 0, 0] },
  interior: { pos: [1.9, 3.4, 3.2], target: [0, 0.5, -0.5] },
} satisfies Record<string, { pos: Vec3; target: Vec3 }>
export type CameraView = keyof typeof cameraViews

/** Which camera view best shows each option group. */
export const groupViews: Record<ConfigGroup, CameraView> = { paint: 'front', wheels: 'side', interior: 'interior' }
