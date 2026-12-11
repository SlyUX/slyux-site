import { defineType, defineField, defineArrayMember } from 'sanity'

import { draftingNotesCheck } from '../draftingNotes'
import { slugField } from './slugField'
import { StorySectionInput } from '../components/StorySectionInput'

/**
 * A UX / product case study — the core of the portfolio. Which ones appear on
 * the home page is chosen in Site settings, not here, so featuring is one
 * decision in one place.
 */
export default defineType({
  name: 'caseStudy',
  title: 'Case study',
  type: 'document',
  groups: [
    { name: 'overview', title: 'Overview', default: true },
    { name: 'story', title: 'Story' },
    { name: 'seo', title: 'SEO' },
  ],
  fields: [
    defineField({
      name: 'title',
      title: 'Title',
      type: 'string',
      group: 'overview',
      validation: (rule) => rule.required(),
    }),
    slugField('title', '/case-studies/church-marketing-plan-tool'),
    defineField({
      name: 'summary',
      title: 'Summary',
      type: 'text',
      rows: 3,
      group: 'overview',
      description: 'One or two sentences for cards and the top of the page: the problem and what changed.',
      validation: (rule) => [rule.required().max(280), rule.custom(draftingNotesCheck).warning()],
    }),
    defineField({
      name: 'organization',
      title: 'Organization',
      type: 'string',
      group: 'overview',
      description: 'Who the work was for, e.g. "United Methodist Communications".',
      validation: (rule) => rule.custom(draftingNotesCheck).warning(),
    }),
    defineField({
      name: 'role',
      title: 'My role',
      type: 'string',
      group: 'overview',
      description: 'e.g. "UX/CX Director — strategy, IA, coded prototypes".',
      validation: (rule) => rule.custom(draftingNotesCheck).warning(),
    }),
    defineField({
      name: 'years',
      title: 'Years',
      type: 'string',
      group: 'overview',
      description: 'As it should read, e.g. "2018" or "2024–2026".',
      validation: (rule) => rule.custom(draftingNotesCheck).warning(),
    }),
    defineField({
      name: 'aiNote',
      group: 'overview',
      title: 'AI note',
      type: 'boolean',
      description:
        'Turn on wherever AI played a part. Adds "How I work with AI" at the end of the role and years line on this case study\'s page, opening the statement in Site settings.',
    }),
    defineField({
      name: 'skills',
      title: 'Skills shown',
      type: 'array',
      of: [{ type: 'string' }],
      options: { layout: 'tags' },
      group: 'overview',
      description: 'Short tags, e.g. "Research", "Information architecture", "Next.js".',
    }),
    defineField({
      name: 'heroImage',
      title: 'Hero image',
      type: 'imageWithAlt',
      group: 'overview',
    }),
    defineField({
      name: 'heroBackground',
      title: 'Hero background',
      type: 'image',
      group: 'overview',
      options: { hotspot: true },
      description:
        'Decorative wide image behind the title on the case study page (e.g. a faded collage, ~3000 × 750). The hero image above is used on cards.',
    }),
    defineField({
      name: 'metrics',
      title: 'Results',
      type: 'array',
      of: [{ type: 'metric' }],
      group: 'overview',
      description: 'Up to four headline numbers. Leave empty rather than inventing one.',
      validation: (rule) => [rule.max(4), rule.custom(draftingNotesCheck).warning()],
    }),
    defineField({
      name: 'body',
      title: 'Story',
      type: 'richText',
      group: 'story',
      description: 'Suggested headings: The problem · My role · Process · What changed.',
      validation: (rule) => rule.custom(draftingNotesCheck).warning(),
    }),
    defineField({
      name: 'personasIntro',
      title: 'Personas intro',
      type: 'text',
      rows: 2,
      group: 'story',
      description: 'Optional line under the Personas heading.',
      validation: (rule) => rule.custom(draftingNotesCheck).warning(),
    }),
    defineField({
      name: 'personas',
      title: 'Personas',
      type: 'array',
      group: 'story',
      description: 'Shown after the story, before the new-design galleries.',
      validation: (rule) => rule.custom(draftingNotesCheck).warning(),
      of: [defineArrayMember({ type: 'persona' })],
    }),
    defineField({
      name: 'galleries',
      title: 'Galleries',
      type: 'array',
      group: 'story',
      description: 'Titled image groups — e.g. "The sites today" beside the story, "The app" in the section about it. Order within each placement follows this list.',
      validation: (rule) => rule.custom(draftingNotesCheck).warning(),
      of: [
        defineArrayMember({
          type: 'object',
          name: 'gallery',
          fields: [
            defineField({ name: 'heading', title: 'Heading', type: 'string', validation: (rule) => rule.required() }),
            defineField({ name: 'intro', title: 'Intro', type: 'text', rows: 2 }),
            defineField({
              name: 'placement',
              title: 'Placement',
              type: 'string',
              initialValue: 'after',
              description: 'Where the gallery sits. In a section, it follows that section\'s text, so the images sit beside what they show.',
              options: {
                list: [
                  { title: 'Before the story — the current state', value: 'before' },
                  { title: 'In a section of the story', value: 'section' },
                  { title: 'After the story — the new design', value: 'after' },
                ],
                layout: 'radio',
              },
            }),
            defineField({
              name: 'section',
              title: 'Section',
              type: 'string',
              description: 'The story section this gallery follows. Renaming the section keeps the gallery with it.',
              hidden: ({ parent }) => (parent as { placement?: string } | undefined)?.placement !== 'section',
              components: { input: StorySectionInput },
              validation: (rule) =>
                rule.custom((value, context) => {
                  if ((context.parent as { placement?: string } | undefined)?.placement !== 'section') return true
                  if (!value) return 'Choose the section this gallery follows.'
                  const body = (context.document?.body ?? []) as { _key?: string; style?: string }[]
                  return body.some((b) => b._key === value && b.style === 'h2')
                    ? true
                    : 'That section was removed from the story. Choose another, or the gallery shows after the story.'
                }),
            }),
            defineField({
              name: 'layout',
              title: 'Layout',
              type: 'string',
              initialValue: 'wide',
              options: {
                list: [
                  { title: 'Phone screens (grid)', value: 'phone' },
                  { title: 'Wide / mixed (two columns)', value: 'wide' },
                ],
                layout: 'radio',
              },
            }),
            defineField({
              name: 'images',
              title: 'Images',
              type: 'array',
              description:
                'Give each image a short caption, e.g. "UMC.org · Home". Tall page captures show their first screen, and the whole page opens in the viewer; use "Screen (with full page)" to pair a separate first-screen image with a full-length capture.',
              of: [{ type: 'imageWithAlt' }, { type: 'galleryScreen' }],
              options: { layout: 'grid' },
              validation: (rule) => rule.min(1),
            }),
          ],
          preview: {
            select: { title: 'heading', images: 'images', media: 'images.0' },
            prepare: ({ title, images, media }) => ({ title, subtitle: `${images?.length ?? 0} images`, media }),
          },
        }),
      ],
    }),
    defineField({
      name: 'prototype',
      title: 'Prototype',
      type: 'reference',
      to: [{ type: 'prototype' }],
      group: 'story',
      description:
        'Optional. Gallery images that use the same image as one of its screens open the prototype at that screen, and the gallery gets a "Try the prototype" button.',
    }),
    defineField({
      name: 'links',
      title: 'Links',
      type: 'array',
      of: [{ type: 'link' }],
      group: 'story',
      description: 'Live site, prototype, press, etc.',
    }),
    defineField({
      name: 'related',
      group: 'story',
      title: 'Related work',
      type: 'array',
      description:
        'Up to three case studies or portfolio pieces, shown as cards at the bottom of this page. Each one also shows this case study at the bottom of its own page, if it has one, so set the link on either side.',
      of: [
        defineArrayMember({
          type: 'reference',
          to: [{ type: 'caseStudy' }, { type: 'creativeWork' }],
          options: {
            disableNew: true,
            // Not itself, and only published pieces.
            filter: ({ document }) => ({
              filter: '_id != $id && !(_id in path("drafts.**"))',
              params: { id: document._id.replace(/^drafts\./, '') },
            }),
          },
        }),
      ],
      validation: (rule) => rule.max(3).unique(),
    }),
    defineField({
      name: 'order',
      title: 'Order on the Work page',
      type: 'number',
      group: 'overview',
      description: 'Lower numbers come first.',
      initialValue: 100,
    }),
    defineField({
      name: 'seoDescription',
      title: 'Search description',
      type: 'text',
      rows: 2,
      group: 'seo',
      description: 'Falls back to the summary when empty.',
      validation: (rule) => [rule.max(160).warning('Search engines cut off around 160 characters.'), rule.custom(draftingNotesCheck).warning()],
    }),
  ],
  orderings: [{ title: 'Work page order', name: 'order', by: [{ field: 'order', direction: 'asc' }] }],
  preview: { select: { title: 'title', subtitle: 'organization', media: 'heroImage' } },
})
