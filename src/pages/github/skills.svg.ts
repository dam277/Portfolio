import type { APIRoute } from "astro";
import skillsTemplate from "@assets/layouts/skills/skills.svg?raw";
import skillSectionTemplate from "@assets/layouts/skills/skillSection.svg?raw";
import skillDividerTemplate from "@assets/layouts/skills/skillDivider.svg?raw";
import skillBadgeTemplate from "@assets/layouts/skills/skillBadge.svg?raw";
import skillIconTemplate from "@assets/layouts/skills/skillIcon.svg?raw";
import skillGradientTemplate from "@assets/layouts/skills/skillGradient.svg?raw";
import renderSvg, { escapeXml } from "@/utils/svgRenderer";
import SvgVar from "@/utils/svg-vars";
import { useTranslations } from "@/utils/i18n";
import useSkills from "@/utils/skills";
import type { SkillTileData } from "@/types/skills";

// Blend a brand hex color onto the dark card background (#09090b) for subtle matte surfaces
const mixHex = (hex: string, ratio: number): string => {
    const clean = hex.replace("#", "");
    const base = [9, 9, 11];
    const rgb = [0, 2, 4].map((i, idx) =>
        Math.round(base[idx] + (parseInt(clean.slice(i, i + 2), 16) - base[idx]) * ratio)
    );
    return `#${rgb.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
};

export const GET: APIRoute = async () => {
    // Load localized labels and grouped skill bands
    const t = useTranslations("en");
    const { languages, frameworksAndTools, learningSkills } = await useSkills("en");

    const width = 820;
    const defs: string[] = [];

    // Resolve badge fill/stroke from tones (neutral, single tint, or linear gradient)
    const resolveColors = (id: string, tones: string[] = []) => {
        if (tones.length === 0) return { bg: "#121215", border: "#242428" };
        if (tones.length === 1) return { bg: mixHex(tones[0], 0.08), border: mixHex(tones[0], 0.22) };

        const makeStops = (ratio: number) =>
            tones.map((c, i) => `<stop offset="${Math.round((i / (tones.length - 1)) * 100)}%" stop-color="${mixHex(c, ratio)}"/>`).join("");

        defs.push(
            renderSvg(skillGradientTemplate, { [SvgVar.GradientId]: `bg-${id}`, [SvgVar.Stops]: makeStops(0.08) }),
            renderSvg(skillGradientTemplate, { [SvgVar.GradientId]: `stroke-${id}`, [SvgVar.Stops]: makeStops(0.22) })
        );
        return { bg: `url(#bg-${id})`, border: `url(#stroke-${id})` };
    };

    // Flow-layout a skill band into rows and return its SVG + bottom Y coordinate
    const renderSection = (title: string, subtitle: string, tiles: SkillTileData[], offsetY: number, groupDividers = false) => {
        let x = 24;
        let y = 22;
        let prevGroup: string | undefined;
        const items: string[] = [];

        for (const tile of tiles) {
            const label = tile.name.toUpperCase();
            const labelX = 4 + tile.icons.length * 23 + 5;
            const pillWidth = Math.ceil(labelX + label.length * 7 + 12);
            const group = tile.tones?.join(",") ?? "";

            // Wrap to the next row if the badge overflows, otherwise insert an ecosystem divider when the parent group changes
            if (x > 24 && x + pillWidth > width - 24) {
                x = 24;
                y += 36;
                prevGroup = undefined;
            } else if (groupDividers && prevGroup !== undefined && group !== prevGroup) {
                items.push(renderSvg(skillDividerTemplate, {
                    [SvgVar.OffsetX]: x + 6,
                    [SvgVar.StartY]: y + 4,
                    [SvgVar.EndY]: y + 24,
                    [SvgVar.DividerColor]: "#27272a",
                }));
                x += 14;
            }

            // Render one or more Simple Icons inside the badge
            const icons = tile.icons.map((icon, i) =>
                renderSvg(skillIconTemplate, {
                    [SvgVar.OffsetX]: 4 + i * 23,
                    [SvgVar.IconColor]: icon.hex,
                    [SvgVar.IconPath]: icon.path,
                })
            ).join("");

            const { bg, border } = resolveColors(tile.id, tile.tones);
            items.push(renderSvg(skillBadgeTemplate, {
                [SvgVar.OffsetX]: x,
                [SvgVar.OffsetY]: y,
                [SvgVar.PillWidth]: pillWidth,
                [SvgVar.PillBg]: bg,
                [SvgVar.PillBorder]: border,
                [SvgVar.Icons]: icons,
                [SvgVar.LabelX]: labelX,
                [SvgVar.Label]: escapeXml(label),
            }));

            x += pillWidth + 8;
            prevGroup = group;
        }

        return {
            svg: renderSvg(skillSectionTemplate, {
                [SvgVar.OffsetY]: offsetY,
                [SvgVar.LineX2]: width - 24,
                [SvgVar.Title]: escapeXml(title),
                [SvgVar.Subtitle]: escapeXml(subtitle.toUpperCase()),
                [SvgVar.Content]: items.join("\n"),
            }),
            bottomY: offsetY + (tiles.length > 0 ? y + 28 : 10),
        };
    };

    // Define the three skill bands to render
    const bands = [
        { title: t("about.skills.languages.title"), subtitle: `${languages.length} ${t("about.skills.languages.countDescription")}`, tiles: languages, dividers: false },
        { title: t("about.skills.frameworks.title"), subtitle: `${frameworksAndTools.length} ${t("about.skills.frameworks.countDescription")}`, tiles: frameworksAndTools, dividers: true },
        { title: t("about.skills.learning.title"), subtitle: `${learningSkills.length} ${t("about.skills.learning.countDescription")}`, tiles: learningSkills, dividers: false },
    ];

    // Stack sections vertically and compute total SVG height
    let cursorY = 30;
    const sections = bands.map((band) => {
        const res = renderSection(band.title, band.subtitle, band.tiles, cursorY, band.dividers);
        cursorY = res.bottomY + 32;
        return res.svg;
    });

    const height = cursorY - 32 + 24;

    // Assemble the final SVG document
    const svg = renderSvg(skillsTemplate, {
        [SvgVar.Title]: "Technical Skills",
        [SvgVar.Width]: width,
        [SvgVar.Height]: height,
        [SvgVar.InnerWidth]: width - 1,
        [SvgVar.InnerHeight]: height - 1,
        [SvgVar.BgColor]: "#09090b",
        [SvgVar.BorderColor]: "#27272a",
        [SvgVar.Defs]: defs.join("\n"),
        [SvgVar.Content]: sections.join("\n"),
    });

    return new Response(svg, { headers: { "Content-Type": "image/svg+xml" } });
};