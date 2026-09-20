import jsdoc2md from 'jsdoc-to-markdown'
import { writeFile, mkdir, readdir } from 'fs/promises'
import { fileURLToPath } from 'url'
import path from 'path'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const docsDir = path.join(__dirname, '..', 'docs', 'back-end')

// Blacklist files to exclude from documentation
const blacklist = new Set([
  'generate-docs.js',
  'gitea.js',
])

// Get all .js files recursively
async function getJsFiles(dir, baseDir = '') {
  const files = []
  const dirBlacklist = new Set(['node_modules', '.git', '.vscode'])
  
  try {
    const entries = await readdir(dir, { withFileTypes: true })

    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name)
      const relativePath = baseDir ? path.join(baseDir, entry.name) : entry.name

      if (entry.isDirectory() && !dirBlacklist.has(entry.name)) {
        files.push(...await getJsFiles(fullPath, relativePath))
      } else if (entry.isFile() && entry.name.endsWith('.js') && !blacklist.has(entry.name)) {
        files.push(relativePath)
      }
    }
  } catch (error) {
    console.error(`Error reading directory ${dir}:`, error.message)
  }

  return files
}

await mkdir(docsDir, { recursive: true })

const jsFiles = await getJsFiles(__dirname)

for (const source of jsFiles) {
  const outputName = source.replace(/\\/g, '-').replace(/\//g, '-').replace(/\.js$/, '.md')
  const filePath = path.join(__dirname, source)
  try {
    const markdown = await jsdoc2md.render({ files: filePath })
    await writeFile(path.join(docsDir, outputName), markdown)
    console.log(`Generated ${outputName}`)
  } catch (error) {
    console.error(`Error processing ${source}:`, error.message)
  }
}
