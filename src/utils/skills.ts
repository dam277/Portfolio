import type { SkillTileData } from "@/types/skills";
import { getCollectionEntries } from "./collections";
import { useTranslations, type Locale } from "./i18n";
import type { CollectionEntry } from "astro:content";
import getIconBySlug from "./icons";

type TechEntry = CollectionEntry<"technologies">;

async function useSkills(locale: Locale)
{
    const t = useTranslations(locale);

    const all = await getCollectionEntries('technologies');
    const byId = new Map(all.map((t) => [t.id, t]));
    const visible = all.filter(({ data }) => data.showInSkills)

    const text = (v?: string | { en: string; fr: string }) => (typeof v === "string" ? v : v?.[locale]);

    const rootOf = (t:  TechEntry, visitedIds: Set<string> = new Set()): string => {
        if (!t.data.parent || !byId.has(t.data.parent.id) || visitedIds.has(t.id)) 
            return t.id;

        return rootOf(byId.get(t.data.parent.id)!, new Set([...visitedIds, t.id]));
    };

    const toTileData = (entries: TechEntry[], spanClass: string, fallbackTones: string[] = [], badge?: string): SkillTileData => {
        const tones = entries.flatMap((t) => t.data.theme?.tones ?? []);

        return {
            id: entries[0].id,
            name: entries.map((t) => t.data.name).join(" / "),
            subLabel: text(entries.find((t) => t.data.subLabel)?.data.subLabel),
            icons: entries.map((t) => getIconBySlug(t.data.icon ?? t.id, t.data.brandColor)),
            tones: tones.length > 0 ? tones : fallbackTones,
            badge,
            spanClass
        };
    };

    const languages = Object.values(
        Object.groupBy(
            visible.filter(({ data }) => data.category === 'language' && data.status === 'core'), (e) => rootOf(e))
        )
        .filter((g) => g !== undefined)
        .sort((a, b) => b.length - a.length)
        .map((g) => toTileData(g, g.length > 1 ? "basis-full sm:basis-2/3 lg:basis-1/2 grow-2" : "basis-1/2 sm:basis-1/3 lg:basis-1/4 grow"));

    const frameworksAndTools = visible
        .filter(({ data }) => (data.category === 'framework' || data.category === 'tool') && data.status === 'core')
        .sort((a, b) => rootOf(a).localeCompare(rootOf(b)) || a.data.name.localeCompare(b.data.name))
        .map((t) => toTileData([t], "basis-1/2 sm:basis-1/3 lg:basis-1/4 grow", languages.find((l) => l.id === rootOf(t))?.tones ?? []));

    const learningSkills = visible
        .filter(({ data }) => data.status !== "core")
        .map((e) => toTileData([e], "basis-full sm:basis-1/2 grow", [], t(`about.skills.learning.badges.${e.data.status === "learning" ? "learning" : "planned"}`)));

    return {
        skills: all,
        visibleSkills: visible,
        languages,
        frameworksAndTools,
        learningSkills
    }
}

export default useSkills;