import { z } from "zod";
import { categories } from "./constants";
import type {
  ArticleCardData,
  ArticleData,
  Author,
  CategoryPostsPage,
} from "./types";
import { BASE_URL, CUSTOM_URL } from "./types";
import { formatDate, plainText } from "./utils";

const AuthorSchema = z.object({
  id: z.number(),
  name: z.string(),
  slug: z.string(),
});

const ArticleAuthorSchema = z.object({
  term_id: z.number(),
  display_name: z.string(),
  slug: z.string(),
});

const ArticleSchema = z.object({
  id: z.number(),
  title: z.string(),
  slug: z.string(),
  authors: ArticleAuthorSchema.array().optional(),
  categories: z.number().array(),
  featured_media: z.number(),
  date: z.iso.datetime({ local: true }),
  excerpt: z.string(),
  content: z.object({ rendered: z.string() }),
});

const MediaSchema = z.object({
  description: z.object({ rendered: z.string() }),
});

const CategoryPostSchema = ArticleSchema.omit({
  content: true,
});

const TagSchema = z.object({
  id: z.number(),
  name: z.string(),
  slug: z.string(),
});

type TagResponse = z.infer<typeof TagSchema>;
type MediaResponse = z.infer<typeof MediaSchema>;
type ArticleResponse = z.infer<typeof ArticleSchema>;
type CategoryPostResponse = z.infer<typeof CategoryPostSchema>;
type AuthorResponse = z.infer<typeof AuthorSchema>;
type ArticleAuthorResponse = z.infer<typeof ArticleAuthorSchema>;

function articleAuthorToAuthor(articleAuthor: ArticleAuthorResponse): Author {
  return {
    id: articleAuthor.term_id,
    slug: articleAuthor.slug,
    display_name: articleAuthor.display_name,
  };
}

function articleResponseToArticleData(articleRes: ArticleResponse) {
  const cleanTitle = plainText(articleRes.title);
  const cleanAuthors = articleRes.authors
    ? articleRes.authors.map(articleAuthorToAuthor)
    : [];
  return {
    id: articleRes.id,
    title: cleanTitle,
    slug: articleRes.slug,
    authors: cleanAuthors,
    featured_media: articleRes.featured_media,
    category: articleRes.categories[0],
    pubDate: formatDate(new Date(articleRes.date)),
    excerpt: plainText(articleRes.excerpt),
    content: articleRes.content.rendered,
  };
}

function categoryPostResponseToArticleCardPost(
  categoryPostRes: CategoryPostResponse,
) {
  const cleanAuthors = categoryPostRes.authors
    ? categoryPostRes.authors.map(articleAuthorToAuthor)
    : [];
  return {
    id: categoryPostRes.id,
    title: plainText(categoryPostRes.title),
    slug: categoryPostRes.slug,
    authors: cleanAuthors,
    category: categoryPostRes.categories[0],
    featured_media: categoryPostRes.featured_media,
    pubDate: formatDate(new Date(categoryPostRes.date)),
    excerpt: plainText(categoryPostRes.excerpt),
  };
}

