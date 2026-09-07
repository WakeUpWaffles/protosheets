import axios from 'axios'

const GITEA_URL = process.env.GITEA_URL // e.g. https://git.example.com
const GITEA_TOKEN = process.env.GITEA_TOKEN // personal access token with repo scope
const GITEA_OWNER = process.env.GITEA_OWNER // repo owner/org
const GITEA_REPO = process.env.GITEA_REPO // repo name

/**
 * Create an issue in the configured Gitea repository.
 * @param {string} title
 * @param {string} body
 * @returns {Promise<object>} the created issue
 */
export async function createGiteaIssue(title, body) {
    if (!GITEA_URL || !GITEA_TOKEN || !GITEA_OWNER || !GITEA_REPO) {
        throw new Error('Gitea webhook is not configured. Set GITEA_URL, GITEA_TOKEN, GITEA_OWNER, GITEA_REPO.')
    }

    const url = `${GITEA_URL.replace(/\/$/, '')}/api/v1/repos/${encodeURIComponent(GITEA_OWNER)}/${encodeURIComponent(GITEA_REPO)}/issues`

    const response = await axios.post(url, { title, body }, {
        headers: {
            Authorization: `token ${GITEA_TOKEN}`,
            'Content-Type': 'application/json'
        },
        timeout: 5000 // fail fast instead of hanging the webhook request
    })

    return response.data
}
