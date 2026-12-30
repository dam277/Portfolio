import type { SkillTileData } from "@/types/skills";
import { getCollectionEntries } from "./collections";
import { useTranslations, type Locale } from "./i18n";
import type { CollectionEntry } from "astro:content";
import getIconBySlug from "./icons";

type TechEntry = CollectionEntry<"technologies">;

const SPAN_WIDE = "basis-full sm:basis-2/3 lg:basis-1/2 grow-2";
const SPAN_NORMAL = "basis-1/2 sm:basis-1/3 lg:basis-1/4 grow";
const SPAN_LEARNING = "basis-full sm:basis-1/2 grow";

async function useSkills(locale: Locale)
{
    // Get translations for the current locale
    const t = useTranslations(locale);

    // Get all technologies and create a map for easy lookup by ID
    const all = await getCollectionEntries('technologies');
    const allById = new Map(all.map((t) => [t.id, t]));
    const visible = all.filter(({ data }) => data.showInSkills)

    /**
     * Get the localized text for a given string or object containing translations.
     * @param v - The string or object containing translations. 
     * @returns The localized string based on the current locale, or undefined if not available.
     */
    const text = (v?: string | { en: string; fr: string }) => (typeof v === "string" ? v : v?.[locale]);

    /**
     * Get the root technology ID for a given technology entry. This function recursively traverses the parent hierarchy to find the top-most parent.
     * @param t - The technology entry for which to find the root ID.
     * @param visitedIds - A set of already visited technology IDs to prevent infinite loops in case of circular references.
     * @returns The root technology ID.
     */
    const getRootOf = (t:  TechEntry, visitedIds: Set<string> = new Set()): string => {
        if (!t.data.parent || !allById.has(t.data.parent.id) || visitedIds.has(t.id)) 
            return t.id;

        return getRootOf(allById.get(t.data.parent.id)!, new Set([...visitedIds, t.id]));
    };

    /**
     * Convert an array of technology entries into a SkillTileData object, which contains the necessary information for rendering a skill tile in the UI.
     * @param entries - An array of technology entries to be converted into a SkillTileData object.
     * @param spanClass - A string representing the CSS class for the span element of the skill tile.
     * @param fallbackTones - An optional array of fallback color tones to be used if the technology entries do not have their own tones defined.
     * @param badge - An optional string representing a badge to be displayed on the skill tile.
     * @param hint - An optional string representing a hint to be displayed on the skill tile.
     * @returns A SkillTileData object containing the necessary information for rendering a skill tile in the UI.
     */
    const toTileData = (entries: TechEntry[], spanClass: string, fallbackTones: string[] = [], badge?: string, hint?: string): SkillTileData => {
        // Collect all tones from the entries, falling back to an empty array if none are defined
        const tones = entries.flatMap((t) => t.data.theme?.tones ?? []);

        return {
            id: entries[0].id,
            name: entries.map((t) => t.data.name).join(" / "),
            subLabel: text(entries.find((t) => t.data.subLabel)?.data.subLabel),
            hint,
            icons: entries.map((t) => getIconBySlug(t.data.icon ?? t.id, t.data.brandColor)),
            tones: tones.length > 0 ? tones : fallbackTones,
            badge,
            spanClass
        };
    };

    // Filter and sort core frameworks and tools
    const coreFrameworksAndTools = visible
        .filter(({ data }) => (data.category === 'framework' || data.category === 'tool') && data.status === 'core')
        .sort((a, b) => getRootOf(a).localeCompare(getRootOf(b)) || a.data.name.localeCompare(b.data.name));

    // Count the number of frameworks/tools associated with each root language
    const frameworkCountByRoot = coreFrameworksAndTools.reduce((acc, t) => {
        const root = getRootOf(t);
        return acc.set(root, (acc.get(root) ?? 0) + 1);
    }, new Map<string, number>());

    // Languages grouped by root language, sorted by number of frameworks/tools associated with each language
    const languages = Object.values(
        Object.groupBy(
            visible.filter(({ data }) => data.category === 'language' && data.status === 'core'), (e) => getRootOf(e))
        )
        .filter((g) => g !== undefined)
        .sort((a, b) => b.length - a.length)
        .map((g) => {
            const count = frameworkCountByRoot.get(g[0].id) ?? 0;

            return toTileData(
                g,
                g.length > 1 ? SPAN_WIDE : SPAN_NORMAL,
                [],
                undefined,
                count > 0 ? `${count} ↓` : undefined
            )
        });

    // Frameworks and tools list
    const frameworksAndTools = coreFrameworksAndTools
        .map((t) => 
        {
            const parent = t.data.parent?.id;
            const root = parent ? getRootOf(allById.get(parent)!) : t.id;

            return toTileData(
                [t],
                SPAN_NORMAL,
                languages.find((l) => l.id === root)?.tones ?? [],
                undefined,
                parent ? allById.get(root)?.data.name : undefined
            )
        });

    // Learning skills list
    const learningSkills = visible
        .filter(({ data }) => data.status !== "core")
        .map((e) => toTileData(
            [e], 
            SPAN_LEARNING,
            [], 
            t(`about.skills.learning.badges.${e.data.status === "learning" ? "learning" : "planned"}`)
        ));

    return {
        skills: all,
        visibleSkills: visible,
        languages,
        frameworksAndTools,
        learningSkills
    }
}

export default useSkills;