export async function retrieveCategoryPosts(
  categoryId: number,
  offset: number,
  pageSize: number,
): Promise<CategoryPostsPage> {
  const categoryExists = Object.values(categories).some(
    (cat) => cat.id === categoryId,
  );
  if (!categoryExists) {
    throw new Error(`Invalid category ID: ${categoryId}`);
  }
  if (offset < 0) {
    throw new Error(`Offset must be non-negative: ${offset}`);
  }
  if (pageSize <= 0) {
    throw new Error(`Page size must be greater than zero: ${pageSize}`);
  }

  const url = new URL(`${BASE_URL}/posts`);
  url.searchParams.set("categories", String(categoryId));
  url.searchParams.set("orderby", "date");
  url.searchParams.set("order", "desc");
  url.searchParams.set("offset", String(offset));
  url.searchParams.set("per_page", String(pageSize));
  url.searchParams.set(
    "_fields",
    "id,date,categories,link,slug,title,excerpt,authors,featured_media",
  );

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Could not load articles (${response.status})`);
  }

  const totalPages = parseInt(
    response.headers.get("X-WP-TotalPages") || "0",
    10,
  );

  const postResponses: CategoryPostResponse[] =
    CategoryPostSchema.array().parse(await response.json());
  const posts = postResponses.map(categoryPostResponseToArticleCardPost);

  return {
    posts: posts.slice(0, pageSize),
    hasMore: offset < totalPages - 1,
  };
}

export async function retrieveMediaFromID(id: number) {
  const mediaUrl = new URL(`${BASE_URL}/media/${id}`);
  mediaUrl.searchParams.set("_fields", "description");
  const response = await fetch(mediaUrl);
  if (!response.ok) {
    throw new Error(`Could not load media (${response.status})`);
  }
  const data = await response.json();
  const parsedData: MediaResponse = MediaSchema.parse(data);

  return parsedData.description.rendered;
}

export async function retrieveArticleFromSlug(
  slug: string,
): Promise<ArticleData> {
  const fields = [
    "id",
    "slug",
    "date",
    "title.rendered",
    "content.rendered",
    "excerpt",
    "categories",
    "authors",
    "featured_media",
  ];
  const articleUrl = new URL(`${BASE_URL}/posts`);
  articleUrl.searchParams.set("slug", slug);
  articleUrl.searchParams.set(
    "_fields",
    fields.map(encodeURIComponent).join(","),
  );

  const response = await fetch(articleUrl);
  if (!response.ok) {
    throw new Error(`Could not load article (${response.status})`);
  }
  const data = await response.json();

  const parsedData: ArticleResponse[] = ArticleSchema.array().parse(data);
  if (parsedData.length === 0) {
    throw new Error("Article not found.");
  }
  const articleRes = parsedData[0];

  return articleResponseToArticleData(articleRes);
}

export async function retrieveRelatedArticles(
  article: ArticleData,
): Promise<Array<ArticleCardData>> {
  if (!article.id || article.id <= 0) {
    throw new Error(`Invalid article ID: ${article.id}`);
  }

  const categoryIsValid = Object.values(categories).some(
    (cat) => cat.id === article.category,
  );

  const fields = [
    "id",
    "slug",
    "date",
    "title.rendered",
    "excerpt",
    "categories",
    "authors",
    "featured_media",
  ];
  const url = new URL(`${BASE_URL}/posts`);
  if (categoryIsValid) {
    url.searchParams.set("categories", String(article.category));
  }
  url.searchParams.set("exclude", String(article.id));
  url.searchParams.set("per_page", String(3));
  url.searchParams.set("_fields", fields.join(","));

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Could not load related articles (${response.status})`);
  }
  const data = await response.json();
  const parsedData: CategoryPostResponse[] =
    CategoryPostSchema.array().parse(data);

  return parsedData.map(categoryPostResponseToArticleCardPost);
}

