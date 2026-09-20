import axios from 'axios'
import FormData from 'form-data'

const GITEA_URL = process.env.GITEA_URL // e.g. https://git.example.com
const GITEA_TOKEN = process.env.GITEA_TOKEN // personal access token with repo scope
const GITEA_OWNER = process.env.GITEA_OWNER // repo owner/org
const GITEA_REPO = process.env.GITEA_REPO // repo name

// Default colors used only when a label doesn't already exist in the repo.
const LABEL_COLORS = {
    bug: 'd73a4a',
    feature: '0e8a16',
    other: 'cfd3d7',
    'new intake': 'fbca04'
}

function assertConfigured() {
    if (!GITEA_URL || !GITEA_TOKEN || !GITEA_OWNER || !GITEA_REPO) {
        throw new Error('Gitea webhook is not configured. Set GITEA_URL, GITEA_TOKEN, GITEA_OWNER, GITEA_REPO.')
    }
}

function repoUrl(path) {
    return `${GITEA_URL.replace(/\/$/, '')}/api/v1/repos/${encodeURIComponent(GITEA_OWNER)}/${encodeURIComponent(GITEA_REPO)}${path}`
}

function authHeaders() {
    return { Authorization: `token ${GITEA_TOKEN}` }
}

/**
 * Look up label IDs by name, creating any labels that don't exist yet.
 * @param {string[]} names
 * @returns {Promise<number[]>}
 */
async function resolveLabelIds(names) {
    const { data: existingLabels } = await axios.get(repoUrl('/labels'), {
        headers: authHeaders(),
        timeout: 5000
    })

    const ids = []
    for (const name of names) {
        let label = existingLabels.find(l => l.name.toLowerCase() === name.toLowerCase())
        if (!label) {
            const color = LABEL_COLORS[name.toLowerCase()] || 'ededed'
            const response = await axios.post(repoUrl('/labels'), { name, color }, {
                headers: authHeaders(),
                timeout: 5000
            })
            label = response.data
        }
        ids.push(label.id)
    }
    return ids
}

/**
 * Create an issue in the configured Gitea repository.
 * @param {string} title
 * @param {string} body
 * @param {string[]} labelNames - label names to attach, created if missing
 * @returns {Promise<object>} the created issue
 */
export async function createGiteaIssue(title, body, labelNames = []) {
    assertConfigured()

    const labels = labelNames.length ? await resolveLabelIds(labelNames) : []

    const response = await axios.post(repoUrl('/issues'), { title, body, labels }, {
        headers: {
            ...authHeaders(),
            'Content-Type': 'application/json'
        },
        timeout: 5000 // fail fast instead of hanging the webhook request
    })

    return response.data
}

/**
 * Download a file and attach it to an existing issue.
 * @param {number} issueNumber
 * @param {{name: string, url: string, mimeType?: string}} file
 */
export async function attachFileToIssue(issueNumber, file) {
    assertConfigured()

    const { data: fileBuffer } = await axios.get(file.url, {
        responseType: 'arraybuffer',
        timeout: 15000
    })

    const form = new FormData()
    form.append('attachment', Buffer.from(fileBuffer), { filename: file.name, contentType: file.mimeType })

    await axios.post(repoUrl(`/issues/${issueNumber}/assets`), form, {
        headers: { ...authHeaders(), ...form.getHeaders() },
        params: { name: file.name },
        maxBodyLength: Infinity,
        timeout: 15000
    })
}
