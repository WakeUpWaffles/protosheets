import jsdoc2md from 'jsdoc-to-markdown'
import { writeFile, mkdir } from 'fs/promises'
import { fileURLToPath } from 'url'
import path from 'path'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const docsDir = path.join(__dirname, '..', 'docs')

// module source path -> generated markdown filename
const modules = {
  'constant.js': 'constant.md',
  'functions.js': 'functions.md',
  'sheet.js': 'sheet.md',
  'users.js': 'users.md',
  'data-objects/campaign.js': 'campaign.md',
}

await mkdir(docsDir, { recursive: true })

for (const [source, outputName] of Object.entries(modules)) {
  const markdown = await jsdoc2md.render({ files: path.join(__dirname, source) })
  await writeFile(path.join(docsDir, outputName), markdown)
  console.log(`Generated docs/${outputName}`)
}
