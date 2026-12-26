import { createContentLoader } from 'vitepress'

// Keep the search corpus on site. Index prose and headings, never the sample tables.
export default createContentLoader('**/*.md', {
  includeSrc: true,
  transform(pages) {
    return pages.map(({ url, frontmatter, src }) => ({
      url,
      title: frontmatter.title,
      summary: frontmatter.description,
      terms: (src || '').replace(/<script[^>]*>[^]*?<\/script>/g, ' ').replace(/```[^]*?```/g, ' ').replace(/<[^>]+>|\([^)]*https:[^)]*\)/g, ' ')
        .replace(/\s+/g, ' ').trim(),
    }))
  },
})