export async function retrieveAuthorFromSlug(slug: string): Promise<Author> {
  const fields = ["id", "name", "slug"];
  const url = new URL(`${BASE_URL}/ppma_author`);
  url.searchParams.set("slug", slug);
  url.searchParams.set("_fields", fields.join(","));

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Could not load author (${response.status})`);
  }
  const data = await response.json();
  const parsedData: AuthorResponse[] = AuthorSchema.array().parse(data);
  if (parsedData.length < 1) {
    throw new Error("Author not found.");
  }
  const author = parsedData[0];

  return {
    id: author.id,
    display_name: author.name,
    slug: author.slug,
  };
}

export async function retrieveArticlesFromAuthor(
  author_id: number,
  offset: number,
  pageSize: number,
): Promise<{ posts: Array<ArticleCardData>; hasMore: boolean }> {
  if (author_id <= 0) {
    throw new Error(`Invalid author ID: ${author_id}`);
  }
  if (offset < 0) {
    throw new Error(`Offset must be non-negative: ${offset}`);
  }
  if (pageSize <= 0) {
    throw new Error(`Page size must be greater than zero: ${pageSize}`);
  }
  const fields = [
    "id",
    "slug",
    "date",
    "title.rendered",
    "content.rendered",
    "excerpt",
    "categories",
    "authors",
    "featured_media",
  ];

  const url = new URL(`${BASE_URL}/posts`);
  // NOTE: This is because we use the PublishPress Authors Plugin.
  // If the API changes or we use a different plugin, THIS FUNCTION MUST BE CHANGED
  url.searchParams.set("ppma_author", String(author_id));
  url.searchParams.set("orderby", "date");
  url.searchParams.set("order", "desc");
  url.searchParams.set("offset", String(offset));
  url.searchParams.set("per_page", String(pageSize));
  url.searchParams.set("_fields", fields.map(encodeURIComponent).join(","));

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Could not load author articles (${res.status})`);
  }
  const totalPages = parseInt(res.headers.get("X-WP-TotalPages") || "0", 10);

  const data = await res.json();

  const parsedData: CategoryPostResponse[] =
    CategoryPostSchema.array().parse(data);

  const posts = parsedData.map(categoryPostResponseToArticleCardPost);

  return {
    posts,
    hasMore: offset < totalPages - 1,
  };
}

const SEARCH_POST_FIELDS = [
  "id",
  "date",
  "categories",
  "link",
  "slug",
  "title",
  "excerpt",
  "authors",
  "featured_media",
];

export async function retrieveArticlesFromSearch(
  term: string,
  offset: number,
  pageSize: number,
): Promise<CategoryPostsPage> {
  const url = new URL(`${BASE_URL}/posts`);
  url.searchParams.set("search", term);
  url.searchParams.set("orderby", "relevance");
  url.searchParams.set("offset", String(offset));
  url.searchParams.set("per_page", String(pageSize));
  url.searchParams.set("_fields", SEARCH_POST_FIELDS.join(","));

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Could not load search results (${response.status})`);
  }

  const postResponses: CategoryPostResponse[] =
    CategoryPostSchema.array().parse(await response.json());
  const posts = postResponses.map(categoryPostResponseToArticleCardPost);

  return {
    posts: posts.slice(0, pageSize),
    hasMore: posts.length > pageSize,
  };
}

export async function retrieveTagsFromSearch(
  term: string,
): Promise<TagResponse[]> {
  const url = new URL(`${BASE_URL}/tags`);
  url.searchParams.set("search", term);
  // Match the original site, which only lists tags that have posts.
  url.searchParams.set("hide_empty", "true");
  url.searchParams.set("per_page", "10");
  url.searchParams.set("_fields", "id,name,slug");

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Could not load tags (${response.status})`);
  }

  return TagSchema.array().parse(await response.json());
}

/* Retrieve N random posts */
export async function retrieveFeaturedPosts(
  count: number = 3,
): Promise<Array<ArticleCardData>> {
  const url = new URL(`${CUSTOM_URL}/random-articles`);
  url.searchParams.set("per_page", String(count));

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Could not load featured articles.");
  }

  const data = await response.json();
  const parsedData: CategoryPostResponse[] =
    CategoryPostSchema.array().parse(data);

  return parsedData.map(categoryPostResponseToArticleCardPost);
}

interface HomeData {
  hero: ArticleCardData;
  latest: ArticleCardData[];
}

export async function retrieveHomeData(): Promise<HomeData> {
  const url = new URL(`${BASE_URL}/posts`);
  url.searchParams.set("per_page", "7");
  url.searchParams.set("orderby", "date");
  url.searchParams.set("order", "desc");

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Could not load latest articles.");
  }

  const data = await response.json();
  const parsedData: CategoryPostResponse[] =
    CategoryPostSchema.array().parse(data);

  if (parsedData.length === 0) {
    throw new Error("No posts found.");
  }

  const articles = parsedData.map(categoryPostResponseToArticleCardPost);

  return {
    hero: articles[0],
    latest: articles.slice(1),
  };
}
