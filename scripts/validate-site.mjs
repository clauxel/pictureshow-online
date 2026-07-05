import { readFileSync, existsSync } from 'node:fs'

const html = readFileSync('public/index.html', 'utf8')
const text = html
  .replace(/<script[\s\S]*?<\/script>/g, ' ')
  .replace(/<style[\s\S]*?<\/style>/g, ' ')
  .replace(/<[^>]+>/g, ' ')
  .toLowerCase()

const words = text.match(/[a-z][a-z-]*/g) || []
const checks = {
  h1: (html.match(/<h1\b/g) || []).length === 1,
  title: /<title>[^<]*picture show/i.test(html),
  description: /<meta name="description" content="[^"]*Picture Show/i.test(html),
  canonical: html.includes('https://pictureshow.online/'),
  ogImage: html.includes('imperial-dossier-hero.jpg'),
  faqSchema: html.includes('FAQPage'),
  webAppSchema: html.includes('WebApplication'),
  noFramework: !/(react|vue|next\.js|tailwind|bootstrap|shadcn)/i.test(html),
  wordCount: words.length >= 1200,
  pictureShowMentions: (text.match(/picture show/g) || []).length >= 6,
  publishedHero: existsSync('public/assets/imperial-dossier-hero.jpg'),
  robots: existsSync('public/robots.txt'),
  sitemap: existsSync('public/sitemap.xml'),
  llms: existsSync('public/llms.txt'),
}

console.log(JSON.stringify({ checks, wordCount: words.length }, null, 2))

if (Object.values(checks).some((value) => value !== true)) {
  process.exit(1)
}
