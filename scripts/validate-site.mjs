import { readFileSync, existsSync } from 'node:fs'

const html = readFileSync('public/index.html', 'utf8')
const llms = existsSync('public/llms.txt') ? readFileSync('public/llms.txt', 'utf8') : ''
const text = html
  .replace(/<script[\s\S]*?<\/script>/g, ' ')
  .replace(/<style[\s\S]*?<\/style>/g, ' ')
  .replace(/<[^>]+>/g, ' ')
  .toLowerCase()

const words = text.match(/[a-z][a-z-]*/g) || []
const checks = {
  h1: (html.match(/<h1\b/g) || []).length === 1,
  title: /<title>[^<]*Dune Faction Quiz/i.test(html) && /<title>[^<]*Picture Show/i.test(html),
  description: /<meta name="description" content="[^"]*Dune faction quiz/i.test(html),
  canonical: html.includes('https://pictureshow.online/'),
  ogImage: html.includes('picture-show-cinema.png'),
  webPageSchema: html.includes('"@type": "WebPage"'),
  faqSchema: html.includes('FAQPage'),
  faqCount: (html.match(/"@type": "Question"/g) || []).length >= 6,
  webAppSchema: html.includes('WebApplication'),
  noFramework: !/(?:\b(?:react|vue|tailwind|bootstrap|shadcn)\b|next\.js)/i.test(html),
  wordCount: words.length >= 520,
  pictureShowMentions: (text.match(/picture show/g) || []).length >= 8,
  duneFactionQuizMentions: (text.match(/dune faction quiz/g) || []).length >= 5,
  whichFactionIntent: /which dune faction are you/i.test(html),
  semanticHeadings: html.includes('Take the Dune faction quiz') &&
    html.includes('Dune factions explained') &&
    html.includes('Dune faction quiz FAQ'),
  publishedHero: existsSync('public/assets/picture-show-cinema.png'),
  robots: existsSync('public/robots.txt'),
  sitemap: existsSync('public/sitemap.xml'),
  llms: existsSync('public/llms.txt'),
  llmsMatchesPage: /Dune faction quiz/i.test(llms) &&
    /which Dune faction are you/i.test(llms) &&
    /Spacing Guild/i.test(llms),
  llmsNoOldPositioning: !/(field dossier|Caladan|Giedi Prime|Paid passes|Checkout endpoint)/i.test(llms),
}

console.log(JSON.stringify({ checks, wordCount: words.length }, null, 2))

if (Object.values(checks).some((value) => value !== true)) {
  process.exit(1)
}
