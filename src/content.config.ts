import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    tagline: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    timeframe: z.string(),
    status: z.string(),
    image: z.string().optional(),
    /** How the home shows it: the big tile, a tile beside it, or a line in the Earlier list. */
    home: z.enum(['lead', 'tile', 'list']).default('list'),
    /** Order on the home, lowest first. */
    rank: z.number().default(99),
    /** One of the object colours in swiss.css. */
    color: z.enum(['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'indigo', 'purple', 'pink']).default('blue'),
    /** The home's short forms: a name, the one number worth showing, a word beside the year, a tagline. */
    short: z.string().optional(),
    stat: z.string().optional(),
    note: z.string().optional(),
    blurb: z.string().optional(),
    /** The project's own sites, as bare hosts ("icarusstrats.com"). A link to one in an article shows this project's card. */
    sites: z.array(z.string()).default([]),
    /** On the work page: a colour tile with its screenshot, or a small card. Left out, it follows `home`. */
    shelf: z.enum(['tile', 'small']).optional(),
  }),
});

const articles = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/articles' }),
  schema: z.object({
    title: z.string(),
    draft: z.boolean().default(false),
    /** kept at its URL, but off the list and out of search */
    archived: z.boolean().default(false),
    description: z.string().optional(),
    date: z.coerce.date(),
    image: z.string().optional(),
    /** Something the page does while it is read. `fire`: a fire in the corner that grows as you scroll. */
    effect: z.enum(['fire']).optional(),
    /** The article's accent: its links, markers and headings. Left out, articles take turns through the colours. */
    color: z.enum(['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'indigo', 'purple', 'pink']).optional(),
  }),
});

const legal = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/legal' }),
  schema: z.object({
    title: z.string(),
    updated: z.string().optional(),
  }),
});

export const collections = { projects, articles, legal };
