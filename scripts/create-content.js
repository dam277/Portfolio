/**
 * @file scripts/create-content.js
 * @description Interactive & automated scaffolding CLI to generate content entries
 * matching `src/content.config.ts`:
 * - Symmetric localized Markdown files (`en/` & `fr/`) for `projects` (active or roadmap) and `timeline`
 * - Single-file YAML entries in `src/content/technologies.yaml` for `technologies`
 */

import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

/**
 * Mapping configuration for supported Astro content collections (aligned with `src/content.config.ts`).
 * - key: canonical CLI identifier displayed in the menu and error messages
 * - name: target collection name (`src/content/<name>/` for Markdown collections)
 * - kind: 'markdown' (en/fr localized files) or 'yaml' (appends to a single YAML registry)
 * - targetFile: relative path from repo root (for `kind: 'yaml'`)
 * - aliases: accepted shorthand identifiers for CLI argument matching
 * - template: template filename inside `templates/<locale>/` (markdown) or `templates/` (yaml)
 * - description: human-readable label displayed in the interactive menu
 */
const COLLECTIONS = {
  '1': {
    key: 'project',
    name: 'projects',
    kind: 'markdown',
    aliases: ['project', 'projects', 'p'],
    template: 'project.md',
    description: 'Active project — in-progress or completed (src/content/projects/)',
  },
  '2': {
    key: 'roadmap',
    name: 'projects',
    kind: 'markdown',
    aliases: ['roadmap', 'r'],
    template: 'roadmap.md',
    description: 'Roadmap idea — status: roadmap (src/content/projects/)',
  },
  '3': {
    key: 'timeline',
    name: 'timeline',
    kind: 'markdown',
    aliases: ['timeline', 't'],
    template: 'timeline.md',
    description: 'Career / Education / Certification milestone (src/content/timeline/)',
  },
  '4': {
    key: 'technologies',
    name: 'technologies',
    kind: 'yaml',
    targetFile: path.join('src', 'content', 'technologies.yaml'),
    aliases: ['tech', 'technology', 'technologies', 'techs'],
    template: 'technology.yaml',
    description: 'Technology registry entry (src/content/technologies.yaml)',
  },
};

/**
 * Resolves a collection configuration from user input (numeric key or alias string).
 * @param {string} inputStr - The raw collection identifier entered by the user
 * @returns {object|null} - The matched collection configuration object or null
 */
function resolveCollection(inputStr) {
  const normalized = inputStr.trim().toLowerCase();
  for (const item of Object.values(COLLECTIONS)) {
    if (item.aliases.includes(normalized)) {
      return item;
    }
  }
  return COLLECTIONS[normalized] ?? null;
}

/**
 * Sanitizes a raw input string into a URL-friendly, lowercase kebab-case slug / ID.
 * Removes all non-alphanumeric characters except hyphens and underscores.
 * @param {string} raw - The raw user input
 * @returns {string} - The sanitized kebab-case identifier
 */
function normalizeSlug(raw) {
  return raw.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '-');
}

/**
 * Escapes special RegExp characters in a string.
 * @param {string} value
 * @returns {string}
 */
function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Creates symmetric `en/` and `fr/` Markdown files inside `src/content/<collection>/<locale>/<slug>.md`.
 * @param {object} selected - Collection configuration entry
 * @param {string} slug - Normalized file slug
 * @param {string} title - Human-readable title
 * @param {string} today - Current date in ISO format (YYYY-MM-DD)
 */
function scaffoldMarkdown(selected, slug, title, today) {
  const locales = ['en', 'fr'];
  const baseContentDir = path.resolve(process.cwd(), 'src', 'content', selected.name);

  console.log(`\nCreating ${selected.key} content files in src/content/${selected.name}/...`);

  for (const locale of locales) {
    const localizedTemplatePath = path.resolve(
      process.cwd(),
      'templates',
      locale,
      selected.template
    );

    if (!fs.existsSync(localizedTemplatePath)) {
      console.error(`\nError: Localized template not found: ${localizedTemplatePath}`);
      process.exit(1);
    }

    const templateContent = fs.readFileSync(localizedTemplatePath, 'utf8');
    const renderedContent = templateContent
      .replaceAll('{{title}}', title)
      .replaceAll('{{date}}', today);

    const localeDir = path.join(baseContentDir, locale);
    const targetFilePath = path.join(localeDir, `${slug}.md`);

    fs.mkdirSync(localeDir, { recursive: true });

    if (fs.existsSync(targetFilePath)) {
      console.log(`  [SKIPPED] File already exists: src/content/${selected.name}/${locale}/${slug}.md`);
    } else {
      fs.writeFileSync(targetFilePath, renderedContent, 'utf8');
      console.log(`  [CREATED] src/content/${selected.name}/${locale}/${slug}.md (using ${locale} template)`);
    }
  }

  console.log('\nDone! Both English and French files are ready with their localized structure.\n');
}

/**
 * Valid categories accepted by the `technologies` collection schema (`src/content.config.ts`).
 */
const TECH_CATEGORIES = ['language', 'framework', 'tool'];

/**
 * Appends a new YAML entry to a single-file Astro `file()` collection (e.g. `src/content/technologies.yaml`).
 * @param {object} selected - Collection configuration entry
 * @param {string} id - Normalized entry ID
 * @param {string} name - Human-readable display name
 * @param {string} [category='language'] - Technology category ('language', 'framework', or 'tool')
 */
