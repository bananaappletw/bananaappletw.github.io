import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { glob } from "astro/loaders";
import config from "@/config";

export const BLOG_PATH = "src/content/posts";

const posts = defineCollection({
  loader: glob({ pattern: "**/[^_]*.{md,mdx}", base: `./${BLOG_PATH}` }),
  schema: ({ image }) =>
    z.object({
      author: z.string().default(config.site.author),
      pubDatetime: z.date(),
      modDatetime: z.date().optional().nullable(),
      title: z.string(),
      featured: z.boolean().optional(),
      draft: z.boolean().optional(),
      tags: z.array(z.string()).default(["others"]),
      ogImage: image().or(z.string()).optional(),
      description: z.string(),
      canonicalURL: z.string().optional(),
      hideEditPost: z.boolean().optional(),
      timezone: z.string().optional(),
    }),
});

const pages = defineCollection({
  loader: glob({ pattern: "**/[^_]*.{md,mdx}", base: "./src/content/pages" }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    ogImage: z.string().optional(),
    canonicalURL: z.string().optional(),
  }),
});

/* /japanese/1 to /japanese/300: one lesson a day, N3 to N1. What each day
   teaches is fixed by src/data/japanese/syllabus.ts; a lesson file holds the
   explanations, examples, passage and questions for it. */
const example = z.object({ ja: z.string(), zh: z.string() });

const japanese = defineCollection({
  loader: glob({ pattern: "[0-9]*.md", base: "./src/content/japanese" }),
  schema: z.object({
    day: z.number().int().min(1).max(300),
    title: z.string(),
    grammar: z
      .array(
        z.object({
          pattern: z.string(),
          meaning: z.string(),
          form: z.string(),
          note: z.string().optional(),
          examples: z.array(example).min(2),
        }),
      )
      .default([]),
    words: z
      .array(z.object({ w: z.string(), r: z.string(), zh: z.string() }))
      .default([]),
    passage: z.object({
      title: z.string(),
      ja: z.string(),
      zh: z.string(),
    }),
    questions: z
      .array(
        z.object({
          q: z.string(),
          choices: z.array(z.string()).length(4),
          answer: z.number().int().min(1).max(4),
          why: z.string(),
        }),
      )
      .min(2),
  }),
});

export const collections = { posts, pages, japanese };
