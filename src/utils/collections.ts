import { getCollection, render, type CollectionEntry, type DataEntryMap } from "astro:content";
import type { Locale } from "./i18n";

/**
 * Gets entries from a specified collection, filtered by locale and 
 * optionally sorted using a provided sorting function.
 * @param collection The name of the collection to retrieve entries from.
 * @param locale The locale to filter entries by. Defaults to 'en'.
 * @param sortFn An optional sorting function to sort the entries.
 * @returns A promise that resolves to an array of collection entries.
 */
export async function getCollectionEntries<C extends keyof DataEntryMap>(
    collection: C, 
    locale?: Locale,
    sortFn?: (a: CollectionEntry<C>, b: CollectionEntry<C>) => number
) : Promise<CollectionEntry<C>[]> {
    // Get the entries from the specified collection, filtered by locale
    const entries = locale 
        ? await getCollection(collection, ({ id }) => id.startsWith(`${locale}/`)) 
        : await getCollection(collection);

    // Sort the entries if a sorting function is provided, otherwise return them as is
    return sortFn ? entries.sort(sortFn) : entries;
}

/**
 * Renders the content of entries from a specified collection, filtered by locale and 
 * optionally sorted using a provided sorting function.
 * @param collection The name of the collection to retrieve entries from.
 * @param locale The locale to filter entries by. Defaults to 'en'.
 * @param sortFn An optional sorting function to sort the entries.
 * @returns A promise that resolves to an array of rendered collection entries.
 */
export async function getRenderedCollectionEntries<C extends keyof DataEntryMap>(
    collection: C, 
    locale?: Locale, 
    sortFn?: (a: CollectionEntry<C>, b: CollectionEntry<C>) => number
) : Promise<CollectionEntry<C>[]>{
    // Get the entries from the specified collection, filtered by locale and sorted if a sort function is provided
    const entries = await getCollectionEntries(collection, locale, sortFn);

    // Render the content for each skills entry
    return await Promise.all(
        entries.map(async (entry) => {
            const { Content } = await render(entry);
            return {
                ...entry,
                Content,
            };
        })
    );
}