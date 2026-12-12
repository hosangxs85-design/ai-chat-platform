import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown, ArrowUp, Check, ChevronDown, ChevronRight, CircleHelp,
  Code2, Copy, Download, FileText, Folder, Menu, MessageSquare,
  Moon, MoreHorizontal, Palette, Pin, Plus, Search, Settings,
  SlidersHorizontal, Sparkles, Sun, Trash2, Upload, X, Zap
} from 'lucide-react';

const API = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8001').replace(/\/$/, '');
const STORAGE = {
  chats: 'nexus.chats', theme: 'nexus.theme', memory: 'nexus.memory',
  projects: 'nexus.projects', files: 'nexus.files', profile: 'nexus.profile'
};
const COLOR_FIELDS = [
  ['app', 'Nền ứng dụng'], ['sidebar', 'Thanh bên'], ['panel', 'Khu vực nội dung'],
  ['user', 'Tin nhắn người dùng'], ['assistant', 'Tin nhắn NEXUS'],
  ['composer', 'Khung nhập'], ['accent', 'Màu nhấn'], ['surface', 'Thành phần phụ'],
  ['text', 'Chữ chính'], ['muted', 'Chữ phụ'], ['border', 'Đường viền']
];
const PRESETS = [
  { id: 'obsidian', name: 'Obsidian', mode: 'dark', colors: { app:'#101216', sidebar:'#15191f', panel:'#191e26', user:'#263443', assistant:'#191e26', composer:'#171c23', accent:'#b9e879', surface:'#222a34', text:'#edf1f5', muted:'#9ba6b2', border:'#303944' } },
  { id: 'midnight', name: 'Midnight Blue', mode: 'dark', colors: { app:'#0d1421', sidebar:'#111c2d', panel:'#16243a', user:'#203e5b', assistant:'#16243a', composer:'#142137', accent:'#7dbbff', surface:'#20314a', text:'#edf4ff', muted:'#9bacc3', border:'#30435c' } },
  { id: 'paper', name: 'Paper', mode: 'light', colors: { app:'#f3f4f1', sidebar:'#e9ece7', panel:'#ffffff', user:'#e4ecdf', assistant:'#ffffff', composer:'#ffffff', accent:'#527344', surface:'#eef1eb', text:'#202720', muted:'#69736a', border:'#d9ded7' } },
  { id: 'graphite', name: 'Graphite', mode: 'dark', colors: { app:'#171717', sidebar:'#1d1d1d', panel:'#242424', user:'#383838', assistant:'#242424', composer:'#202020', accent:'#e2e2e2', surface:'#2d2d2d', text:'#f2f2f2', muted:'#a4a4a4', border:'#3c3c3c' } },
  { id: 'violet', name: 'Violet Dusk', mode: 'dark', colors: { app:'#151321', sidebar:'#1b192b', panel:'#211e34', user:'#393052', assistant:'#211e34', composer:'#211e34', accent:'#c2a7ff', surface:'#302b47', text:'#f3efff', muted:'#aaa2c2', border:'#3a3552' } },
  { id: 'ocean', name: 'Ocean Mist', mode: 'light', colors: { app:'#edf4f5', sidebar:'#e0ebed', panel:'#ffffff', user:'#dceef0', assistant:'#ffffff', composer:'#ffffff', accent:'#267f91', surface:'#e7f0f1', text:'#193237', muted:'#647b80', border:'#d0e0e2' } }
];
const DEFAULT_PROFILE = { name: 'NEXUS Workspace', bio: 'Không gian cá nhân' };

