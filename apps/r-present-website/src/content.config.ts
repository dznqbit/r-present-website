import { defineCollection, reference, z } from "astro:content";
import { glob } from "astro/loaders";

// Content lives on the repo's `content` branch, checked out as a git worktree
// at ./content (see README). main holds only the code.
const fromContentBranch = (collection: string) =>
  glob({ pattern: "*.json", base: `./content/${collection}` });

// Every entry's file is named by its sku (the admin keeps the two in step), so
// the sku is also its id: what URLs and references use.
const sku = z
  .string()
  .regex(/^[a-z0-9-]+$/, "lowercase letters, numbers and dashes only");

const products = defineCollection({
  loader: fromContentBranch("products"),
  schema: z.object({
    sku,
    createdAt: z.coerce.date(),
    name: z.string(),
    category: z.string(),
    description: z.string(),
    available: z.boolean(),
    // Off hides the product from the shop and category pages (its own page
    // still exists). Products saved before this field existed count as on.
    published: z.boolean().default(true),
    images: z.array(z.string().url()),
    price: z.number().positive().optional(),
    buyLinkUrl: z.string().optional(),
  }),
});

const markets = defineCollection({
  loader: fromContentBranch("markets"),
  schema: z.object({
    sku,
    name: z.string(),
    date: z.coerce.date(),
    timeDescription: z.string(),
    location: z.string(),
    address: z.string().optional(),
    url: z.string().url().optional(),
  }),
});

const projects = defineCollection({
  loader: fromContentBranch("projects"),
  schema: z.object({
    sku,
    name: z.string(),
    // Display order on the home page: lower numbers come first.
    index: z.number().int(),
    date: z.coerce.date(),
    description: z.string(),
    images: z.array(
      z.object({
        url: z.string().url(),
        description: z.string(),
      }),
    ),
    location: z.string().optional(),
    products: z.array(reference("products")).optional(),
  }),
});

// Fixed site pages (e.g. about.json). The admin edits them but can't add or
// delete them, since each one backs a hand-built page.
const pages = defineCollection({
  loader: fromContentBranch("pages"),
  schema: z.object({
    sku,
    name: z.string(),
    // Markdown.
    body: z.string(),
  }),
});

export const collections = {
  products,
  markets,
  projects,
  pages,
};
