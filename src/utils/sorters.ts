import type { CollectionEntry } from 'astro:content';

/**
 * Sorts timeline entries first by end date (descending) and then by start date (descending).
 * @param a The first timeline entry to compare.
 * @param b The second timeline entry to compare.
 * @returns A negative number if `a` should come before `b`, a positive number if `a` should come after `b`, or 0 if they are equal.
 */
export const sortTimelineEntries = (
  a: CollectionEntry<'timeline'>,
  b: CollectionEntry<'timeline'>
) => {
    // Use a default end date of '9999-12-31' for entries without an end date
    const endA = a.data.endDate || '9999-12-31';
    const endB = b.data.endDate || '9999-12-31';

    // Compare end dates first (descending order)
    const endDiff = endB.localeCompare(endA);
    if (endDiff !== 0) return endDiff;

    // If end dates are the same, compare start dates (descending order)
    return b.data.startDate.localeCompare(a.data.startDate);
};

/**
 * Sorts entries by their 'order' property in ascending order.
 * @param a The first entry to compare, which must have a 'data' property containing an 'order' number.
 * @param b The second entry to compare, which must have a 'data' property containing an 'order' number.
 * @returns A negative number if `a` should come before `b`, a positive number if `a` should come after `b`, or 0 if they are equal.
 */
export const sortByOrder = <T extends { data: { order: number } }>(a: T, b: T) => a.data.order - b.data.order;