function scaffoldYamlEntry(selected, id, name, category = 'language') {
  const templatePath = path.resolve(process.cwd(), 'templates', selected.template);
  const targetFilePath = path.resolve(process.cwd(), selected.targetFile);
  const displayPath = selected.targetFile.replaceAll('\\', '/');

  if (!fs.existsSync(templatePath)) {
    console.error(`\nError: Template not found: ${templatePath}`);
    process.exit(1);
  }

  const templateContent = fs.readFileSync(templatePath, 'utf8').trimEnd();
  const renderedEntry = templateContent
    .replaceAll('{{id}}', id)
    .replaceAll('{{name}}', name)
    .replaceAll('{{title}}', name)
    .replaceAll('{{category}}', category);

  fs.mkdirSync(path.dirname(targetFilePath), { recursive: true });

  console.log(`\nUpdating ${displayPath}...`);

  if (fs.existsSync(targetFilePath)) {
    const existingContent = fs.readFileSync(targetFilePath, 'utf8');
    const escapedId = escapeRegExp(id);
    const duplicateRegex = new RegExp(`(^\\s*-\\s+id:\\s*["']?${escapedId}["']?\\s*(#.*)?$|^${escapedId}:\\s*$)`, 'm');

    if (duplicateRegex.test(existingContent)) {
      console.log(`  [SKIPPED] Entry with id "${id}" already exists in ${displayPath}`);
      console.log('\nNo changes made.\n');
      return;
    }

    const separator = existingContent.trim().length > 0 ? '\n\n' : '';
    const updatedContent = `${existingContent.trimEnd()}${separator}${renderedEntry}\n`;
    fs.writeFileSync(targetFilePath, updatedContent, 'utf8');
    console.log(`  [APPENDED] id "${id}" to ${displayPath}`);
  } else {
    fs.writeFileSync(targetFilePath, `${renderedEntry}\n`, 'utf8');
    console.log(`  [CREATED] ${displayPath} with id "${id}"`);
  }

  console.log('\nDone! Technology entry is ready to customize.\n');
}

/**
 * Main CLI execution routine.
 * Supports two distinct execution paths:
 * 1. Non-interactive mode when CLI arguments are supplied: `pnpm new <type> <slug> [title]`
 * 2. Interactive prompt mode when invoked without arguments: `pnpm new`
 */
async function main() {
  const args = process.argv.slice(2);
  let selected = null;
  let slug = '';
  let title = '';
  let category = 'language';

  // ---------------------------------------------------------------------------
  // Path 1: Non-interactive CLI mode (e.g. `pnpm new project 01-game-engine "2D Game Engine"`)
  // ---------------------------------------------------------------------------
  if (args.length >= 2) {
    selected = resolveCollection(args[0]);
    if (!selected) {
      const validOptions = Object.values(COLLECTIONS).map((item) => item.key).join(', ');
      console.error(`Error: Unknown collection "${args[0]}". Valid options: ${validOptions}`);
      process.exit(1);
    }
    slug = normalizeSlug(args[1]);
    if (!slug) {
      console.error('Error: Slug/ID cannot be empty.');
      process.exit(1);
    }
    title = args.slice(2).join(' ').trim() || slug;
  } else {
    // -------------------------------------------------------------------------
    // Path 2: Interactive terminal prompt mode using native readline promises
    // -------------------------------------------------------------------------
    const rl = readline.createInterface({ input, output });

    console.log('\n==========================================');
    console.log('       Astro Content CLI Generator        ');
    console.log('==========================================\n');

    // Step 1: Prompt the user to select a content type
    console.log('Select a content type to create:');
    for (const [key, item] of Object.entries(COLLECTIONS)) {
      console.log(`  [${key}] ${item.key.padEnd(13)} - ${item.description}`);
    }

    const keys = Object.keys(COLLECTIONS);
    const choiceHint = keys.length > 1 ? `${keys.slice(0, -1).join(', ')}, or ${keys.at(-1)}` : keys[0];
    const choice = (await rl.question(`\nEnter choice (${choiceHint}): `)).trim();
    selected = resolveCollection(choice);

    if (!selected) {
      console.error('\nError: Invalid choice. Operation cancelled.');
      rl.close();
      process.exit(1);
    }

    // Step 2: Prompt for the file slug or technology ID
    const slugPrompt =
      selected.kind === 'yaml'
        ? '\nEnter technology ID (e.g. typescript, tailwindcss, docker): '
        : '\nEnter file slug (e.g. 01-game-engine, 02-etml): ';
    const rawSlug = (await rl.question(slugPrompt)).trim();
    slug = normalizeSlug(rawSlug);

    if (!slug) {
      console.error('\nError: Identifier cannot be empty. Operation cancelled.');
      rl.close();
      process.exit(1);
    }

    // Step 3: Prompt for the human-readable title / display name (defaults to slug if omitted)
    const titleLabel = selected.kind === 'yaml' ? 'display name' : 'title';
    const rawTitle = (await rl.question(`\nEnter ${titleLabel} [defaults to "${slug}"]: `)).trim();
    title = rawTitle || slug;

    // Step 4 (technologies only): Prompt for required category
    if (selected.kind === 'yaml') {
      const rawCategory = (
        await rl.question(`\nEnter category (${TECH_CATEGORIES.join(', ')}) [defaults to "language"]: `)
      )
        .trim()
        .toLowerCase();

      if (rawCategory && !TECH_CATEGORIES.includes(rawCategory)) {
        console.error(`\nError: Invalid category "${rawCategory}". Valid options: ${TECH_CATEGORIES.join(', ')}`);
        rl.close();
        process.exit(1);
      }
      category = rawCategory || 'language';
    }

    rl.close();
  }

  // Compute current date in ISO format (YYYY-MM-DD)
  const today = new Date().toISOString().split('T')[0];

  if (selected.kind === 'yaml') {
    scaffoldYamlEntry(selected, slug, title, category);
  } else {
    scaffoldMarkdown(selected, slug, title, today);
  }
}

// Global process error handler
main().catch((err) => {
  console.error('\nUnexpected error:', err);
  process.exit(1);
});
