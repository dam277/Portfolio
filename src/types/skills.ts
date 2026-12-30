export interface SkillTileData {
    id: string;
    name: string;
    subLabel?: string;
    hint?: string;
    icons: IconData[];
    tones?: string[];
    badge?: string;
    spanClass: string;
}

export interface IconData {
    path: string;
    hex: string;
}