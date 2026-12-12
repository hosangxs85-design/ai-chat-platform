import { useEffect, useRef, useState } from 'react'
import { Menu, Plus, Search, Folder, Library, Settings, Image, Send, Paperclip, Mic, Sparkles, MessageSquare, PanelLeftClose, X, Bot, User } from 'lucide-react'

type Msg = { role: 'user' | 'assistant'; content: string }
const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'

export default function App() {
  const [messages, setMessages] = useState<Msg[]>([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [sidebar, setSidebar] = useState(false)
  const [status, setStatus] = useState('Đang kiểm tra kết nối…')
  const [provider, setProvider] = useState('AI')
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetch(`${API}/api/health`).then(r => r.json()).then(d => {
      setStatus('Backend đang hoạt động')
      setProvider(d.provider)
    }).catch(() => setStatus('Chưa kết nối backend'))
  }, [])
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, busy])

  async function send(text = input) {
    const clean = text.trim()
    if (!clean || busy) return
    const next: Msg[] = [...messages, { role: 'user', content: clean }]
    setMessages(next); setInput(''); setBusy(true)
    try {
      const response = await fetch(`${API}/api/chat`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: next })
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.detail || 'Không thể gửi yêu cầu.')
      setMessages([...next, { role: 'assistant', content: data.reply }])
      setProvider(data.provider)
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Lỗi kết nối.'
      setMessages([...next, { role: 'assistant', content: `⚠️ ${message}` }])
    } finally { setBusy(false) }
  }

  function newChat() { setMessages([]); setInput(''); }
  const suggestions = [
    { icon: <Sparkles size={17}/>, title: 'Giải thích một chủ đề', prompt: 'Hãy giải thích cho tôi một chủ đề khó theo cách dễ hiểu.' },
    { icon: <Image size={17}/>, title: 'Phân tích ý tưởng', prompt: 'Giúp tôi phân tích và phát triển ý tưởng này.' },
    { icon: <Folder size={17}/>, title: 'Lập kế hoạch', prompt: 'Hãy giúp tôi lập một kế hoạch rõ ràng theo từng bước.' },
  ]

  return <div className="shell">
    {sidebar && <div className="scrim" onClick={() => setSidebar(false)} />}
    <aside className={`sidebar ${sidebar ? 'open' : ''}`}>
      <div className="side-head"><div className="brand"><span className="brand-mark"><Sparkles size={19}/></span><b>AI Platform</b></div><button className="icon-btn" onClick={() => setSidebar(false)}><PanelLeftClose size={19}/></button></div>
      <button className="new-chat" onClick={newChat}><Plus size={18}/> Đoạn chat mới</button>
      <button className="nav-item"><Search size={18}/> Tìm kiếm</button>
      <button className="nav-item"><Image size={18}/> Hình ảnh</button>
      <button className="nav-item"><Library size={18}/> Thư viện</button>
      <button className="nav-item"><Folder size={18}/> Dự án</button>
      <div className="side-label">KHÔNG GIAN LÀM VIỆC</div>
      <div className="empty-history">Các cuộc trò chuyện mới sẽ xuất hiện tại đây.</div>
      <div className="side-bottom"><button className="nav-item"><Settings size={18}/> Cài đặt</button><div className="profile"><div className="avatar">U</div><div><b>Tài khoản</b><small>Không đăng nhập</small></div></div></div>
    </aside>
    <main className="main">
      <header className="topbar"><button className="icon-btn mobile-menu" onClick={() => setSidebar(true)}><Menu size={21}/></button><div className="top-title">AI Chat <span className="model-pill"><Sparkles size={13}/> {provider}</span></div><button className="icon-btn" onClick={newChat} title="Đoạn chat mới"><Plus size={20}/></button></header>
      <section className="conversation">
        {messages.length === 0 ? <div className="welcome">
          <div className="welcome-symbol"><Sparkles size={27}/></div>
          <h1>Bạn muốn làm gì hôm nay?</h1>
          <p>Một không gian AI để suy nghĩ, học hỏi và xây dựng.</p>
          <div className="suggestions">{suggestions.map(s => <button key={s.title} className="suggestion" onClick={() => send(s.prompt)}><span>{s.icon}</span><b>{s.title}</b><span className="suggestion-arrow">↗</span></button>)}</div>
        </div> : <div className="messages">{messages.map((m,i) => <div className={`message ${m.role}`} key={i}><div className="message-avatar">{m.role === 'assistant' ? <Bot size={17}/> : <User size={17}/>}</div><div className="message-content"><div className="message-role">{m.role === 'assistant' ? 'AI' : 'Bạn'}</div><div className="message-text">{m.content}</div></div></div>)}{busy && <div className="message assistant"><div className="message-avatar"><Bot size={17}/></div><div className="message-content"><div className="message-role">AI</div><div className="typing"><i/><i/><i/></div></div></div>}<div ref={endRef}/></div>}
      </section>
      <footer className="composer-wrap"><div className="composer"><button className="composer-icon" title="Đính kèm (sắp ra mắt)" disabled><Paperclip size={19}/></button><textarea value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => { if(e.key === 'Enter' && !e.shiftKey){e.preventDefault();send()} }} placeholder="Nhắn tin cho AI..." rows={1}/><button className="composer-icon" title="Giọng nói (sắp ra mắt)" disabled><Mic size={19}/></button><button className="send-btn" onClick={() => send()} disabled={!input.trim() || busy}><Send size={18}/></button></div><div className="composer-note">AI có thể mắc lỗi. Hãy kiểm tra thông tin quan trọng. · {status}</div></footer>
    </main>
  </div>
}
