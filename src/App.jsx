import { useEffect, useMemo, useState } from 'react'
import DOMPurify from 'dompurify'
import { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signInWithPopup, signOut } from 'firebase/auth'
import { auth, firebaseConfigured, googleProvider } from './firebase'
import { removeLink, saveLink, subscribeToLinks, updateLink } from './links'
import { downloadExport, exportJson, exportMarkdown } from './export'
import './App.css'

const STATUS_FILTERS = [
  { id: 'all', label: 'Todos' },
  { id: 'unread', label: 'Não lidos' },
  { id: 'reading', label: 'Lendo' },
  { id: 'read', label: 'Lidos' },
  { id: 'archived', label: 'Arquivados' },
]

function Icon({ name, size = 20 }) {
  const paths = {
    book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21z"/><path d="M4 5.5v13A2.5 2.5 0 0 1 6.5 16H20"/></>,
    plus: <><path d="M12 5v14M5 12h14"/></>, search: <><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/></>,
    tag: <><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V4h9l8.6 6.6a2 2 0 0 1 0 2.8Z"/><circle cx="7.5" cy="8" r="1"/></>,
    export: <><path d="M12 3v12m-5-5 5 5 5-5"/><path d="M5 17v4h14v-4"/></>,
    star: <path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z"/>,
    check: <><path d="m5 12 4 4L19 6"/></>, external: <><path d="M14 4h6v6m-11 4L20 4"/><path d="M18 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h6"/></>,
    close: <><path d="m18 6-12 12M6 6l12 12"/></>, back: <><path d="m15 18-6-6 6-6"/></>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16"/></>, logout: <><path d="M10 17l5-5-5-5m5 5H3"/><path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  }
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>
}

function AuthScreen() {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (mode === 'signup') await createUserWithEmailAndPassword(auth, email, password)
      else await signInWithEmailAndPassword(auth, email, password)
    } catch (e) { setError(authMessage(e)) } finally { setBusy(false) }
  }

  async function googleLogin() {
    setError('')
    try { await signInWithPopup(auth, googleProvider) } catch (e) { setError(authMessage(e)) }
  }

  return <main className="auth-page"><section className="auth-card">
    <BrandMark />
    <p className="eyebrow">SUA BIBLIOTECA PESSOAL</p>
    <h1>Guarde agora.<br /><em>Leia com calma.</em></h1>
    <p className="auth-copy">Seus links importantes, organizados em um só lugar.</p>
    {!firebaseConfigured ? <div className="setup-note"><strong>Falta conectar o Firebase</strong><span>Configure as variáveis VITE_FIREBASE_* no arquivo .env.local. Veja o README para os passos.</span></div> : <>
      <div className="auth-switch"><button className={mode === 'login' ? 'selected' : ''} onClick={() => setMode('login')}>Entrar</button><button className={mode === 'signup' ? 'selected' : ''} onClick={() => setMode('signup')}>Criar conta</button></div>
      <form className="auth-form" onSubmit={submit}>
        <label>Email<input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <label>Senha<input type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength="6" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button button-primary button-full" disabled={busy}>{busy ? 'Aguarde…' : mode === 'signup' ? 'Criar conta' : 'Entrar na biblioteca'}</button>
      </form>
      <div className="auth-divider"><span>ou</span></div>
      <button className="button button-outline button-full" onClick={googleLogin}><span className="google-g">G</span> Continuar com Google</button>
    </>}
    <p className="auth-foot">Seus links ficam privados e sincronizados entre seus dispositivos.</p>
  </section><div className="auth-decoration"><span>01</span><span>uma ideia de cada vez</span></div></main>
}

function BrandMark() { return <div className="brand-mark" aria-label="Folio"><span>f</span><i /></div> }
function authMessage(error) {
  const messages = {
    'auth/invalid-credential': 'Email ou senha incorretos.',
    'auth/email-already-in-use': 'Este email já possui uma conta.',
    'auth/weak-password': 'Use uma senha com pelo menos 6 caracteres.',
    'auth/popup-closed-by-user': 'A janela de autenticação foi fechada.',
    'auth/operation-not-allowed': 'Ative este método de login no Firebase Authentication.',
  }
  return messages[error.code] || 'Não foi possível autenticar. Confira sua conexão e tente novamente.'
}

