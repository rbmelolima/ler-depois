import { timestampValue } from './links'

const statusLabels = { unread: 'Não lido', reading: 'Lendo', read: 'Lido', archived: 'Arquivado' }

function exportDate(value) {
  const time = timestampValue(value)
  return time ? new Date(time).toISOString() : null
}

function normalize(link) {
  return {
    url: link.url,
    domain: link.domain,
    title: link.title || '',
    tags: link.tags || [],
    status: link.status || 'unread',
    favorite: Boolean(link.favorite),
    createdAt: exportDate(link.createdAt),
    updatedAt: exportDate(link.updatedAt),
  }
}

export function exportJson(links) {
  return JSON.stringify(links.map(normalize), null, 2)
}

export function exportMarkdown(links) {
  const body = links.map((item) => {
    const link = normalize(item)
    const title = link.title || link.url
    const tags = link.tags.length ? ` · ${link.tags.map((tag) => `#${tag}`).join(' ')}` : ''
    const favorite = link.favorite ? ' · Favorito' : ''
    const saved = link.createdAt ? ` · salvo em ${new Date(link.createdAt).toLocaleDateString('pt-BR')}` : ''
    return `- [${title.replaceAll(']', '\\]')}](<${link.url}>) — ${link.domain} · ${statusLabels[link.status] || link.status}${favorite}${tags}${saved}`
  }).join('\n')
  return `# Minha biblioteca\n\n${body}${body ? '\n' : ''}`
}

export function downloadExport(content, filename, type) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
}

