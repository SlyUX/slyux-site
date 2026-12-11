/**
 * Drafting notes are fine in a draft but public the moment it's published.
 * Two kinds, both written by the ux-case-study skill and by Claude when it
 * drafts copy:
 *
 * - "TODO:" and "TODO (review):" at the start of a line or sentence.
 * - The bracketed note after a drafted sentence: "[Confirm, and name anyone
 *   who contributed.]", "[Inferred from the wireframes.]", "[Rewrite in your
 *   own words.]". A bracket counts only when it asks something of the editor,
 *   so an editorial "[sic]" or "[the tool]" inside a quote doesn't.
 *
 * Found December 2026: the UMC design system piece was live with a
 * bracketed note, because the check then looked for "TODO" only, and only
 * on case studies.
 */
const TODO = /TODO/
const BRACKET_NOTE = /\[[^\]]*\b(?:confirm|inferred|rewrite|verify)\b[^\]]*\]/i

/**
 * Every piece of text in a value. A Portable Text block's spans are joined
 * first, so a note split by bold or a link still reads as one. System fields
 * (`_id`, `_ref`, `_key`) can't hold editor text, so they're skipped.
 */
function texts(value: unknown, out: string[] = []): string[] {
  if (typeof value === 'string') {
    out.push(value)
  } else if (Array.isArray(value)) {
    value.forEach((item) => texts(item, out))
  } else if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>
    if (record._type === 'block' && Array.isArray(record.children)) {
      out.push(record.children.map((span) => (span as { text?: string })?.text ?? '').join(''))
    } else {
      for (const [key, item] of Object.entries(record)) if (!key.startsWith('_')) texts(item, out)
    }
  }
  return out
}

export const hasDraftingNotes = (value: unknown) => texts(value).some((text) => TODO.test(text) || BRACKET_NOTE.test(text))

/** A Sanity custom rule: pair with `.warning()`, so a partly finished page can still go live on purpose. */
export const draftingNotesCheck = (value: unknown) =>
  hasDraftingNotes(value) ? 'Still has drafting notes (a TODO, or a bracketed note like [Confirm …]). They will be public when you publish.' : true