function readStore(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
}
function makeId() {
  return globalThis.crypto?.randomUUID?.() || `nx-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
function makeChat() {
  return { id: makeId(), title: 'Cuộc trò chuyện mới', messages: [], updatedAt: Date.now(), pinned: false };
}
function safeTheme(value) {
  if (!value || !value.colors || !COLOR_FIELDS.every(([key]) => /^#[0-9a-f]{6}$/i.test(value.colors[key] || ''))) return PRESETS[0];
  return { id: String(value.id || 'custom'), name: String(value.name || 'Tùy chỉnh'), mode: value.mode === 'light' ? 'light' : 'dark', colors: Object.fromEntries(COLOR_FIELDS.map(([key]) => [key, value.colors[key]])) };
}

export default function App() {
  const [chats, setChats] = useState(() => readStore(STORAGE.chats, []));
  const [activeId, setActiveId] = useState(() => readStore(STORAGE.chats, [])[0]?.id || null);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [page, setPage] = useState('chat');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [theme, setTheme] = useState(() => safeTheme(readStore(STORAGE.theme, PRESETS[0])));
  const [memory, setMemory] = useState(() => readStore(STORAGE.memory, ''));
  const [projects, setProjects] = useState(() => readStore(STORAGE.projects, []));
  const [files, setFiles] = useState(() => readStore(STORAGE.files, []));
  const [profile, setProfile] = useState(() => readStore(STORAGE.profile, DEFAULT_PROFILE));
  const [toast, setToast] = useState('');
  const [apiState, setApiState] = useState('unknown');
  const [settingsTab, setSettingsTab] = useState('general');
  const [projectName, setProjectName] = useState('');
  const [profileName, setProfileName] = useState(profile.name || DEFAULT_PROFILE.name);
  const [profileBio, setProfileBio] = useState(profile.bio || DEFAULT_PROFILE.bio);
  const [themeName, setThemeName] = useState(theme.name);
  const [chatMenu, setChatMenu] = useState(null);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);
  const activeChat = chats.find(chat => chat.id === activeId) || null;

  const visibleChats = useMemo(() => chats
    .filter(chat => chat.title.toLocaleLowerCase('vi').includes(search.toLocaleLowerCase('vi')))
    .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.updatedAt - a.updatedAt), [chats, search]);

  useEffect(() => { localStorage.setItem(STORAGE.chats, JSON.stringify(chats)); }, [chats]);
  useEffect(() => { localStorage.setItem(STORAGE.theme, JSON.stringify(theme)); }, [theme]);
  useEffect(() => { localStorage.setItem(STORAGE.memory, JSON.stringify(memory)); }, [memory]);
  useEffect(() => { localStorage.setItem(STORAGE.projects, JSON.stringify(projects)); }, [projects]);
  useEffect(() => { localStorage.setItem(STORAGE.files, JSON.stringify(files)); }, [files]);
  useEffect(() => { localStorage.setItem(STORAGE.profile, JSON.stringify(profile)); }, [profile]);
  useEffect(() => {
    document.documentElement.dataset.mode = theme.mode;
    Object.entries(theme.colors).forEach(([key, value]) => document.documentElement.style.setProperty(`--nx-${key}`, value));
  }, [theme]);
  useEffect(() => { checkApi(); }, []);
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeChat?.messages?.length, busy]);

  function notify(message) {
    setToast(message);
    window.clearTimeout(notify.timer);
    notify.timer = window.setTimeout(() => setToast(''), 2400);
  }
  async function checkApi() {
    try {
      const response = await fetch(`${API}/api/health`, { signal: AbortSignal.timeout(5000) });
      if (!response.ok) throw new Error('API không phản hồi');
      setApiState('ok');
    } catch { setApiState('error'); }
  }
  function go(nextPage) {
    setPage(nextPage);
    setDrawerOpen(false);
    setChatMenu(null);
  }
  function createChat() {
    const chat = makeChat();
    setChats(previous => [chat, ...previous]);
    setActiveId(chat.id);
    setInput('');
    go('chat');
    setTimeout(() => textareaRef.current?.focus(), 0);
  }
  function updateChat(id, updater) {
    setChats(previous => previous.map(chat => chat.id === id ? updater(chat) : chat));
  }
  function deleteChat(id) {
    const remaining = chats.filter(chat => chat.id !== id);
    setChats(remaining);
    if (activeId === id) setActiveId(remaining[0]?.id || null);
    setChatMenu(null);
  }
  async function sendMessage(forcedText) {
    const text = (forcedText ?? input).trim();
    if (!text || busy) return;
    let chat = activeChat;
    if (!chat) {
      chat = makeChat();
      setChats(previous => [chat, ...previous]);
      setActiveId(chat.id);
    }
    const userMessage = { role: 'user', content: text, id: makeId() };
    const nextMessages = [...chat.messages, userMessage];
    setInput('');
    setBusy(true);
    updateChat(chat.id, current => ({
      ...current,
      title: current.messages.length ? current.title : text.replace(/\s+/g, ' ').slice(0, 48),
      messages: nextMessages,
      updatedAt: Date.now()
    }));
    try {
      const response = await fetch(`${API}/api/chat`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: nextMessages.slice(-80).map(({ role, content }) => ({ role, content })) }),
        signal: AbortSignal.timeout(120000)
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.detail || `Máy chủ trả về lỗi ${response.status}`);
      if (typeof data.reply !== 'string' || !data.reply.trim()) throw new Error('AI trả về nội dung trống.');
      updateChat(chat.id, current => ({
        ...current,
        messages: [...current.messages, { role: 'assistant', content: data.reply, id: makeId() }],
        updatedAt: Date.now()
      }));
      setApiState('ok');
    } catch (error) {
      const message = error.name === 'TimeoutError'
        ? 'Yêu cầu mất quá nhiều thời gian. Hãy kiểm tra model hoặc thử lại.'
        : (error.message || 'Không thể kết nối máy chủ.');
      updateChat(chat.id, current => ({
        ...current,
        messages: [...current.messages, { role: 'assistant', content: `Không thể nhận phản hồi: ${message}\n\nKiểm tra backend tại ${API} và thử lại.`, error: true, id: makeId() }],
        updatedAt: Date.now()
      }));
      setApiState('error');
    } finally { setBusy(false); }
  }
  function applyPreset(preset) {
    setTheme({ ...preset, colors: { ...preset.colors } });
    setThemeName(preset.name);
    notify(`Đã áp dụng ${preset.name}`);
  }
  function setColor(key, value) {
    setTheme(current => ({ ...current, id: 'custom', name: 'Tùy chỉnh', colors: { ...current.colors, [key]: value } }));
  }
  function exportTheme() {
    const blob = new Blob([JSON.stringify(theme, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.download = 'nexus-theme.json'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function importTheme(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const next = safeTheme(parsed);
        if (next === PRESETS[0] && parsed?.id !== PRESETS[0].id) throw new Error('invalid');
        setTheme(next); setThemeName(next.name); notify('Đã nhập giao diện.');
      } catch { notify('Tệp giao diện không hợp lệ.'); }
    };
    reader.readAsText(file);
  }
  function addProject() {
    const name = projectName.trim();
    if (!name) return;
    setProjects(previous => [{ id: makeId(), name, createdAt: Date.now() }, ...previous]);
    setProjectName(''); notify('Đã tạo dự án.');
  }
  function addFiles(fileList) {
    const additions = Array.from(fileList || []).map(file => ({
      id: makeId(), name: file.name, size: file.size, type: file.type || 'Không xác định', addedAt: Date.now()
    }));
    if (additions.length) { setFiles(previous => [...additions, ...previous]); notify(`Đã thêm ${additions.length} tệp vào danh sách.`); }
  }
  function copyText(text) {
    navigator.clipboard?.writeText(text).then(() => notify('Đã sao chép.')).catch(() => notify('Không thể sao chép trên trình duyệt này.'));
  }
  function pageTitle() {
    return ({ chat: 'Chat', projects: 'Dự án', library: 'Thư viện', appearance: 'Giao diện', store: 'Theme Store', settings: 'Cài đặt' })[page] || 'Chat';
  }

  return <div className="nx-app">
    {drawerOpen && <button className="nx-backdrop" aria-label="Đóng thanh bên" onClick={() => setDrawerOpen(false)} />}
    <aside className={`nx-sidebar ${drawerOpen ? 'is-open' : ''}`}>
      <div className="nx-brand-row">
        <div className="nx-brand-mark"><Zap size={19} fill="currentColor" /></div>
        <span className="nx-brand-name">NEXUS</span>
        <button className="nx-icon-button nx-close-sidebar" onClick={() => setDrawerOpen(false)} aria-label="Đóng"><X size={18}/></button>
      </div>
      <button className="nx-new-chat" onClick={createChat}><Plus size={17}/> <span>Cuộc trò chuyện mới</span></button>
      <div className="nx-nav-group">
        <button className={page === 'chat' ? 'active' : ''} onClick={() => go('chat')}><MessageSquare size={17}/> Chat</button>
        <button className={page === 'projects' ? 'active' : ''} onClick={() => go('projects')}><Folder size={17}/> Dự án</button>
        <button className={page === 'library' ? 'active' : ''} onClick={() => go('library')}><FileText size={17}/> Thư viện</button>
      </div>
      <div className="nx-history-heading"><span>GẦN ĐÂY</span><button onClick={() => setSearch(value => value ? '' : ' ')} aria-label="Tìm kiếm"><Search size={14}/></button></div>
      <label className="nx-search-box"><Search size={14}/><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Tìm cuộc trò chuyện"/><kbd>⌕</kbd></label>
      <div className="nx-history-list">
        {visibleChats.map(chat => <div className={`nx-history-item ${chat.id === activeId && page === 'chat' ? 'selected' : ''}`} key={chat.id}>
          <button className="nx-history-open" onClick={() => { setActiveId(chat.id); go('chat'); }}>
            {chat.pinned ? <Pin size={13}/> : <MessageSquare size={13}/>}<span>{chat.title}</span>
          </button>
          <button className="nx-history-more" aria-label="Tùy chọn hội thoại" onClick={() => setChatMenu(chatMenu === chat.id ? null : chat.id)}><MoreHorizontal size={16}/></button>
          {chatMenu === chat.id && <div className="nx-context-menu">
            <button onClick={() => { updateChat(chat.id, item => ({ ...item, pinned: !item.pinned })); setChatMenu(null); }}><Pin size={14}/>{chat.pinned ? 'Bỏ ghim' : 'Ghim hội thoại'}</button>
            <button className="danger" onClick={() => deleteChat(chat.id)}><Trash2 size={14}/>Xóa hội thoại</button>
          </div>}
        </div>)}
        {!visibleChats.length && <p className="nx-empty-history">{search ? 'Không tìm thấy hội thoại.' : 'Chưa có hội thoại.'}</p>}
      </div>
      <div className="nx-sidebar-bottom">
        <button className={page === 'appearance' ? 'active' : ''} onClick={() => go('appearance')}><SlidersHorizontal size={17}/> Giao diện</button>
        <button className={page === 'store' ? 'active' : ''} onClick={() => go('store')}><Palette size={17}/> Theme Store</button>
        <button className={page === 'settings' ? 'active' : ''} onClick={() => go('settings')}><Settings size={17}/> Cài đặt</button>
        <div className="nx-profile-card"><div className="nx-profile-avatar">{(profile.name || 'N').slice(0,1).toUpperCase()}</div><div className="nx-profile-copy"><b>{profile.name || DEFAULT_PROFILE.name}</b><small>{profile.bio || DEFAULT_PROFILE.bio}</small></div><button className="nx-icon-button" onClick={() => { go('settings'); setSettingsTab('profile'); }} aria-label="Chỉnh hồ sơ"><MoreHorizontal size={17}/></button></div>
      </div>
    </aside>

    <main className="nx-main">
      <header className="nx-topbar">
        <div className="nx-topbar-left"><button className="nx-icon-button nx-open-sidebar" onClick={() => setDrawerOpen(true)} aria-label="Mở thanh bên"><Menu size={19}/></button><span className="nx-workspace-label">Workspace</span><ChevronRight size={14} className="nx-crumb"/><b>{pageTitle()}</b></div>
        <div className="nx-topbar-right"><button className="nx-icon-button" onClick={() => setTheme(current => ({ ...current, mode: current.mode === 'dark' ? 'light' : 'dark', ...(current.mode === 'dark' ? { ...PRESETS[2], id: 'paper' } : { ...PRESETS[0], id: 'obsidian' }) }))} aria-label="Đổi chế độ màu">{theme.mode === 'dark' ? <Sun size={17}/> : <Moon size={17}/>}</button><button className="nx-help-button" onClick={() => notify('NEXUS đang ở giai đoạn phát triển.')}><CircleHelp size={17}/></button></div>
      </header>

      {page === 'chat' && <section className="nx-chat-layout">
        <div className="nx-chat-scroll" onScroll={event => setShowScrollButton(event.currentTarget.scrollTop + event.currentTarget.clientHeight < event.currentTarget.scrollHeight - 100)}>
          {!activeChat || !activeChat.messages.length ? <div className="nx-welcome">
            <div className="nx-welcome-symbol"><Sparkles size={22}/></div>
            <div className="nx-eyebrow">YOUR PERSONAL AI WORKSPACE</div>
            <h1>Mọi ý tưởng<br/><span>bắt đầu từ đây.</span></h1>
            <p>Một không gian tập trung để suy nghĩ, học hỏi và tạo nên những điều có giá trị.</p>
            <div className="nx-suggestion-grid">
              <button onClick={() => setInput('Hãy giúp tôi phát triển một ý tưởng mới.') }><span className="nx-suggestion-icon"><Sparkles size={18}/></span><b>Khám phá ý tưởng</b><small>Phát triển một ý tưởng mới</small><ArrowUpRightIcon/></button>
              <button onClick={() => setInput('Hãy giúp tôi giải quyết vấn đề lập trình này.') }><span className="nx-suggestion-icon"><Code2 size={18}/></span><b>Viết và lập trình</b><small>Phân tích và giải quyết vấn đề</small><ArrowUpRightIcon/></button>
              <button onClick={() => setInput('Hãy giải thích một chủ đề khó theo cách dễ hiểu.') }><span className="nx-suggestion-icon"><MessageSquare size={18}/></span><b>Học hỏi kiến thức</b><small>Giải thích nội dung phức tạp</small><ArrowUpRightIcon/></button>
            </div>
          </div> : <div className="nx-messages">
            {activeChat.messages.map(message => <article className={`nx-message ${message.role} ${message.error ? 'has-error' : ''}`} key={message.id || `${message.role}-${message.content.slice(0,20)}`}>
              <div className={`nx-message-avatar ${message.role === 'assistant' ? 'assistant-avatar' : ''}`}>{message.role === 'assistant' ? <Zap size={15}/> : (profile.name || 'U').slice(0,1).toUpperCase()}</div>
              <div className="nx-message-content"><div className="nx-message-heading"><b>{message.role === 'assistant' ? 'NEXUS' : (profile.name || 'Bạn')}</b></div><div className="nx-message-text">{message.content}</div>{message.role === 'assistant' && <button className="nx-copy-button" onClick={() => copyText(message.content)}><Copy size={13}/> Sao chép</button>}</div>
            </article>)}
            {busy && <article className="nx-message assistant"><div className="nx-message-avatar assistant-avatar"><Zap size={15}/></div><div className="nx-message-content"><div className="nx-message-heading"><b>NEXUS</b></div><div className="nx-thinking"><i/><i/><i/></div></div></article>}
            <div ref={messagesEndRef}/>
          </div>}
        </div>
        {showScrollButton && <button className="nx-scroll-bottom" onClick={() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })} aria-label="Cuộn xuống cuối"><ArrowDown size={17}/></button>}
        <div className="nx-composer-area"><div className="nx-composer">
          <button className="nx-attach-button" onClick={() => fileInputRef.current?.click()} aria-label="Thêm tệp" title="Thêm tệp vào thư viện"><Plus size={19}/></button>
          <textarea ref={textareaRef} rows={1} maxLength={30000} value={input} onChange={event => setInput(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); sendMessage(); } }} placeholder="Nhắn tin cho NEXUS..." />
          <button className="nx-send-button" disabled={!input.trim() || busy} onClick={() => sendMessage()} aria-label="Gửi tin nhắn"><ArrowUp size={19}/></button>
        </div><input ref={fileInputRef} type="file" multiple hidden onChange={event => { addFiles(event.target.files); event.target.value = ''; go('library'); }}/><div className="nx-composer-note">NEXUS có thể mắc lỗi. Hãy kiểm tra thông tin quan trọng.</div></div>
      </section>}

      {page === 'projects' && <section className="nx-page-content"><PageHeading eyebrow="WORKSPACE" title="Dự án" description="Tổ chức các cuộc trò chuyện theo từng mục tiêu."/><div className="nx-card nx-create-card"><div><b>Tạo dự án mới</b><p>Mỗi dự án là một không gian để gom các công việc liên quan.</p></div><div className="nx-inline-form"><input value={projectName} onChange={event => setProjectName(event.target.value)} onKeyDown={event => event.key === 'Enter' && addProject()} placeholder="Tên dự án..."/><button className="nx-primary-button" onClick={addProject}><Plus size={15}/> Tạo dự án</button></div></div><div className="nx-project-grid">{projects.map(project => <article className="nx-card nx-project-card" key={project.id}><div className="nx-project-icon"><Folder size={20}/></div><b>{project.name}</b><small>Tạo ngày {new Date(project.createdAt).toLocaleDateString('vi-VN')}</small><button className="nx-delete-inline" onClick={() => setProjects(items => items.filter(item => item.id !== project.id))}><Trash2 size={14}/> Xóa</button></article>)}{!projects.length && <EmptyState title="Chưa có dự án" detail="Tạo dự án đầu tiên để sắp xếp công việc của bạn."/>}</div></section>}

      {page === 'library' && <section className="nx-page-content"><PageHeading eyebrow="YOUR LIBRARY" title="Thư viện" description="Danh sách tệp đã thêm trên thiết bị này."/><div className="nx-card nx-library-toolbar"><div><b>Tệp của bạn</b><p>Tệp hiện được lưu dưới dạng danh sách cục bộ; nội dung tệp chưa được gửi vào AI.</p></div><label className="nx-primary-button nx-upload-button"><Upload size={15}/> Thêm tệp<input type="file" multiple onChange={event => { addFiles(event.target.files); event.target.value = ''; }}/></label></div><div className="nx-card nx-file-list">{files.map(file => <div className="nx-file-row" key={file.id}><div className="nx-file-icon"><FileText size={18}/></div><div className="nx-file-info"><b>{file.name}</b><small>{file.type} · {formatBytes(file.size)} · {new Date(file.addedAt).toLocaleDateString('vi-VN')}</small></div><button className="nx-icon-button" aria-label="Xóa tệp khỏi danh sách" onClick={() => setFiles(items => items.filter(item => item.id !== file.id))}><Trash2 size={15}/></button></div>)}{!files.length && <EmptyState title="Thư viện đang trống" detail="Thêm tệp để lưu danh sách tài liệu trên thiết bị."/>}</div></section>}

      {page === 'appearance' && <section className="nx-page-content"><PageHeading eyebrow="PERSONALIZATION" title="Giao diện" description="Điều chỉnh màu sắc cho từng khu vực trong NEXUS." actions={<button className="nx-secondary-button" onClick={exportTheme}><Download size={15}/> Xuất giao diện</button>}/><div className="nx-appearance-grid"><div className="nx-card"><div className="nx-card-heading"><div><b>Bảng màu</b><p>Thay đổi màu và xem kết quả ngay lập tức.</p></div><button className="nx-text-button" onClick={() => applyPreset(PRESETS[0])}>Đặt lại</button></div><div className="nx-color-list">{COLOR_FIELDS.map(([key, label]) => <label className="nx-color-row" key={key}><span>{label}</span><code>{theme.colors[key]}</code><input type="color" value={theme.colors[key]} onChange={event => setColor(key, event.target.value)} aria-label={label}/></label>)}</div><div className="nx-divider"/><div className="nx-card-heading"><div><b>Chế độ hiển thị</b><p>Chọn nền sáng hoặc tối.</p></div></div><div className="nx-mode-options"><button className={theme.mode === 'dark' ? 'selected' : ''} onClick={() => setTheme(current => ({ ...current, mode: 'dark' }))}><Moon size={16}/> Tối</button><button className={theme.mode === 'light' ? 'selected' : ''} onClick={() => setTheme(current => ({ ...current, mode: 'light' }))}><Sun size={16}/> Sáng</button></div></div><div className="nx-card"><div className="nx-card-heading"><div><b>Xem trước</b><p>Minh họa bảng màu hiện tại.</p></div></div><ThemePreview theme={theme}/><p className="nx-muted-note">Giao diện được lưu tự động trên trình duyệt của thiết bị này.</p></div></div></section>}

      {page === 'store' && <section className="nx-page-content"><PageHeading eyebrow="DISCOVER" title="Theme Store" description="Các mẫu giao diện có sẵn để cá nhân hóa NEXUS."/><div className="nx-store-banner"><div><span className="nx-eyebrow">NEXUS APPEARANCE COLLECTION</span><h2>Một không gian.<br/>Nhiều phong cách.</h2><p>Chọn mẫu có sẵn hoặc nhập giao diện do bạn tự tạo.</p></div><Palette size={54}/></div><div className="nx-theme-grid">{PRESETS.map(preset => <article className="nx-theme-card" key={preset.id}><ThemeSwatch theme={preset}/><div className="nx-theme-card-bottom"><div><b>{preset.name}</b><small>{preset.mode === 'dark' ? 'Chế độ tối' : 'Chế độ sáng'}</small></div><button className={theme.id === preset.id ? 'applied' : ''} onClick={() => applyPreset(preset)}>{theme.id === preset.id ? <><Check size={14}/> Đang dùng</> : 'Áp dụng'}</button></div></article>)}</div><div className="nx-store-import"><label className="nx-secondary-button nx-import-button"><Upload size={15}/> Nhập giao diện<input type="file" accept="application/json,.json" onChange={event => { importTheme(event.target.files?.[0]); event.target.value = ''; }}/></label><span>Định dạng JSON do NEXUS xuất ra.</span></div></section>}

      {page === 'settings' && <section className="nx-page-content"><PageHeading eyebrow="PREFERENCES" title="Cài đặt" description="Quản lý hồ sơ, bộ nhớ và kết nối của NEXUS."/><div className="nx-settings-layout"><nav className="nx-settings-nav"><button className={settingsTab === 'general' ? 'selected' : ''} onClick={() => setSettingsTab('general')}>Chung</button><button className={settingsTab === 'profile' ? 'selected' : ''} onClick={() => setSettingsTab('profile')}>Hồ sơ</button><button className={settingsTab === 'memory' ? 'selected' : ''} onClick={() => setSettingsTab('memory')}>Bộ nhớ</button><button className={settingsTab === 'connection' ? 'selected' : ''} onClick={() => setSettingsTab('connection')}>Kết nối AI</button></nav><div className="nx-card nx-settings-panel">
          {settingsTab === 'general' && <><b>Tùy chọn chung</b><div className="nx-setting-row"><div><b>Giao diện</b><small>Điều chỉnh màu sắc và bố cục.</small></div><button onClick={() => go('appearance')}>Mở tùy chỉnh <ChevronRight size={14}/></button></div><div className="nx-setting-row"><div><b>Theme Store</b><small>Chọn mẫu giao diện dựng sẵn.</small></div><button onClick={() => go('store')}>Mở cửa hàng <ChevronRight size={14}/></button></div><div className="nx-setting-row"><div><b>Dữ liệu cục bộ</b><small>Lịch sử và tùy chỉnh được lưu trong trình duyệt hiện tại.</small></div><span>Local device</span></div></>}
          {settingsTab === 'profile' && <><b>Hồ sơ cá nhân</b><label className="nx-field-label">Tên hiển thị<input value={profileName} onChange={event => setProfileName(event.target.value)} maxLength={40}/></label><label className="nx-field-label">Mô tả<input value={profileBio} onChange={event => setProfileBio(event.target.value)} maxLength={80}/></label><button className="nx-primary-button" onClick={() => { setProfile({ name: profileName.trim() || DEFAULT_PROFILE.name, bio: profileBio.trim() || DEFAULT_PROFILE.bio }); notify('Đã lưu hồ sơ.'); }}>Lưu thay đổi</button></>}
          {settingsTab === 'memory' && <><b>Bộ nhớ NEXUS</b><p className="nx-settings-description">Ghi chú do bạn tự quản lý trên thiết bị này. Hiện chưa có hệ thống bộ nhớ AI tự động.</p><textarea className="nx-memory-input" value={memory} onChange={event => setMemory(event.target.value)} placeholder="Ví dụ: Tôi thích câu trả lời ngắn gọn, có ví dụ..."/><small className="nx-muted-note">Tự động lưu khi bạn chỉnh sửa.</small></>}
          {settingsTab === 'connection' && <><b>Kết nối máy chủ AI</b><div className="nx-setting-row"><div><b>Địa chỉ API</b><small>{API}</small></div><span className={`nx-api-state ${apiState}`}>{apiState === 'ok' ? 'Đã phản hồi' : apiState === 'error' ? 'Chưa kết nối' : 'Đang kiểm tra'}</span></div><div className="nx-setting-row"><div><b>Kiểm tra kết nối</b><small>Gửi yêu cầu đến /api/health.</small></div><button onClick={checkApi}>Kiểm tra lại <ChevronRight size={14}/></button></div><p className="nx-settings-description">Chọn nhà cung cấp AI và khóa API được cấu hình ở backend/.env. Bộ chọn model trong giao diện sẽ không xuất hiện cho đến khi backend hỗ trợ đổi model an toàn.</p></>}
        </div></div></section>}
    </main>
    {toast && <div className="nx-toast"><Check size={15}/>{toast}</div>}
  </div>;
}

function ArrowUpRightIcon() { return <ChevronRight className="nx-suggestion-arrow" size={16}/>; }
function PageHeading({ eyebrow, title, description, actions }) {
  return <div className="nx-page-heading"><div><span className="nx-eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>{actions}</div>;
}
function EmptyState({ title, detail }) { return <div className="nx-empty-state"><div><Folder size={21}/></div><b>{title}</b><p>{detail}</p></div>; }
function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / Math.pow(1024, index)).toFixed(index ? 1 : 0)} ${units[index]}`;
}
function ThemeSwatch({ theme }) {
  return <div className="nx-theme-swatch" style={{ background: theme.colors.app }}><aside style={{ background: theme.colors.sidebar }}><i style={{ background: theme.colors.accent }}/><i/><i/></aside><section><i style={{ background: theme.colors.user }}/><i style={{ background: theme.colors.assistant }}/><i style={{ background: theme.colors.composer, borderColor: theme.colors.border }}/></section></div>;
}
function ThemePreview({ theme }) {
  return <div className="nx-live-preview" style={{ background: theme.colors.app, color: theme.colors.text }}><aside style={{ background: theme.colors.sidebar }}><b style={{ color: theme.colors.accent }}>✦ NEXUS</b><small>Chat</small><small>Lịch sử</small></aside><section><span>Workspace</span><p style={{ background: theme.colors.user }}>Xin chào NEXUS!</p><p style={{ background: theme.colors.assistant }}>Tôi có thể giúp gì cho bạn?</p><label style={{ background: theme.colors.composer, borderColor: theme.colors.border }}>Nhắn tin...</label></section></div>;
}
