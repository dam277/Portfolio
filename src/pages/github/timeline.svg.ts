import type { APIRoute } from "astro";
import timelineTemplate from "@assets/layouts/timeline/timeline.svg?raw";
import timelineItemTemplate from "@assets/layouts/timeline/timelineItem.svg?raw";
import renderSvg, { escapeXml } from "@/utils/svgRenderer";
import SvgVar from "@/utils/svg-vars";
import { getCollectionEntries } from "@/utils/collections";
import { sortTimelineEntries } from "@/utils/sorters";

export const GET: APIRoute = async () => {
    // Fetch timeline entries from the 'timeline' collection, sorted by end date and then start date
    const timelineEntries = await getCollectionEntries("timeline", "en", sortTimelineEntries);

    // Generate the SVG content for each timeline entry
    const width = 720;
    const paddingY = 16;
    const rowHeight = 76;

    // Render each timeline entry into an SVG item and join them into a single string
    const content = timelineEntries.map(({ data }, index) => {
        // Determine if the entry is the current one (no end date) and if it's the last entry in the list
        const isCurrent = !data.endDate;
        const isLast = index === timelineEntries.length - 1;

        // Extract the start and end years from the entry's dates
        const startYear = data.startDate.slice(0, 4);
        const endYear = data.endDate?.slice(0, 4);

        // Format the period string based on whether the entry is current or has a specific end year
        const period = isCurrent ? `${startYear} - Present` : 
            startYear === endYear ? startYear : `${startYear} - ${endYear}`;

        // Render the timeline item SVG with the appropriate variables replaced
        return renderSvg(timelineItemTemplate, {
            [SvgVar.OffsetY]: String(paddingY + index * rowHeight),
            [SvgVar.PillBg]: isCurrent ? "#1C2536" : "#161B22",
            [SvgVar.PillBorder]: isCurrent ? "#388BFD" : "#30363D",
            [SvgVar.PillTextColor]: isCurrent ? "#79C0FF" : "#C9D1D9",
            [SvgVar.Period]: period,
            [SvgVar.TitleY]: data.subtitle ? "31" : "40.5",
            [SvgVar.Title]: escapeXml(data.title),
            [SvgVar.Subtitle]: escapeXml(data.subtitle ?? ""),
            [SvgVar.Type]: data.type.toUpperCase(),
            [SvgVar.DividerColor]: isLast ? "none" : "#21262D",
        });
    })
    .join("\n");

    // Calculate the total height of the SVG based on the number of timeline entries
    const height = timelineEntries.length > 0 ? paddingY * 2 + timelineEntries.length * rowHeight : 100;

    // Render the final SVG by replacing the variables in the timeline template with their corresponding values
    const svg = renderSvg(timelineTemplate, {
        [SvgVar.Width]: String(width),
        [SvgVar.Height]: String(height),
        [SvgVar.InnerWidth]: String(width - 2),
        [SvgVar.InnerHeight]: String(height - 2),
        [SvgVar.BgColor]: "#0D1117",
        [SvgVar.BorderColor]: "#30363D",
        [SvgVar.Content]: content,
    });

    return new Response(svg, { headers: { "Content-Type": "image/svg+xml" } });
};