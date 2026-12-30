import { defineCollection, reference } from 'astro:content';
import { z } from 'astro/zod';
import { glob, file } from 'astro/loaders';

/**
* @internal
* Matches either a language-neutral string or a localized `{ en, fr }` object, enforcing a maximum length on each value.
* @param max - Maximum allowed character length per string value
*/
const localizedText = (max: number) =>
    z.union([
        z.string().max(max),
        z.object({
            en: z.string().max(max),
            fr: z.string().max(max),
        }),
    ]
);

/** ======================================= About = */

/**
* @public
* @collection about
* @loader glob ('./src/content/about')
*
* Profile content displayed in the About section (bio Markdown body, headline, and personal interests).
*/
export const about = defineCollection({
    loader: glob({ pattern: '*.md', base: './src/content/about' }),
    schema: z.object({
        /** @required */
        title: z.string(),                                                     // Section heading or profile tagline
        interests: z.array(z.string()),                                        // List of personal hobbies and focus areas
    }),
});

/** ======================================= Timeline = */

/**
* @public
* @collection timeline
* @loader glob ('./src/content/timeline')
*
* Chronological milestones covering career experiences, education, and certifications.
*/
export const timeline = defineCollection({
    loader: glob({ pattern: '**/*.md', base: './src/content/timeline' }),
    schema: z.object({
        /** @required */
        title: z.string(),                                                     // Role, degree, or certification title
        startDate: z.iso.date(),                                               // Start date in ISO format (YYYY-MM-DD)
        type: z.enum(['career', 'education', 'certification']),                // Milestone category used for grouping or badges
        
        /** @optional */
        subtitle: z.string().optional(),                                       // Company, school, or issuing organization
        endDate: z.iso.date().optional(),                                      // End date in ISO format (omit when ongoing / "Present")
    }),
});

/** ======================================= Technologies = */

/**
* @internal
* Validates a strict 6-digit hexadecimal color code (e.g. `#3178C6`).
*/
const hexSchema = z.string().regex(/^#[0-9A-Fa-f]{6}$/);

/**
* @internal
* Matches either a single solid hex color or a 3-stop SVG gradient tuple `[start, mid, end]`.
*/
const svgColorSchema = z.union([hexSchema, z.tuple([hexSchema, hexSchema, hexSchema])]);

/**
* @internal
* Visual color palette shared by colored root languages, their child frameworks, and learning items.
*/
const themeSchema = z.object({
    /** @required */
    tones: z.array(hexSchema).min(1).max(2),                                 // 1 solid color or 2 colors for a continuous gradient (e.g. TS -> JS)

    /** @optional */
    svgFill: svgColorSchema.optional(),                                      // Dark matte SVG fill (single hex or 3 gradient stops)
    svgStroke: svgColorSchema.optional(),                                    // 1px tinted SVG border (single hex or 3 gradient stops)
});

/**
* @public
* @collection technologies
* @loader file ('./src/content/technologies.yaml')
*
* Atomic registry of every technology (languages, frameworks, transverse tools like Docker, and learning items).
* Single source of truth powering Technical Skills, the static `/readme-skills.svg` endpoint, and project stacks.
*
* @remarks Astro's `file()` loader extracts each YAML entry's `id` into `entry.id`, so `id` is omitted from `z.object()`.
*/
export const technologies = defineCollection({
    loader: file('./src/content/technologies.yaml'),
    schema: z
    .object({
        /** @required */
        name: z.string(),                                                    // Display label (e.g. "TypeScript", "Tailwind CSS")
        category: z.enum(['language', 'framework', 'tool']),                 // Tech kind used to split sections and filter tools
        
        /** @default */
        status: z.enum(['core', 'learning', 'planned']).default('core'),     // 'core' = main stack, 'learning' / 'planned' = Learning Roadmap section
        showInSkills: z.boolean().default(true),                             // Set false for project-only tools (e.g. Docker) hidden from Skills / README SVG
        
        /** @optional */
        subLabel: localizedText(64).optional(),                              // Short subtitle or learning goal (required when status is 'learning' or 'planned')
        icon: z.string().optional(),                                         // Simple-icons slug override (defaults to `entry.id`)
        brandColor: hexSchema.optional(),                                    // Hex color override (defaults to simple-icons official hex)
        parent: reference('technologies').optional(),                        // Self-reference: links frameworks to their language, or merges derived languages (e.g. typescript -> javascript)
        theme: themeSchema.optional(),                                       // Ecosystem color palette carried by colored root languages and learning items
    })
    .refine(
        // Valid if the tech is in 'core' status, OR if `subLabel` is filled for 'learning' / 'planned'
        (tech) => tech.status === 'core' || Boolean(tech.subLabel),
        {
            message: "Entries with status 'learning' or 'planned' must define a `subLabel`.",
            path: ['subLabel'],
        }
    ),
});

/** ======================================= Projects = */

/**
* @internal
* Core metadata fields shared by every project entry regardless of its lifecycle `status`.
*/
const baseProjectSchema = z.object({
    /** @required */
    title: z.string(),                                                       // Project or roadmap idea title
    summary: z.string(),                                                     // Short card description
    stack: z.array(reference('technologies')).min(1),                        // Build-time validated IDs from `technologies.yaml` (languages, frameworks & tools)
});

/**
* @internal
* Extra fields attached only to active projects (`in-progress` and `completed`), excluded from `roadmap` ideas.
*/
const activeProjectFields = {
    /** @default */
    featured: z.boolean().default(false),                                    // Highlights the project on the home page
    
    /** @optional */
    repoUrl: z.url().optional(),                                             // Public GitHub repository URL
    liveUrl: z.url().optional(),                                             // Live demo / deployment URL
};

/**
* @public
* @collection projects
* @loader glob ('./src/content/projects')
*
* Unified Markdown collection covering the entire project lifecycle (roadmap ideas, in-progress, and completed projects).
* Promoting a roadmap idea to an active project only requires changing `status` in the same `.md` file.
*/
export const projects = defineCollection({
    loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/projects' }),
    schema: z.discriminatedUnion('status', [
        baseProjectSchema.extend({
            /** @required */
            status: z.literal('roadmap'),                                        // Unstarted project idea displayed in the Roadmap section
            
            /** @default */
            stage: z.enum(['idea', 'designing', 'planned']).default('planned'),  // Readiness level before development starts
            priority: z.enum(['low', 'medium', 'high']).default('medium'),       // Personal priority on the roadmap
        }),
        baseProjectSchema.extend({
            /** @required */
            status: z.literal('in-progress'),                                    // Currently being built
            ...activeProjectFields,
        }),
        baseProjectSchema.extend({
            /** @required */
            status: z.literal('completed'),                                      // Finished project
            ...activeProjectFields,
        }),
    ]),
});

export const collections = { about, timeline, technologies, projects };