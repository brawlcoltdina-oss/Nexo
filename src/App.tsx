import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  ArrowUpRight,
  Check,
  Clock3,
  LockKeyhole,
  LogOut,
  MessageCircle,
  Search,
  Send,
  Sparkles,
  UserRoundPlus,
  Users,
} from 'lucide-react'
import type { User } from '@supabase/supabase-js'
import type { Database } from './lib/database.types'
import { isSupabaseConfigured, supabase } from './lib/supabase'
import './App.css'

type Profile = Database['public']['Tables']['profiles']['Row']
type FriendRequest = Database['public']['Tables']['friend_requests']['Row']
type Membership = Database['public']['Tables']['conversation_members']['Row']
type Message = Database['public']['Tables']['messages']['Row']
type View = 'messages' | 'discover'
type ActiveConversation = { id: string; otherUser: Profile }
const siteBase = import.meta.env.BASE_URL

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')

function SetupScreen() {
  return (
    <main className="setup-page">
      <a className="brand setup-brand" href={siteBase} aria-label="NEXO accueil">
        <span className="brand-mark">n</span>
        <span>NEXO</span>
      </a>
      <section className="setup-card">
        <div className="setup-icon"><LockKeyhole size={23} /></div>
        <p className="eyebrow">On prépare ton espace</p>
        <h1>Connectons NEXO à Supabase</h1>
        <p className="setup-copy">
          Supabase gérera les comptes, les profils et les messages. Il te faut
          ton propre projet gratuit pour continuer.
        </p>
        <ol className="setup-steps">
          <li><span>1</span><div><strong>Crée ton projet</strong><small>Va sur <a href="https://supabase.com/dashboard" target="_blank" rel="noreferrer">supabase.com/dashboard</a> et choisis « New project ».</small></div></li>
          <li><span>2</span><div><strong>Ajoute les tables sécurisées</strong><small>Copie le contenu de <code>supabase/schema.sql</code> dans le SQL Editor de ton projet, puis clique sur Run.</small></div></li>
          <li><span>3</span><div><strong>Ajoute les clés au projet</strong><small>Copie <code>.env.example</code> vers <code>.env.local</code>, puis remplis l’URL et la clé anon depuis Project Settings → API Keys.</small></div></li>
          <li><span>4</span><div><strong>Lance NEXO</strong><small>Dans le terminal, exécute <code>npm run dev</code> et actualise cette page.</small></div></li>
        </ol>
        <p className="setup-note">Ne partage jamais ta clé <code>service_role</code>. NEXO utilise uniquement la clé publique anon et les politiques RLS.</p>
      </section>
      <p className="setup-foot">Un petit pas à la fois. Ton projet reste à toi. <a href="https://supabase.com/pricing" target="_blank" rel="noreferrer">Voir les limites du forfait gratuit</a></p>
    </main>
  )
}

