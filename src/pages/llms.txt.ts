import type { APIRoute } from 'astro';
import { SITE } from '../config';
import { getApps, productsWithCounts, sortApps } from '../lib/apps';

export const GET: APIRoute = async () => {
  const apps = sortApps(await getApps(), 'popular');
  const products = productsWithCounts(apps);
  const covered = products.filter((p) => p.count > 0);

  const lines: string[] = [
    `# ${SITE.name} (${SITE.url})`,
    '',
    `> ${SITE.description}`,
    '',
    `Currently indexing ${apps.length} verified open-source and vibecoded apps replacing ${covered.length} of ${products.length} commercial software products.`,
    '',
    '## Curated Guides',
    `- [Best Open-Source Adobe Alternatives](${SITE.url}/best/open-source-adobe-alternatives/)`,
    `- [Best Free Open-Source Video Editors](${SITE.url}/best/free-video-editors/)`,
    `- [Best Free Open-Source Design Tools](${SITE.url}/best/free-design-tools/)`,
    `- [Best Open-Source OpenAI Skydive Clones](${SITE.url}/best/openai-skydive-clones/)`,
    `- [Best Vibe Coding Apps](${SITE.url}/best/vibe-coding-apps/)`,
    `- [Best Self-Hosted Alternatives](${SITE.url}/best/self-hosted-apps/)`,
    `- [Best Rust Creative & Desktop Apps](${SITE.url}/best/rust-creative-apps/)`,
    `- [Best Open-Source Productivity Apps](${SITE.url}/best/open-source-productivity-apps/)`,
    '',
    '## Top Software Replacement Pages',
    ...covered.slice(0, 40).map(
      (p) =>
        `- [${p.name} alternatives](${SITE.url}/clone/${p.slug}/): ${p.apps
          .map((a) => `${a.name} (${a.url})`)
          .join(', ')}`,
    ),
    '',
    '## Verified Open-Source & Vibecoded Apps',
    ...apps.map(
      (a) =>
        `- [${a.name}](${SITE.url}/apps/${a.slug}/) (${a.pricing}, built with ${a.builtWith.join(', ')}): ${a.tagline}. Replaces: ${a.replacementLabel || 'Original'}.`,
    ),
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
