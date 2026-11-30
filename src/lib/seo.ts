export interface MetaInput {
  title: string;
  description?: string;
  url: string;
  image?: string;
  body?: string;
}

export interface MetaTags {
  title: string;
  description: string;
  canonical: string;
  og: { title: string; description: string; url: string; image?: string; type: string };
  twitter: { card: string; title: string; description: string; image?: string };
}

function excerpt(body: string): string {
  return body
    .replace(/^#{1,6}\s.*$/gm, '')      // drop heading lines
    .replace(/[#*_`>[\]]/g, '')          // strip common md punctuation
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 200);
}

export function buildMeta(input: MetaInput): MetaTags {
  const description = (input.description ?? excerpt(input.body ?? '')).slice(0, 200);
  return {
    title: input.title,
    description,
    canonical: input.url,
    og: { title: input.title, description, url: input.url, image: input.image, type: 'article' },
    twitter: { card: 'summary_large_image', title: input.title, description, image: input.image },
  };
}