function AuthScreen() {
  const [mode, setMode] = useState<'signup' | 'login'>('signup')
  const [displayName, setDisplayName] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!supabase) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      if (mode === 'signup') {
        const { error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { display_name: displayName.trim(), username: username.trim() } },
        })
        if (signUpError) throw signUpError
        setNotice('Compte créé ! Vérifie ta boîte mail pour confirmer ton adresse.')
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
        if (signInError) throw signInError
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Une erreur est survenue. Réessaie.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-page">
      <a className="brand auth-brand" href={siteBase} aria-label="NEXO accueil">
        <span className="brand-mark">n</span><span>NEXO</span>
      </a>
      <div className="auth-layout">
        <section className="auth-intro">
          <span className="intro-tag"><Sparkles size={14} /> TON CERCLE, À TA FAÇON</span>
          <h1>Les bonnes<br />conversations<br /><span>commencent ici.</span></h1>
          <p>Retrouve tes amis, fais de nouvelles rencontres et garde le lien, simplement.</p>
          <div className="intro-orbit orbit-one" /><div className="intro-orbit orbit-two" />
          <div className="intro-bubble bubble-one">👋</div><div className="intro-bubble bubble-two">✦</div>
        </section>
        <section className="auth-card">
          <div className="auth-card-heading">
            <p className="eyebrow">{mode === 'signup' ? 'BIENVENUE DANS TON CERCLE' : 'CONTENT DE TE REVOIR'}</p>
            <h2>{mode === 'signup' ? 'Crée ton compte' : 'Connecte-toi'}</h2>
            <p>{mode === 'signup' ? 'Ça prend moins d’une minute.' : 'Retrouve tes conversations.'}</p>
          </div>
          <form onSubmit={submit} className="auth-form">
            {mode === 'signup' && (
              <>
                <label>Ton prénom<input required maxLength={60} value={displayName} onChange={(event) => setDisplayName(event.target.value)} placeholder="Camille" autoComplete="name" /></label>
                <label>Ton pseudo<input required minLength={3} maxLength={24} pattern="[A-Za-z0-9_]+" value={username} onChange={(event) => setUsername(event.target.value.replace(/[^A-Za-z0-9_]/g, ''))} placeholder="camille_23" autoComplete="username" /><small>3 à 24 caractères : lettres, chiffres et _</small></label>
              </>
            )}
            <label>Adresse e-mail<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="toi@exemple.fr" autoComplete="email" /></label>
            <label>Mot de passe<input required minLength={8} type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="8 caractères minimum" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} /></label>
            {error && <p className="form-message form-error" role="alert">{error}</p>}
            {notice && <p className="form-message form-success" role="status">{notice}</p>}
            <button className="primary-button auth-submit" type="submit" disabled={busy}>
              {busy ? 'Un instant…' : mode === 'signup' ? 'Créer mon compte' : 'Se connecter'} <ArrowUpRight size={17} />
            </button>
          </form>
          <p className="auth-switch">
            {mode === 'signup' ? 'Déjà parmi nous ?' : 'Pas encore de compte ?'}{' '}
            <button type="button" onClick={() => { setMode(mode === 'signup' ? 'login' : 'signup'); setError(''); setNotice('') }}>
              {mode === 'signup' ? 'Se connecter' : 'Créer un compte'}
            </button>
          </p>
          <p className="privacy-note"><LockKeyhole size={13} /> Tes données sont protégées et ne sont jamais vendues.</p>
        </section>
      </div>
      <footer className="auth-footer"><span>© 2026 NEXO</span><span>FAIT POUR RESTER EN LIEN</span></footer>
    </main>
  )
}