function App() {
  const [user, setUser] = useState(undefined)
  const [links, setLinks] = useState([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState('library')
  const [statusFilter, setStatusFilter] = useState('all')
  const [tagFilter, setTagFilter] = useState('')
  const [search, setSearch] = useState('')
  const [saveOpen, setSaveOpen] = useState(false)
  const [readerLink, setReaderLink] = useState(null)
  const [notice, setNotice] = useState('')
  const [mobileNav, setMobileNav] = useState(false)
  useEffect(() => auth ? onAuthStateChanged(auth, (nextUser) => {
    setUser(nextUser)
    setLoading(Boolean(nextUser))
    if (!nextUser) setLinks([])
  }) : undefined, [])
  useEffect(() => {
    if (!user) return undefined
    return subscribeToLinks(user.uid, (items) => { setLinks(items); setLoading(false) }, () => { setLoading(false); showNotice('Não foi possível carregar sua biblioteca.') })
  }, [user])
  useEffect(() => {
    if (!notice) return undefined
    const timer = setTimeout(() => setNotice(''), 3800)
    return () => clearTimeout(timer)
  }, [notice])

  function showNotice(message) { setNotice(message) }
  const tags = useMemo(() => [...new Set(links.flatMap((link) => link.tags || []))].sort((a, b) => a.localeCompare(b, 'pt-BR')), [links])
  const counts = useMemo(() => ({ all: links.filter((l) => l.status !== 'archived').length, unread: links.filter((l) => l.status === 'unread').length, reading: links.filter((l) => l.status === 'reading').length, read: links.filter((l) => l.status === 'read').length, archived: links.filter((l) => l.status === 'archived').length }), [links])
  const filteredLinks = useMemo(() => links.filter((link) => {
    if (view === 'favorites' && !link.favorite) return false
    if (view === 'tags' && tagFilter && !link.tags?.includes(tagFilter)) return false
    if (view !== 'favorites' && view !== 'tags' && statusFilter !== 'all' && link.status !== statusFilter) return false
    if (view !== 'favorites' && view !== 'tags' && statusFilter === 'all' && link.status === 'archived') return false
    if (tagFilter && view !== 'tags' && !link.tags?.includes(tagFilter)) return false
    const needle = search.trim().toLocaleLowerCase('pt-BR')
    return !needle || `${link.title || ''} ${link.domain || ''} ${link.url} ${(link.tags || []).join(' ')}`.toLocaleLowerCase('pt-BR').includes(needle)
  }), [links, view, statusFilter, tagFilter, search])

  async function mutateLink(link, patch) {
    try {
      await updateLink(user.uid, link.id, patch)
      if (readerLink?.id === link.id) setReaderLink((current) => ({ ...current, ...patch }))
      return true
    } catch { showNotice('Não foi possível atualizar este link.'); return false }
  }
  async function openReader(link) {
    setReaderLink({ ...link, loading: true, contentHtml: '' })
    setView('reader')
    if (link.status === 'unread') mutateLink(link, { status: 'reading' })
    const endpoint = import.meta.env.VITE_WORKER_URL
    if (!endpoint) {
      setReaderLink({ ...link, loading: false, error: 'Configure VITE_WORKER_URL para ativar a extração de artigos.' })
      return
    }
    try {
      const token = await user.getIdToken()
      const response = await fetch(`${endpoint.replace(/\/$/, '')}/extract`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ url: link.url }) })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || 'Não foi possível extrair o conteúdo.')
      setReaderLink({ ...link, loading: false, contentHtml: DOMPurify.sanitize(payload.contentHtml || ''), article: payload })
    } catch (error) {
      setReaderLink({ ...link, loading: false, error: error.message || 'Não foi possível extrair este link.' })
    }
  }
  async function markRead(link) {
    const updated = await mutateLink(link, { status: 'read' })
    if (!updated) return
    if (readerLink) setReaderLink((current) => ({ ...current, status: 'read' }))
    showNotice('Link marcado como lido.')
  }
  async function archiveLink(link) {
    const restoring = link.status === 'archived'
    const updated = await mutateLink(link, { status: restoring ? 'unread' : 'archived' })
    if (!updated) return
    showNotice(restoring ? 'Link restaurado como não lido.' : 'Link arquivado.')
  }
  async function deleteLink(link) {
    if (!window.confirm('Excluir este link da sua biblioteca?')) return
    try { await removeLink(user.uid, link.id); setReaderLink(null); setView('library'); showNotice('Link excluído.') } catch { showNotice('Não foi possível excluir este link.') }
  }

  if (!firebaseConfigured) return <AuthScreen />
  if (user === undefined) return <div className="app-loading"><BrandMark /><span>Preparando sua biblioteca…</span></div>
  if (!user) return <AuthScreen />

  const pageTitle = view === 'tags' ? 'Tags' : view === 'favorites' ? 'Favoritos' : statusFilter === 'all' ? 'Sua biblioteca' : STATUS_FILTERS.find((item) => item.id === statusFilter)?.label
  const returnToLibrary = () => { setView('library'); setReaderLink(null) }

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
      <div className="sidebar-brand"><BrandMark /><span>folio</span></div>
      <div className="sidebar-label">BIBLIOTECA</div>
      <nav className="side-nav" aria-label="Navegação principal">
        <button className={view === 'library' && statusFilter === 'all' ? 'nav-item active' : 'nav-item'} onClick={() => { setMobileNav(false); setView('library'); setStatusFilter('all'); setTagFilter('') }}><Icon name="book"/><span>Todos os links</span><small>{counts.all}</small></button>
        <button className={view === 'library' && statusFilter === 'unread' ? 'nav-item active' : 'nav-item'} onClick={() => { setMobileNav(false); setView('library'); setStatusFilter('unread'); setTagFilter('') }}><span className="nav-dot ochre"/><span>Não lidos</span><small>{counts.unread}</small></button>
        <button className={view === 'library' && statusFilter === 'reading' ? 'nav-item active' : 'nav-item'} onClick={() => { setMobileNav(false); setView('library'); setStatusFilter('reading'); setTagFilter('') }}><Icon name="clock"/><span>Lendo</span><small>{counts.reading}</small></button>
        <button className={view === 'favorites' ? 'nav-item active' : 'nav-item'} onClick={() => { setMobileNav(false); setView('favorites'); setTagFilter('') }}><Icon name="star"/><span>Favoritos</span><small>{links.filter((link) => link.favorite).length}</small></button>
        <button className={view === 'library' && statusFilter === 'archived' ? 'nav-item active' : 'nav-item'} onClick={() => { setMobileNav(false); setView('library'); setStatusFilter('archived'); setTagFilter('') }}><span className="nav-dot muted"/><span>Arquivados</span><small>{counts.archived}</small></button>
      </nav>
      <div className="sidebar-label tag-label">SUAS TAGS <button aria-label="Ver todas as tags" onClick={() => { setMobileNav(false); setView('tags'); setTagFilter('') }}><Icon name="plus" size={15}/></button></div>
      <nav className="tag-nav" aria-label="Tags">{tags.slice(0, 7).map((tag) => <button className={tagFilter === tag ? 'tag-nav-item active' : 'tag-nav-item'} key={tag} onClick={() => { setMobileNav(false); setView('library'); setStatusFilter('all'); setTagFilter(tag) }}><span>#</span>{tag}<small>{links.filter((link) => link.tags?.includes(tag)).length}</small></button>)}{!tags.length && <p className="empty-tags">Suas tags aparecem aqui.</p>}</nav>
      <div className="sidebar-bottom"><div className="user-avatar">{(user.displayName || user.email || 'L').slice(0, 1).toUpperCase()}</div><div className="user-info"><strong>{user.displayName || 'Minha conta'}</strong><span>{user.email}</span></div><button className="icon-button logout-button" title="Sair" aria-label="Sair" onClick={() => signOut(auth)}><Icon name="logout" size={18}/></button></div>
    </aside>
    {mobileNav && <button className="nav-scrim" aria-label="Fechar menu" onClick={() => setMobileNav(false)} />}

    <main className="main-area">
      {view === 'reader' && readerLink ? <ReaderView link={readerLink} onBack={returnToLibrary} onRead={() => markRead(readerLink)} onArchive={() => archiveLink(readerLink)} onDelete={() => deleteLink(readerLink)} onFavorite={() => mutateLink(readerLink, { favorite: !readerLink.favorite })} /> : <>
        <header className="topbar"><button className="icon-button mobile-menu" aria-label="Abrir menu" onClick={() => setMobileNav(true)}><Icon name="menu"/></button><div className="breadcrumbs">Minha biblioteca <span>/</span> <strong>{view === 'tags' && tagFilter ? `#${tagFilter}` : pageTitle}</strong></div><div className="topbar-actions"><button className="button button-outline export-button" onClick={() => setView('export')}><Icon name="export" size={17}/> Exportar</button><button className="button button-primary save-top" onClick={() => setSaveOpen(true)}><Icon name="plus" size={18}/> Salvar link</button></div></header>
        {view === 'export' ? <ExportPanel links={links} onBack={returnToLibrary} /> : view === 'tags' ? <TagsPage tags={tags} links={links} selected={tagFilter} onSelect={(tag) => setTagFilter(tag)} onOpen={(link) => openReader(link)} /> : <section className="library-page">
          <div className="page-heading"><div><p className="eyebrow">UM LUGAR PARA VOLTAR</p><h1>{tagFilter ? `#${tagFilter}` : pageTitle}</h1><p className="page-subtitle">{view === 'favorites' ? 'Os links que você quer encontrar de novo.' : statusFilter === 'all' ? 'Tudo que vale a pena ler, no seu tempo.' : `Links ${pageTitle?.toLocaleLowerCase('pt-BR')}.`}</p></div><div className="total-count"><strong>{filteredLinks.length.toString().padStart(2, '0')}</strong><span>{filteredLinks.length === 1 ? 'LINK' : 'LINKS'}</span></div></div>
          <div className="library-controls"><label className="search-box"><Icon name="search" size={18}/><input type="search" placeholder="Buscar por título, domínio ou tag…" value={search} onChange={(e) => setSearch(e.target.value)} /><kbd>⌘ K</kbd></label>{tagFilter && <button className="filter-pill" onClick={() => setTagFilter('')}>#{tagFilter}<Icon name="close" size={14}/></button>}</div>
          {view !== 'favorites' && <div className="filter-row" role="group" aria-label="Filtrar por status">{STATUS_FILTERS.map((item) => <button key={item.id} className={statusFilter === item.id ? 'filter-chip selected' : 'filter-chip'} onClick={() => { setStatusFilter(item.id); setTagFilter('') }}>{item.label}{item.id === 'unread' && <span>{counts.unread}</span>}</button>)}</div>}
          {loading ? <div className="loading-state"><span className="spinner"/>Carregando seus links…</div> : filteredLinks.length ? <div className="link-list">{filteredLinks.map((link, index) => <LinkCard key={link.id} link={link} index={index} onOpen={() => openReader(link)} onFavorite={() => mutateLink(link, { favorite: !link.favorite })} onRead={() => markRead(link)} onArchive={() => archiveLink(link)} />)}</div> : <EmptyState search={search} onSave={() => setSaveOpen(true)} />}
          <div className="list-footer"><span>Feito para ler com calma.</span><span>{links.length} {links.length === 1 ? 'link salvo' : 'links salvos'}</span></div>
        </section>}
      </>}
    </main>
    <nav className={`mobile-bottom-nav ${view === 'reader' || view === 'export' ? 'nav-hidden' : ''}`} aria-label="Atalhos">
      <button className={view === 'library' || view === 'favorites' ? 'active' : ''} onClick={() => { setView('library'); setStatusFilter('all'); setTagFilter('') }}><Icon name="book" size={19}/><span>Biblioteca</span></button>
      <button className={view === 'tags' ? 'active' : ''} onClick={() => { setView('tags'); setTagFilter('') }}><Icon name="tag" size={19}/><span>Tags</span></button>
      <button onClick={() => setSaveOpen(true)}><Icon name="plus" size={20}/><span>Salvar</span></button>
    </nav>
    {saveOpen && <SaveDialog user={user} tags={tags} onClose={() => setSaveOpen(false)} onSaved={(message) => { setSaveOpen(false); setView('library'); setStatusFilter('all'); showNotice(message) }} />}
    {notice && <div className="toast" role="status"><Icon name="check" size={17}/>{notice}</div>}
  </div>
}

function LinkCard({ link, index, onOpen, onFavorite, onRead, onArchive }) {
  const date = link.createdAt?.toDate ? link.createdAt.toDate() : null
  const day = date ? new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' }).format(date) : 'Agora'
  return <article className={`link-card ${link.status === 'read' ? 'is-read' : ''}`} style={{ animationDelay: `${Math.min(index * 45, 220)}ms` }}>
    <button className="card-main" onClick={onOpen} aria-label={`Abrir ${link.title || link.domain}`}><div className="card-meta"><span className={`status-mark ${link.status}`} /> <span>{link.domain}</span><span className="meta-sep">·</span><span>{day}</span>{link.status === 'read' && <span className="read-label">Lido</span>}</div><h2>{link.title || link.url}</h2><p className="card-url">{link.url}</p>{link.tags?.length > 0 && <div className="card-tags">{link.tags.map((tag) => <span key={tag}>#{tag}</span>)}</div>}</button>
    <div className="card-actions"><button className={`icon-button favorite-action ${link.favorite ? 'is-favorite' : ''}`} aria-label={link.favorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'} title={link.favorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'} onClick={onFavorite}><Icon name="star" size={18}/></button>{link.status !== 'read' && <button className="icon-button" aria-label="Marcar como lido" title="Marcar como lido" onClick={onRead}><Icon name="check" size={18}/></button>}<button className="icon-button archive-action" aria-label={link.status === 'archived' ? 'Restaurar link' : 'Arquivar link'} title={link.status === 'archived' ? 'Restaurar link' : 'Arquivar link'} onClick={onArchive}><span>{link.status === 'archived' ? '↙' : '↗'}</span></button></div>
  </article>
}

function EmptyState({ search, onSave }) { return <div className="empty-state"><div className="empty-illustration"><span>f</span><i>✳</i></div><p className="eyebrow">{search ? 'NENHUM RESULTADO' : 'SUA PRÓXIMA LEITURA COMEÇA AQUI'}</p><h2>{search ? 'Não encontramos esse link.' : 'Sua biblioteca está começando.'}</h2><p>{search ? 'Tente buscar por outro título, domínio ou tag.' : 'Salve aquele artigo interessante para ler quando tiver um momento.'}</p>{!search && <button className="button button-primary" onClick={onSave}><Icon name="plus" size={17}/> Salvar primeiro link</button>}</div> }

function SaveDialog({ user, tags: existingTags, onClose, onSaved }) {
  const [url, setUrl] = useState('')
  const [title, setTitle] = useState('')
  const [tagsText, setTagsText] = useState('')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const workerUrl = import.meta.env.VITE_WORKER_URL
  async function lookupMetadata(value) {
    if (!workerUrl || !value) return
    try {
      const token = await user.getIdToken()
      const response = await fetch(`${workerUrl.replace(/\/$/, '')}/metadata`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ url: value }) })
      const result = await response.json()
      if (response.ok) { if (result.title) setTitle((current) => current || result.title); setStatus('Detalhes do link encontrados.') }
      else setStatus(result.error || 'Não foi possível encontrar o título automaticamente. Você pode digitá-lo.')
    } catch { setStatus('Não foi possível buscar o título. Você pode digitá-lo.') }
  }
  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    try {
      const parsed = new URL(url.trim())
      if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Use um endereço iniciado por http:// ou https://.')
      const domain = parsed.hostname.replace(/^www\./, '')
      const cleanTags = [...new Set(tagsText.split(/[\n,]/).map((tag) => tag.trim().replace(/^#/, '').toLocaleLowerCase('pt-BR')).filter(Boolean))]
      await saveLink(user.uid, { url: parsed.href, domain, title: title.trim(), tags: cleanTags })
      onSaved('Link salvo na biblioteca.')
    } catch (error) { setStatus(error.message || 'Não foi possível salvar este link.') } finally { setBusy(false) }
  }
  return <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}><section className="save-modal" role="dialog" aria-modal="true" aria-labelledby="save-title"><div className="modal-head"><div><p className="eyebrow">GUARDAR PARA DEPOIS</p><h2 id="save-title">Salvar link</h2></div><button className="icon-button" aria-label="Fechar" onClick={onClose}><Icon name="close"/></button></div><form onSubmit={submit} className="save-form"><label>Endereço do link<input autoFocus type="url" inputMode="url" placeholder="https://…" value={url} onChange={(e) => setUrl(e.target.value)} onBlur={(e) => lookupMetadata(e.target.value.trim())} required /></label><label>Título <span className="optional">opcional</span><input type="text" placeholder="O que você vai ler?" value={title} onChange={(e) => setTitle(e.target.value)} /></label><label>Tags <span className="optional">separadas por vírgula</span><input list="saved-tags" type="text" placeholder="design, ideias, trabalho" value={tagsText} onChange={(e) => setTagsText(e.target.value)} /><datalist id="saved-tags">{existingTags.map((tag) => <option key={tag} value={tag}/>)}</datalist></label>{status && <p className="inline-message" role="status">{status}</p>}<div className="modal-actions"><button type="button" className="button button-quiet" onClick={onClose}>Cancelar</button><button className="button button-primary" disabled={busy}><Icon name="plus" size={17}/>{busy ? 'Salvando…' : 'Salvar na biblioteca'}</button></div></form></section></div>
}

function ReaderView({ link, onBack, onRead, onArchive, onDelete, onFavorite }) {
  const article = link.article || {}
  const [fontScale, setFontScale] = useState(1)
  const [theme, setTheme] = useState('paper')
  return <section className={`reader-page reader-${theme}`}><header className="reader-toolbar"><button className="button button-quiet" onClick={onBack}><Icon name="back" size={18}/> Biblioteca</button><div className="reader-actions"><button className={`icon-button favorite-action ${link.favorite ? 'is-favorite' : ''}`} aria-label="Favorito" onClick={onFavorite}><Icon name="star"/></button><button className="button button-outline" onClick={onArchive}>{link.status === 'archived' ? 'Restaurar' : 'Arquivar'}</button><a className="button button-outline" href={link.url} target="_blank" rel="noreferrer"><Icon name="external" size={16}/> Abrir original</a></div></header>
    <div className="reader-settings"><div className="theme-switch" aria-label="Tema de leitura"><button className={theme === 'paper' ? 'active' : ''} onClick={() => setTheme('paper')}>Papel</button><button className={theme === 'sepia' ? 'active' : ''} onClick={() => setTheme('sepia')}>Sépia</button><button className={theme === 'dark' ? 'active' : ''} onClick={() => setTheme('dark')}>Escuro</button></div><div className="font-controls"><span>A</span><button aria-label="Diminuir fonte" onClick={() => setFontScale((scale) => Math.max(.85, scale - .1))}>−</button><button aria-label="Aumentar fonte" onClick={() => setFontScale((scale) => Math.min(1.3, scale + .1))}>+</button></div></div>
    {link.loading ? <div className="reader-loading"><span className="spinner"/><p>Preparando um espaço tranquilo para leitura…</p></div> : link.error ? <div className="reader-error"><span className="error-mark">!</span><p className="eyebrow">NÃO FOI POSSÍVEL EXTRAIR O ARTIGO</p><h1>Este link não pode ser exibido em modo leitura.</h1><p>{link.error}</p><a className="button button-primary" href={link.url} target="_blank" rel="noreferrer"><Icon name="external" size={17}/> Abrir link original</a></div> : <article className="reader-article" style={{ '--reader-scale': fontScale }}><p className="reader-domain">{article.siteName || link.domain} <span>·</span> MODO LEITURA</p><h1>{article.title || link.title}</h1>{article.byline && <p className="reader-byline">Por {article.byline}</p>}{article.excerpt && <p className="reader-excerpt">{article.excerpt}</p>}<div className="reader-divider"/><div className="article-content" dangerouslySetInnerHTML={{ __html: link.contentHtml }} /><div className="reader-end"><span>✳</span><p>Você chegou ao fim.</p></div><div className="reader-finish"><button className="button button-primary button-full" onClick={onRead}><Icon name="check" size={18}/>{link.status === 'read' ? 'Lido' : 'Marcar como lido'}</button><a className="button button-outline button-full" href={link.url} target="_blank" rel="noreferrer">Abrir no navegador externo</a><button className="text-button danger-text" onClick={onDelete}>Excluir link</button></div></article>}
  </section>
}

function TagsPage({ tags, links, selected, onSelect, onOpen }) {
  return <section className="tags-page"><div className="page-heading"><div><p className="eyebrow">ORGANIZE DO SEU JEITO</p><h1>Suas tags</h1><p className="page-subtitle">Um fio para encontrar suas ideias de novo.</p></div><div className="total-count"><strong>{tags.length.toString().padStart(2, '0')}</strong><span>TAGS</span></div></div><div className="tags-layout"><div className="tag-cloud">{tags.length ? tags.map((tag, index) => <button key={tag} className={`tag-card ${selected === tag ? 'selected' : ''}`} style={{ animationDelay: `${index * 40}ms` }} onClick={() => onSelect(selected === tag ? '' : tag)}><span className="tag-hash">#</span><strong>{tag}</strong><small>{links.filter((link) => link.tags?.includes(tag)).length} links</small></button>) : <div className="empty-state"><div className="empty-illustration"><span>#</span></div><h2>Nenhuma tag por enquanto.</h2><p>Adicione tags ao salvar links para organizá-los por assunto.</p></div>}</div>{selected && <div className="tag-results"><h2>Links com #{selected}</h2>{links.filter((link) => link.tags?.includes(selected)).map((link) => <button key={link.id} onClick={() => onOpen(link)}>{link.title || link.url}<span>{link.domain}</span></button>)}</div>}</div></section>
}

function ExportPanel({ links, onBack }) {
  const [done, setDone] = useState('')
  function download(format) {
    const date = new Date().toISOString().slice(0, 10)
    if (format === 'json') downloadExport(exportJson(links), `folio-links-${date}.json`, 'application/json')
    else downloadExport(exportMarkdown(links), `folio-links-${date}.md`, 'text/markdown')
    setDone(format === 'json' ? 'Arquivo JSON baixado.' : 'Arquivo Markdown baixado.')
  }
  return <section className="export-page"><button className="button button-quiet" onClick={onBack}><Icon name="back" size={18}/> Voltar à biblioteca</button><div className="export-heading"><p className="eyebrow">SEUS DADOS, SEMPRE SEUS</p><h1>Leve sua biblioteca.</h1><p>Exporte seus links quando quiser. Os arquivos incluem apenas metadados — nunca o conteúdo dos artigos.</p></div><div className="export-options"><article><span className="file-badge">{ }</span><div><h2>Arquivo JSON</h2><p>Seus links e metadados em formato estruturado.</p></div><button className="button button-outline" onClick={() => download('json')}>Baixar JSON <Icon name="export" size={16}/></button></article><article><span className="file-badge markdown-badge">M↓</span><div><h2>Markdown</h2><p>Uma lista de leitura que funciona em qualquer editor.</p></div><button className="button button-outline" onClick={() => download('markdown')}>Baixar Markdown <Icon name="export" size={16}/></button></article></div>{done && <p className="inline-message" role="status">{done}</p>}<p className="export-count">{links.length} {links.length === 1 ? 'link pronto' : 'links prontos'} para exportar.</p></section>
}

export default App