function App() {
  const [user, setUser] = useState<User | null>(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [requests, setRequests] = useState<FriendRequest[]>([])
  const [memberships, setMemberships] = useState<Membership[]>([])
  const [view, setView] = useState<View>('messages')
  const [activeConversation, setActiveConversation] = useState<ActiveConversation | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [messageDraft, setMessageDraft] = useState('')
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const showError = useCallback((caught: unknown, fallback: string) => {
    setError(caught instanceof Error ? caught.message : fallback)
  }, [])

  useEffect(() => {
    const client = supabase
    if (!client) return
    let active = true
    client.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return
      if (sessionError) setError(sessionError.message)
      setUser(data.session?.user ?? null)
      setAuthLoading(false)
    })
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      setError('')
      if (!session) {
        setProfiles([])
        setRequests([])
        setMemberships([])
        setActiveConversation(null)
        setMessages([])
      }
    })
    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  const loadWorkspace = useCallback(async () => {
    if (!supabase || !user) return
    const [profilesResult, requestsResult, membershipsResult] = await Promise.all([
      supabase.from('profiles').select('*').order('display_name'),
      supabase.from('friend_requests').select('*').or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`),
      supabase.from('conversation_members').select('*'),
    ])
    if (profilesResult.error) throw profilesResult.error
    if (requestsResult.error) throw requestsResult.error
    if (membershipsResult.error) throw membershipsResult.error
    setProfiles(profilesResult.data)
    setRequests(requestsResult.data)
    setMemberships(membershipsResult.data)
  }, [user])

  useEffect(() => {
    if (!user) return
    let active = true
    loadWorkspace().catch((caught: unknown) => {
      if (active) showError(caught, 'Impossible de charger ton espace.')
    })
    return () => { active = false }
  }, [loadWorkspace, showError, user])

  useEffect(() => {
    const client = supabase
    if (!client || !activeConversation) return
    let active = true
    const conversationId = activeConversation.id
    client.from('messages').select('*').eq('conversation_id', conversationId).order('created_at')
      .then(({ data, error: queryError }) => {
        if (!active) return
        if (queryError) setError(queryError.message)
        else setMessages(data)
      })
    const channel = client.channel(`messages:${conversationId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${conversationId}`,
      }, (payload) => {
        const message = payload.new as Message
        setMessages((current) => current.some((item) => item.id === message.id) ? current : [...current, message])
      })
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setError('La connexion temps réel a échoué. Vérifie que la table messages est activée dans Supabase Realtime.')
        }
      })
    return () => {
      active = false
      void client.removeChannel(channel)
    }
  }, [activeConversation])

  const currentProfile = profiles.find((profile) => profile.id === user?.id)
  const friends = useMemo(() => requests
    .filter((request) => request.status === 'accepted')
    .map((request) => profiles.find((profile) => profile.id === (request.sender_id === user?.id ? request.recipient_id : request.sender_id)))
    .filter((profile): profile is Profile => profile !== undefined), [profiles, requests, user])
  const incomingRequests = requests.filter((request) => request.status === 'pending' && request.recipient_id === user?.id)
  const friendIds = new Set(friends.map((friend) => friend.id))
  const requestByProfile = new Map(requests.map((request) => [
    request.sender_id === user?.id ? request.recipient_id : request.sender_id,
    request,
  ]))
  const conversations = memberships
    .filter((membership) => membership.user_id === user?.id)
    .map((membership) => {
      const otherMember = memberships.find((candidate) =>
        candidate.conversation_id === membership.conversation_id && candidate.user_id !== user?.id)
      const otherUser = profiles.find((profile) => profile.id === otherMember?.user_id)
      return otherUser ? { id: membership.conversation_id, otherUser } : null
    })
    .filter((conversation): conversation is ActiveConversation => conversation !== null)
    .filter((conversation, index, list) => list.findIndex((item) => item.id === conversation.id) === index)
  const visibleProfiles = profiles.filter((profile) =>
    profile.id !== user?.id &&
    !friendIds.has(profile.id) &&
    !requestByProfile.has(profile.id) &&
    `${profile.display_name} ${profile.username}`.toLowerCase().includes(search.toLowerCase()))

  const activateConversation = (conversation: ActiveConversation | null) => {
    setMessages([])
    setActiveConversation(conversation)
  }

  const sendFriendRequest = async (profile: Profile) => {
    if (!supabase || !user) return
    setBusy(true)
    setError('')
    try {
      const { error: requestError } = await supabase.from('friend_requests')
        .insert({ sender_id: user.id, recipient_id: profile.id })
      if (requestError) throw requestError
      await loadWorkspace()
    } catch (caught) {
      showError(caught, 'La demande n’a pas pu être envoyée.')
    } finally {
      setBusy(false)
    }
  }

  const respondToRequest = async (request: FriendRequest, accepted: boolean) => {
    if (!supabase) return
    setBusy(true)
    setError('')
    try {
      const { error: requestError } = await supabase.from('friend_requests')
        .update({ status: accepted ? 'accepted' : 'declined', updated_at: new Date().toISOString() })
        .eq('id', request.id)
        .select('id')
        .single()
      if (requestError) throw requestError
      await loadWorkspace()
    } catch (caught) {
      showError(caught, 'La réponse n’a pas pu être enregistrée.')
    } finally {
      setBusy(false)
    }
  }

  const signOut = async () => {
    if (!supabase) return
    const { error: signOutError } = await supabase.auth.signOut()
    if (signOutError) showError(signOutError, 'La déconnexion a échoué.')
  }

  const openConversation = async (profile: Profile) => {
    if (!supabase) return
    const existing = conversations.find((conversation) => conversation.otherUser.id === profile.id)
    if (existing) {
      activateConversation(existing)
      setView('messages')
      return
    }
    setBusy(true)
    setError('')
    try {
      const { data, error: conversationError } = await supabase.rpc('create_direct_conversation', { other_user_id: profile.id })
      if (conversationError) throw conversationError
      activateConversation({ id: data, otherUser: profile })
      setView('messages')
      await loadWorkspace()
    } catch (caught) {
      showError(caught, 'La conversation n’a pas pu être créée.')
    } finally {
      setBusy(false)
    }
  }

  const sendMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const body = messageDraft.trim()
    if (!supabase || !user || !activeConversation || !body) return
    setBusy(true)
    setError('')
    try {
      const { data, error: messageError } = await supabase.from('messages')
        .insert({ conversation_id: activeConversation.id, sender_id: user.id, body })
        .select('*')
        .single()
      if (messageError) throw messageError
      setMessages((current) => current.some((message) => message.id === data.id) ? current : [...current, data])
      setMessageDraft('')
    } catch (caught) {
      showError(caught, 'Ton message n’a pas pu être envoyé.')
    } finally {
      setBusy(false)
    }
  }

  if (!isSupabaseConfigured) return <SetupScreen />
  if (authLoading) return <main className="loading-screen"><span className="brand-mark">n</span><p>On ouvre ton espace…</p></main>
  if (!user) return <AuthScreen />

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand sidebar-brand" href={siteBase} aria-label="NEXO accueil"><span className="brand-mark">n</span><span>NEXO</span></a>
        <div className="sidebar-label">TON ESPACE</div>
        <nav className="main-nav" aria-label="Navigation principale">
          <button className={view === 'messages' ? 'nav-item active' : 'nav-item'} onClick={() => setView('messages')}><MessageCircle size={18} /><span>Messages</span><span className="nav-count">{conversations.length.toString().padStart(2, '0')}</span></button>
          <button className={view === 'discover' ? 'nav-item active' : 'nav-item'} onClick={() => setView('discover')}><Users size={18} /><span>Découvrir</span></button>
        </nav>
        <div className="sidebar-section-heading"><span>TES CONVERSATIONS</span><span className="tiny-count">{conversations.length}</span></div>
        <div className="conversation-list">
          {conversations.map((conversation) => (
            <button key={conversation.id} className={activeConversation?.id === conversation.id ? 'conversation-link selected' : 'conversation-link'} onClick={() => activateConversation(conversation)}>
              <span className={`avatar avatar-${conversation.otherUser.username.charCodeAt(0) % 5}`}>{initials(conversation.otherUser.display_name)}</span>
              <span className="conversation-name">{conversation.otherUser.display_name}<small>@{conversation.otherUser.username}</small></span>
            </button>
          ))}
          {conversations.length === 0 && <p className="sidebar-empty">Tes nouvelles conversations apparaîtront ici.</p>}
        </div>
        <div className="sidebar-bottom">
          <div className="profile-card">
            <span className="avatar avatar-self">{initials(currentProfile?.display_name || user.email || 'N')}</span>
            <span className="profile-label"><strong>{currentProfile?.display_name || 'Ton profil'}</strong><small>@{currentProfile?.username || 'nexo'}</small></span>
            <button className="icon-button logout-button" title="Se déconnecter" aria-label="Se déconnecter" onClick={() => { void signOut() }}><LogOut size={17} /></button>
          </div>
          <span className="sidebar-legal">NEXO · RESTE EN LIEN, RESTE TOI.</span>
        </div>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div className="breadcrumb"><span>ESPACE PERSO</span><span className="crumb-slash">/</span><strong>{view === 'messages' ? 'MESSAGES' : 'DÉCOUVRIR'}</strong></div>
          <div className="topbar-right"><span className="secure-label"><LockKeyhole size={13} /> ESPACE PRIVÉ</span><button className="top-avatar" title={currentProfile?.display_name}>{initials(currentProfile?.display_name || user.email || 'N')}</button></div>
        </header>

        {error && <div className="global-error" role="alert"><span>{error}</span><button onClick={() => setError('')} aria-label="Fermer">×</button></div>}

        {view === 'discover' ? (
          <section className="discover-page">
            <div className="page-heading">
              <div><p className="eyebrow">AGRANDIS TON CERCLE</p><h1>Des gens à rencontrer<span className="heading-period">.</span></h1><p>Découvre les profils de la communauté et envoie une demande pour faire connaissance.</p></div>
              <span className="heading-art"><Sparkles size={27} /></span>
            </div>
            {incomingRequests.length > 0 && (
              <section className="incoming-panel">
                <div className="section-title-row"><div><p className="eyebrow">TON CERCLE S’AGRANDIT</p><h2>Demandes reçues</h2></div><span className="request-number">{incomingRequests.length.toString().padStart(2, '0')}</span></div>
                <div className="request-list">
                  {incomingRequests.map((request) => {
                    const sender = profiles.find((profile) => profile.id === request.sender_id)
                    if (!sender) return null
                    return <article className="request-card" key={request.id}><span className={`avatar avatar-${sender.username.charCodeAt(0) % 5}`}>{initials(sender.display_name)}</span><div className="request-person"><strong>{sender.display_name}</strong><small>@{sender.username} souhaite se connecter</small></div><button className="accept-button" disabled={busy} onClick={() => void respondToRequest(request, true)}><Check size={15} /> Accepter</button><button className="decline-button" disabled={busy} onClick={() => void respondToRequest(request, false)} aria-label={`Refuser la demande de ${sender.display_name}`}>×</button></article>
                  })}
                </div>
              </section>
            )}
            <div className="section-title-row suggestion-heading"><div><p className="eyebrow">FAIS DE NOUVELLES RENCONTRES</p><h2>Suggestions pour toi</h2></div><span className="suggestion-count">{visibleProfiles.length} PROFIL{visibleProfiles.length === 1 ? '' : 'S'}</span></div>
            <label className="search-field"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Rechercher un nom ou un pseudo…" /><span>⌘ K</span></label>
            <div className="people-grid">
              {visibleProfiles.map((profile, index) => {
                const request = requestByProfile.get(profile.id)
                return <article className="person-card" key={profile.id}>
                  <div className={`person-cover cover-${index % 4}`}><span className="cover-star">✳</span><span className={`avatar person-avatar avatar-${profile.username.charCodeAt(0) % 5}`}>{initials(profile.display_name)}</span></div>
                  <div className="person-content"><div className="person-name-row"><h3>{profile.display_name}</h3><span className="member-tag">MEMBRE</span></div><p className="person-handle">@{profile.username}</p><p className="person-bio">{profile.bio || 'Ici pour faire de nouvelles rencontres.'}</p><button className={request?.status === 'declined' ? 'add-friend-button' : 'add-friend-button'} disabled={busy || request?.status === 'pending'} onClick={() => void sendFriendRequest(profile)}>{request?.status === 'pending' ? <><Clock3 size={15} /> Demande envoyée</> : <><UserRoundPlus size={15} /> Ajouter</>}</button></div>
                </article>
              })}
            </div>
            {visibleProfiles.length === 0 && <div className="empty-state"><span className="empty-icon"><Users size={22} /></span><h3>Pas encore de profils à afficher</h3><p>Les nouveaux membres apparaîtront ici. Réessaie un peu plus tard.</p></div>}
            <p className="discover-footnote"><LockKeyhole size={13} /> Seuls les membres inscrits peuvent voir les profils.</p>
          </section>
        ) : (
          <section className="messages-page">
            <div className="messages-heading"><div><p className="eyebrow">TON ESPACE, TES CONVERSATIONS</p><h1>La parole est à toi<span className="heading-period">.</span></h1><p>Un message peut être le début de quelque chose.</p></div><span className="message-heading-art"><MessageCircle size={23} /><span>✦</span></span></div>
            <div className="chat-layout">
              <aside className="chat-list-panel">
                <div className="chat-list-title"><div><h2>Messages</h2><span>{conversations.length} CONVERSATION{conversations.length === 1 ? '' : 'S'}</span></div><button className="new-chat-button" title="Trouver des amis" onClick={() => setView('discover')}><UserRoundPlus size={17} /></button></div>
                <label className="chat-search"><Search size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Rechercher…" /></label>
                {conversations.length ? conversations
                  .filter((conversation) => `${conversation.otherUser.display_name} ${conversation.otherUser.username}`.toLowerCase().includes(search.toLowerCase()))
                  .map((conversation) => <button key={conversation.id} onClick={() => activateConversation(conversation)} className={activeConversation?.id === conversation.id ? 'chat-person active-chat-person' : 'chat-person'}><span className={`avatar avatar-${conversation.otherUser.username.charCodeAt(0) % 5}`}>{initials(conversation.otherUser.display_name)}</span><span className="chat-person-text"><strong>{conversation.otherUser.display_name}</strong><small>@{conversation.otherUser.username}</small></span></button>)
                  : <div className="empty-chat-list"><MessageCircle size={22} /><p>Aucune conversation pour le moment.</p><button onClick={() => setView('discover')}>Découvrir des amis <ArrowUpRight size={14} /></button></div>}
                <div className="friends-shortcut"><div className="friends-shortcut-title"><span>TON CERCLE</span><span>{friends.length.toString().padStart(2, '0')}</span></div>{friends.slice(0, 4).map((friend) => <button key={friend.id} onClick={() => void openConversation(friend)} className="friend-shortcut"><span className={`avatar avatar-small avatar-${friend.username.charCodeAt(0) % 5}`}>{initials(friend.display_name)}</span><span>{friend.display_name}</span></button>)}{friends.length === 0 && <p className="friends-empty">Ajoute des amis pour démarrer une conversation.</p>}</div>
              </aside>
              <section className="chat-window">
                {activeConversation ? <>
                  <header className="chat-header"><span className={`avatar avatar-${activeConversation.otherUser.username.charCodeAt(0) % 5}`}>{initials(activeConversation.otherUser.display_name)}</span><div className="chat-header-person"><strong>{activeConversation.otherUser.display_name}</strong><small>@{activeConversation.otherUser.username}</small></div><div className="chat-header-private"><LockKeyhole size={13} /> PRIVÉ</div></header>
                  <div className="message-area">
                    <div className="conversation-start"><span className="conversation-start-icon"><Sparkles size={15} /></span><p>C’est le début de ta conversation avec <strong>{activeConversation.otherUser.display_name}</strong>.</p><span>VOS MESSAGES SONT PRIVÉS</span></div>
                    {messages.map((message, index) => {
                      const own = message.sender_id === user.id
                      const previous = messages[index - 1]
                      const showDate = !previous || new Date(message.created_at).toDateString() !== new Date(previous.created_at).toDateString()
                      return <div key={message.id}>{showDate && <div className="date-divider"><span>{new Date(message.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</span></div>}<div className={own ? 'message-row own-message' : 'message-row'}>{!own && <span className={`avatar avatar-mini avatar-${activeConversation.otherUser.username.charCodeAt(0) % 5}`}>{initials(activeConversation.otherUser.display_name)}</span>}<div className="message-bubble-wrap"><div className="message-bubble">{message.body}</div><span className="message-clock">{new Date(message.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span></div></div></div>
                    })}
                    {messages.length === 0 && <p className="first-message-hint">Envoie un petit bonjour pour commencer 👋</p>}
                  </div>
                  <form className="message-composer" onSubmit={(event) => void sendMessage(event)}><input value={messageDraft} onChange={(event) => setMessageDraft(event.target.value)} maxLength={2000} placeholder="Écris ton message…" aria-label="Écris ton message" /><span className="composer-lock"><LockKeyhole size={13} /> PRIVÉ</span><button type="submit" className="send-button" disabled={!messageDraft.trim() || busy} aria-label="Envoyer le message"><Send size={17} /></button></form>
                </> : <div className="chat-placeholder"><div className="placeholder-art"><MessageCircle size={28} /><span>✳</span></div><p className="eyebrow">TON ESPACE MESSAGES</p><h2>Les conversations<br />commencent par un <em>bonjour.</em></h2><p>Choisis un ami dans la liste ou découvre de nouvelles personnes.</p><button className="primary-button" onClick={() => setView('discover')}>Découvrir des amis <ArrowUpRight size={16} /></button><div className="placeholder-foot"><LockKeyhole size={13} /> TES ÉCHANGES RESTENT ENTRE VOUS</div></div>}
              </section>
            </div>
          </section>
        )}
      </section>
    </main>
  )
}

export default function NexoApp() {
  if (!isSupabaseConfigured) return <SetupScreen />
  return <App />
}
