import { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import './App.css';

const supabaseUrl = 'https://yycpkepjdgdvsixdtgth.supabase.co';
const supabaseKey = 'sb_publishable_hpYwrAyO67bLP1-wDhK-zg_mxXebufV';
const supabase = createClient(supabaseUrl, supabaseKey);

// --- UI COMPONENTS ---
const Card = ({ children, style }) => (
  <div style={{ backgroundColor: '#FFF', padding: '20px', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.03)', border: '1px solid #F1F5F9', ...style }}>
    {children}
  </div>
);
const Input = (props) => <input {...props} style={{ width: '100%', padding: '12px 16px', borderRadius: '10px', border: '1px solid #E2E8F0', fontSize: '15px', outline: 'none', backgroundColor: '#F8FAFC', marginBottom: '10px', boxSizing: 'border-box', transition: 'border 0.2s', ...props.style }} onFocus={(e) => e.target.style.borderColor = '#6366F1'} onBlur={(e) => e.target.style.borderColor = '#E2E8F0'} />;
const Button = ({ children, onClick, type = 'button', variant = 'primary', style }) => {
  const base = { padding: '10px 16px', borderRadius: '10px', border: 'none', fontWeight: '700', cursor: 'pointer', fontSize: '14px', transition: 'all 0.2s' };
  const variants = {
    primary: { backgroundColor: '#6366F1', color: 'white' },
    danger: { backgroundColor: '#F43F5E', color: 'white' },
    secondary: { backgroundColor: '#F1F5F9', color: '#334155' },
    success: { backgroundColor: '#10B981', color: 'white' }
  };
  return <button type={type} onClick={onClick} style={{ ...base, ...variants[variant], ...style }} onMouseOver={(e) => e.target.style.opacity = '0.9'} onMouseOut={(e) => e.target.style.opacity = '1'}>{children}</button>;
};
const Badge = ({ type }) => {
  const styles = {
    reading: { bg: '#E0F2FE', text: '#0284C7', label: 'Reading' },
    grammar: { bg: '#F3E8FF', text: '#9333EA', label: 'Grammar' },
    listening: { bg: '#FEF9C3', text: '#CA8A04', label: 'Listening' },
    fill_blank: { bg: '#DCFCE7', text: '#16A34A', label: 'Fill Blank' },
  };
  const current = styles[type] || styles.reading;
  return <span style={{ backgroundColor: current.bg, color: current.text, padding: '4px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: '800', textTransform: 'uppercase' }}>{current.label}</span>;
};
const TableWrap = ({ children }) => <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>{children}</div>;
const Modal = ({ isOpen, onClose, title, children, maxWidth = '700px' }) => {
  if (!isOpen) return null;
  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(15,23,42,0.5)', backdropFilter: 'blur(4px)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '20px' }}>
      <div style={{ backgroundColor: '#FFF', borderRadius: '20px', width: '100%', maxWidth, maxHeight: '90vh', display: 'flex', flexDirection: 'column', boxShadow: '0 20px 40px rgba(0,0,0,0.2)', overflow: 'hidden' }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#F8FAFC' }}>
          <h3 style={{ margin: 0, fontSize: '20px', color: '#0F172A', fontWeight: '800' }}>{title}</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', color: '#94A3B8' }}>✕</button>
        </div>
        <div style={{ padding: '24px', overflowY: 'auto', flex: 1 }}>{children}</div>
      </div>
    </div>
  );
};
const Pagination = ({ currentPage, totalItems, itemsPerPage, onPageChange }) => {
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  if (totalPages <= 1) return null;
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px', paddingTop: '20px', borderTop: '1px solid #F1F5F9' }}>
      <Button variant="secondary" onClick={() => onPageChange(currentPage - 1)} disabled={currentPage === 1} style={{ opacity: currentPage === 1 ? 0.5 : 1 }}>← Previous</Button>
      <span style={{ fontSize: '14px', fontWeight: 'bold', color: '#64748B' }}>Page {currentPage} of {totalPages}</span>
      <Button variant="secondary" onClick={() => onPageChange(currentPage + 1)} disabled={currentPage === totalPages} style={{ opacity: currentPage === totalPages ? 0.5 : 1 }}>Next →</Button>
    </div>
  );
};

export default function App() {
  const [session, setSession] = useState(null);
  const [userRole, setUserRole] = useState('user');
  const [activeTab, setActiveTab] = useState('lessons');
  const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' ? window.innerWidth < 768 : false);

  // Auth State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  // Data States
  const [users, setUsers] = useState([]);
  const [lessons, setLessons] = useState([]);
  const [activities, setActivities] = useState([]);
  const [articles, setArticles] = useState([]);

  // Search & Pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [lessonLevelFilter, setLessonLevelFilter] = useState('A1');
  const [lessonPage, setLessonPage] = useState(1);
  const lessonsPerPage = 10;

  const [activitySearch, setActivitySearch] = useState('');
  const [activityPage, setActivityPage] = useState(1);
  const activitiesPerPage = 15;

  const [userSearch, setUserSearch] = useState('');
  const [userPage, setUserPage] = useState(0);
  const [userTotal, setUserTotal] = useState(0);
  const [isUsersLoading, setIsUsersLoading] = useState(false);
  const usersPerPage = 20;

  // Modals
  const [isLessonModalOpen, setIsLessonModalOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState(null);
  const [lessonActivities, setLessonActivities] = useState([]); 
  const [vocabulary, setVocabulary] = useState([]);
  const [newDe, setNewDe] = useState('');
  const [newSo, setNewSo] = useState('');
  const [newLesson, setNewLesson] = useState({ id: '', level: 'a1', unit: 1, title_so: '', title_de: '', grammar_notes: '', is_premium: false });
  
  const [isActivityModalOpen, setIsActivityModalOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState(null);
  const [newActivity, setNewActivity] = useState({ lesson_id: '', type: 'reading', title_so: '', title_de: '', content_so: '', content_de: '', image_url: '' });
  
  // Questions State
  const [activityQuestions, setActivityQuestions] = useState([]); // For MCQs
  const [fillBlankQuestions, setFillBlankQuestions] = useState([]); // For Fill in the blanks
  const [wordBank, setWordBank] = useState('');

  const [isArticleModalOpen, setIsArticleModalOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState(null);
  const [newArticle, setNewArticle] = useState({ title_so: '', title_de: '', body_so: '', body_de: '' });
  const [imageFile, setImageFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  // Responsive
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Auth Setup
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) fetchRole(session.user.id);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) fetchRole(session.user.id);
    });
    return () => subscription.unsubscribe();
  }, []);

  async function fetchRole(userId) {
    const { data } = await supabase.from('user_stats').select('role').eq('user_id', userId).single();
    if (data && data.role) setUserRole(data.role);
    else setUserRole('user'); 
  }

  useEffect(() => {
    if (session) {
      fetchLessons(); fetchActivities();
      if (userRole === 'admin') fetchUsers();
      if (userRole === 'admin' || userRole === 'news_editor') fetchArticles();
    }
  }, [session, activeTab, userRole]);

  useEffect(() => { if (userRole === 'admin') fetchUsers(); }, [userSearch, userPage]);

  // --- FETCH FUNCTIONS ---
  async function fetchUsers() {
    setIsUsersLoading(true);
    const offset = userPage * usersPerPage;
    const { data } = await supabase.rpc('get_admin_users', { search_term: userSearch, limit_val: usersPerPage, offset_val: offset });
    if (data) setUsers(data);
    const { data: countData } = await supabase.rpc('get_admin_users_count', { search_term: userSearch });
    if (countData) setUserTotal(countData);
    setIsUsersLoading(false);
  }
  async function fetchLessons() { const { data } = await supabase.from('lessons').select('*').order('level').order('unit'); if (data) setLessons(data); }
  async function fetchActivities() { const { data } = await supabase.from('activities').select('*'); if (data) setActivities(data); }
  async function fetchArticles() { const { data } = await supabase.from('articles').select('*').order('created_at', { ascending: false }); if (data) setArticles(data); }

  // --- HANDLERS: LESSONS ---
  async function handleCreateLesson(e) {
    e.preventDefault();
    const cleanLesson = { ...newLesson, id: newLesson.id.trim(), title_so: newLesson.title_so.trim(), title_de: newLesson.title_de.trim(), grammar_notes: newLesson.grammar_notes ? newLesson.grammar_notes.trim() : '', author_id: session?.user?.id };
    const { error } = await supabase.from('lessons').insert(cleanLesson);
    if (!error) { alert("Lesson created!"); setIsLessonModalOpen(false); fetchLessons(); } else alert("Error: " + error.message);
  }

  async function handleEditClick(lesson) {
    setEditingLesson(lesson);
    const { data: vocabData } = await supabase.from('vocabulary').select('*').eq('lesson_id', lesson.id);
    if (vocabData) setVocabulary(vocabData);
    const { data: actData } = await supabase.from('activities').select('*').eq('lesson_id', lesson.id);
    if (actData) setLessonActivities(actData);
    setIsLessonModalOpen(true);
  }

  async function handleSaveLesson() {
    await supabase.from('lessons').update({ title_so: editingLesson.title_so.trim(), title_de: editingLesson.title_de.trim(), grammar_notes: editingLesson.grammar_notes ? editingLesson.grammar_notes.trim() : '', unit: editingLesson.unit, is_premium: editingLesson.is_premium }).eq('id', editingLesson.id);
    alert("Lesson saved!"); fetchLessons();
  } 

  async function handleDeleteLesson(id) { if (!window.confirm("Delete this lesson?")) return; await supabase.from('lessons').delete().eq('id', id); fetchLessons(); }
  async function handleAddVocab(e) { e.preventDefault(); const { data } = await supabase.from('vocabulary').insert({ lesson_id: editingLesson.id, de: newDe.trim(), so: newSo.trim() }).select(); if (data) { setVocabulary([...vocabulary, data[0]]); setNewDe(''); setNewSo(''); } }
  async function handleDeleteVocab(id) { await supabase.from('vocabulary').delete().eq('id', id); setVocabulary(vocabulary.filter(v => v.id !== id)); }

  // --- HANDLERS: ACTIVITIES & INLINE QUESTIONS ---
  function openNewActivityModal(lessonId = '') {
    setEditingActivity(null);
    setNewActivity({ lesson_id: lessonId, type: 'reading', title_so: '', title_de: '', content_so: '', content_de: '', image_url: '' });
    setActivityQuestions([]);
    setFillBlankQuestions([]);
    setWordBank('');
    setIsActivityModalOpen(true);
  }

  function openEditActivityModal(act) {
    setEditingActivity(act);
    if (act.type === 'fill_blank') {
      setWordBank(act.questions.wordBank ? act.questions.wordBank.join(', ') : '');
      setFillBlankQuestions(act.questions.sentences || []);
      setActivityQuestions([]);
    } else {
      setActivityQuestions(act.questions || []);
      setFillBlankQuestions([]);
      setWordBank('');
    }
    setIsActivityModalOpen(true);
  }

  function updateQuestion(index, field, value) {
    const updated = [...activityQuestions];
    updated[index][field] = value;
    setActivityQuestions(updated);
  }
  function removeQuestion(index) { const updated = [...activityQuestions]; updated.splice(index, 1); setActivityQuestions(updated); }
  
  function updateFbQuestion(index, field, value) {
    const updated = [...fillBlankQuestions];
    updated[index][field] = value;
    setFillBlankQuestions(updated);
  }
  function removeFbQuestion(index) { const updated = [...fillBlankQuestions]; updated.splice(index, 1); setFillBlankQuestions(updated); }

  async function handleSaveActivity(e) {
    e.preventDefault();
    let finalQuestions = newActivity.type === 'fill_blank' 
      ? { wordBank: wordBank.split(',').map(w => w.trim()).filter(w => w !== ''), sentences: fillBlankQuestions } 
      : activityQuestions;

    let cleanActivity;

    if (editingActivity) {
      // UPDATE EXISTING ACTIVITY
      cleanActivity = {
        title_so: editingActivity.title_so.trim(),
        title_de: editingActivity.title_de.trim(),
        content_so: editingActivity.content_so.trim(),
        content_de: editingActivity.content_de.trim(),
        image_url: editingActivity.image_url,
        type: editingActivity.type,
        lesson_id: editingActivity.lesson_id, // <--- THE FIX: Keep the original lesson_id!
        questions: finalQuestions
      };
      
      const { error } = await supabase.from('activities').update(cleanActivity).eq('id', editingActivity.id);
      if (!error) { 
        alert("Activity updated!"); 
        setIsActivityModalOpen(false); 
        fetchActivities(); 
        if (editingLesson) handleEditClick(editingLesson); 
      } else {
        alert("Error: " + error.message);
      }
    } else {
      // CREATE NEW ACTIVITY
      cleanActivity = {
        lesson_id: newActivity.lesson_id, // Use the selected lesson_id
        type: newActivity.type,
        title_so: newActivity.title_so.trim(),
        title_de: newActivity.title_de.trim(),
        content_so: newActivity.content_so.trim(),
        content_de: newActivity.content_de.trim(),
        image_url: newActivity.image_url,
        questions: finalQuestions
      };
      
      const { error } = await supabase.from('activities').insert(cleanActivity);
      if (!error) { 
        alert("Activity published!"); 
        setIsActivityModalOpen(false); 
        fetchActivities(); 
        if (editingLesson) handleEditClick(editingLesson); 
      } else {
        alert("Error: " + error.message);
      }
    }
  }

  async function handleDeleteActivity(id) {
    if (!window.confirm("Delete this activity?")) return;
    await supabase.from('activities').delete().eq('id', id); fetchActivities(); if (editingLesson) handleEditClick(editingLesson);
  }

  // --- HANDLERS: ARTICLES ---
  async function handleCreateArticle(e) {
    e.preventDefault(); setUploading(true); let imageUrl = '';
    if (imageFile) { const fileName = `${Date.now()}.${imageFile.name.split('.').pop()}`; const { error } = await supabase.storage.from('article-images').upload(fileName, imageFile); if (!error) { const { data: { publicUrl } } = supabase.storage.from('article-images').getPublicUrl(fileName); imageUrl = publicUrl; } }
    const cleanArticle = { title_so: newArticle.title_so.trim(), title_de: newArticle.title_de.trim(), body_so: newArticle.body_so.trim(), body_de: newArticle.body_de.trim(), image_url: imageUrl, author_id: session?.user?.id };
    const { error } = await supabase.from('articles').insert(cleanArticle);
    if (!error) { alert("Article published!"); setIsArticleModalOpen(false); setNewArticle({ title_so: '', title_de: '', body_so: '', body_de: '' }); setImageFile(null); fetchArticles(); }
    setUploading(false);
  }

  async function handleUpdateArticle(e) {
    e.preventDefault(); if (!editingArticle) return; setUploading(true); let imageUrl = editingArticle.image_url || '';
    if (imageFile) { const fileName = `${Date.now()}.${imageFile.name.split('.').pop()}`; const { error } = await supabase.storage.from('article-images').upload(fileName, imageFile); if (!error) { const { data: { publicUrl } } = supabase.storage.from('article-images').getPublicUrl(fileName); imageUrl = publicUrl; } }
    const cleanArticle = { title_so: editingArticle.title_so.trim(), title_de: editingArticle.title_de.trim(), body_so: editingArticle.body_so.trim(), body_de: editingArticle.body_de.trim(), image_url: imageUrl };
    const { error } = await supabase.from('articles').update(cleanArticle).eq('id', editingArticle.id);
    if (!error) { alert("Article updated!"); setIsArticleModalOpen(false); setEditingArticle(null); setImageFile(null); fetchArticles(); }
    setUploading(false);
  }

  async function handleDeleteArticle(id) { if (!window.confirm("Delete this article?")) return; await supabase.from('articles').delete().eq('id', id); fetchArticles(); }

  // --- FILTERS ---
  const filteredLessons = lessons.filter(l => { const matchesSearch = l.title_so.toLowerCase().includes(searchQuery.toLowerCase()) || l.id.toLowerCase().includes(searchQuery.toLowerCase()); const matchesLevel = l.level === lessonLevelFilter.toLowerCase(); return matchesSearch && matchesLevel; });
  const paginatedLessons = filteredLessons.slice((lessonPage - 1) * lessonsPerPage, lessonPage * lessonsPerPage);
  const filteredActivities = activities.filter(a => { if (!activitySearch) return true; const lowerSearch = activitySearch.toLowerCase(); return a.title_so.toLowerCase().includes(lowerSearch) || (lessons.find(l => l.id === a.lesson_id)?.title_so.toLowerCase().includes(lowerSearch)); });
  const paginatedActivities = filteredActivities.slice((activityPage - 1) * activitiesPerPage, activityPage * activitiesPerPage);
  const filteredArticles = articles.filter(a => { if (userRole === 'admin') return true; return a.author_id === session?.user?.id; });

  const allTabs = [{ key: 'lessons', label: 'Lessons', icon: '📚', roles: ['admin', 'a1_editor'] }, { key: 'activities', label: 'Activities', icon: '✏️', roles: ['admin', 'a1_editor'] }, { key: 'articles', label: 'Articles', icon: '📰', roles: ['admin', 'news_editor'] }, { key: 'users', label: 'Users', icon: '👥', roles: ['admin'] }];
  const visibleTabs = allTabs.filter(t => t.roles.includes(userRole));

  if (!session) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', backgroundColor: '#0F172A', padding: '20px', boxSizing: 'border-box' }}>
        <form onSubmit={async (e) => { e.preventDefault(); const { error } = await supabase.auth.signInWithPassword({ email, password }); if (error) setError(error.message); }} style={{ background: '#1E293B', padding: '40px', borderRadius: '24px', boxShadow: '0 10px 40px rgba(0,0,0,0.5)', width: '100%', maxWidth: '400px', color: 'white' }}>
          <h1 style={{ textAlign: 'center', marginBottom: '30px', fontSize: '28px', fontWeight: '900' }}>Jarmalka CMS</h1>
          {error && <p style={{ color: '#F43F5E', textAlign: 'center', background: '#450a0a', padding: '10px', borderRadius: '8px', fontSize: '14px' }}>{error}</p>}
          <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required style={{ width: '100%', padding: '14px', borderRadius: '8px', border: 'none', marginBottom: '15px', background: '#334155', color: 'white', fontSize: '16px', boxSizing: 'border-box' }} />
          <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required style={{ width: '100%', padding: '14px', borderRadius: '8px', border: 'none', marginBottom: '20px', background: '#334155', color: 'white', fontSize: '16px', boxSizing: 'border-box' }} />
          <Button type="submit" style={{ width: '100%', padding: '14px' }}>Login</Button>
        </form>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#F8FAFC', fontFamily: 'system-ui, sans-serif' }}>
      
      {/* SIDEBAR DESKTOP */}
      {!isMobile && (
        <div style={{ width: '260px', backgroundColor: '#0F172A', color: 'white', padding: '30px 20px', display: 'flex', flexDirection: 'column', position: 'sticky', top: 0, height: '100vh', boxSizing: 'border-box', flexShrink: 0 }}>
          <h1 style={{ fontSize: '24px', fontWeight: '900', marginBottom: '40px', letterSpacing: '-1px', color: '#F8FAFC' }}>Jarmalka <span style={{ color: '#6366F1' }}>CMS</span></h1>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {visibleTabs.map(tab => (
              <button key={tab.key} onClick={() => setActiveTab(tab.key)} style={{ padding: '14px', borderRadius: '10px', background: activeTab === tab.key ? '#6366F1' : 'transparent', color: activeTab === tab.key ? 'white' : '#94A3B8', border: 'none', textAlign: 'left', fontWeight: '700', cursor: 'pointer', fontSize: '15px', transition: 'all 0.2s' }} onMouseOver={(e) => { if (activeTab !== tab.key) e.target.style.background = '#1E293B'; }} onMouseOut={(e) => { if (activeTab !== tab.key) e.target.style.background = 'transparent'; }}>
                {tab.icon} {tab.label}
              </button>
            ))}
          </div>
          <div style={{ marginTop: 'auto', fontSize: '13px', color: '#64748B', borderTop: '1px solid #1E293B', paddingTop: '20px' }}>
            <p style={{ wordBreak: 'break-all', marginBottom: '5px' }}>Admin: <b style={{ color: 'white' }}>{session.user.email}</b></p>
            <p style={{ marginBottom: '15px' }}>Role: <b style={{ color: '#10B981', textTransform: 'uppercase' }}>{userRole}</b></p>
            <Button onClick={() => supabase.auth.signOut()} variant="danger" style={{ width: '100%' }}>Logout</Button>
          </div>
        </div>
      )}

      {/* MOBILE HEADER & TABS */}
      {isMobile && (
        <>
          <div style={{ position: 'fixed', top: 0, left: 0, right: 0, height: '60px', backgroundColor: '#0F172A', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px', zIndex: 100, boxSizing: 'border-box' }}>
            <h1 style={{ fontSize: '18px', fontWeight: '900', margin: 0 }}>Jarmalka CMS</h1>
            <button onClick={() => supabase.auth.signOut()} style={{ padding: '6px 12px', background: '#F43F5E', color: 'white', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: 'bold' }}>Logout</button>
          </div>
          <div style={{ position: 'fixed', top: '60px', left: 0, right: 0, height: '50px', backgroundColor: '#1E293B', display: 'flex', alignItems: 'center', padding: '0 10px', gap: '8px', overflowX: 'auto', zIndex: 99, boxSizing: 'border-box' }}>
            {visibleTabs.map(tab => (
              <button key={tab.key} onClick={() => setActiveTab(tab.key)} style={{ padding: '8px 16px', borderRadius: '20px', background: activeTab === tab.key ? '#6366F1' : 'transparent', color: activeTab === tab.key ? 'white' : '#94A3B8', border: 'none', fontWeight: 'bold', fontSize: '13px', whiteSpace: 'nowrap', cursor: 'pointer' }}>
                {tab.icon} {tab.label}
              </button>
            ))}
          </div>
        </>
      )}

      {/* MAIN CONTENT */}
      <div style={{ flex: 1, padding: isMobile ? '126px 16px 30px 16px' : '40px', overflowY: 'auto', boxSizing: 'border-box', minWidth: 0 }}>
        
        {/* LESSONS TAB */}
        {activeTab === 'lessons' && (
          <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
            <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', justifyContent: 'space-between', alignItems: isMobile ? 'stretch' : 'center', marginBottom: '20px', gap: '10px' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '24px', color: '#0F172A' }}>Lessons Management</h2>
                <p style={{ margin: '5px 0 0', color: '#64748B', fontSize: '14px' }}>Create, edit, and manage your curriculum.</p>
              </div>
              <Button onClick={() => { setEditingLesson(null); setNewLesson({ id: '', level: lessonLevelFilter.toLowerCase(), unit: 1, title_so: '', title_de: '', grammar_notes: '', is_premium: false }); setIsLessonModalOpen(true); }} variant="primary" style={{ padding: '12px 20px' }}>+ Create Lesson</Button>
            </div>
            <Card>
              <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: '15px', marginBottom: '20px' }}>
                <div style={{ display: 'flex', gap: '6px', background: '#F1F5F9', padding: '6px', borderRadius: '12px' }}>
                  {['A1', 'A2', 'B1'].map(level => (
                    <button key={level} onClick={() => { setLessonLevelFilter(level); setLessonPage(1); }} style={{ flex: 1, padding: '8px 16px', borderRadius: '8px', border: 'none', fontWeight: 'bold', cursor: 'pointer', backgroundColor: lessonLevelFilter === level ? '#FFF' : 'transparent', boxShadow: lessonLevelFilter === level ? '0 2px 10px rgba(0,0,0,0.05)' : 'none', color: lessonLevelFilter === level ? '#0F172A' : '#64748B', fontSize: '14px' }}>{level}</button>
                  ))}
                </div>
                <Input placeholder="🔍 Search lessons..." value={searchQuery} onChange={(e) => { setSearchQuery(e.target.value); setLessonPage(1); }} style={{ marginBottom: 0, flex: 1 }} />
              </div>
              <TableWrap>
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '600px' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid #F1F5F9', textAlign: 'left' }}>
                      <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Unit</th>
                      <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Title</th>
                      <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Type</th>
                      <th style={{ padding: '12px', fontSize: '13px', color: '#64748B', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedLessons.map((lesson) => (
                      <tr key={lesson.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                        <td style={{ padding: '12px', fontWeight: '900', color: '#6366F1' }}>{lesson.unit}</td>
                        <td style={{ padding: '12px', fontWeight: '600', color: '#1E293B' }}>{lesson.title_so}</td>
                        <td style={{ padding: '12px' }}>{lesson.is_premium ? '💎 Premium' : 'Free'}</td>
                        <td style={{ padding: '12px', textAlign: 'right' }}>
                          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                            <Button variant="secondary" onClick={() => handleEditClick(lesson)} style={{ padding: '6px 12px', fontSize: '12px' }}>Manage</Button>
                            <Button variant="danger" onClick={() => handleDeleteLesson(lesson.id)} style={{ padding: '6px 12px', fontSize: '12px' }}>Delete</Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableWrap>
              <Pagination currentPage={lessonPage} totalItems={filteredLessons.length} itemsPerPage={lessonsPerPage} onPageChange={setLessonPage} />
            </Card>
          </div>
        )}

        {/* ACTIVITIES TAB */}
        {activeTab === 'activities' && (
          <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
            <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', justifyContent: 'space-between', alignItems: isMobile ? 'stretch' : 'center', marginBottom: '20px', gap: '10px' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '24px', color: '#0F172A' }}>All Activities</h2>
                <p style={{ margin: '5px 0 0', color: '#64748B', fontSize: '14px' }}>Manage reading, grammar, and listening tasks.</p>
              </div>
              <Button onClick={() => openNewActivityModal()} variant="primary" style={{ padding: '12px 20px' }}>+ Create Activity</Button>
            </div>
            <Card>
              <div style={{ marginBottom: '20px' }}><Input placeholder="🔍 Search activities by title or lesson..." value={activitySearch} onChange={(e) => { setActivitySearch(e.target.value); setActivityPage(1); }} style={{ marginBottom: 0 }} /></div>
              <TableWrap>
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '600px' }}>
                  <thead><tr style={{ borderBottom: '2px solid #F1F5F9', textAlign: 'left' }}><th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Lesson</th><th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Type</th><th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Title</th><th style={{ padding: '12px', fontSize: '13px', color: '#64748B', textAlign: 'right' }}>Actions</th></tr></thead>
                  <tbody>
                    {paginatedActivities.map((act) => {
                      const lesson = lessons.find(l => l.id === act.lesson_id);
                      return (
                        <tr key={act.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                          <td style={{ padding: '12px', fontSize: '13px', color: '#64748B', maxWidth: '200px' }}>{lesson ? lesson.title_so : act.lesson_id}</td>
                          <td style={{ padding: '12px' }}><Badge type={act.type} /></td>
                          <td style={{ padding: '12px', fontWeight: '600', color: '#1E293B' }}>{act.title_so}</td>
                          <td style={{ padding: '12px', textAlign: 'right' }}>
                            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                              <Button variant="secondary" onClick={() => openEditActivityModal(act)} style={{ padding: '6px 12px', fontSize: '12px' }}>Edit</Button>
                              <Button variant="danger" onClick={() => handleDeleteActivity(act.id)} style={{ padding: '6px 12px', fontSize: '12px' }}>Delete</Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </TableWrap>
              <Pagination currentPage={activityPage} totalItems={filteredActivities.length} itemsPerPage={activitiesPerPage} onPageChange={setActivityPage} />
            </Card>
          </div>
        )}

        {/* ARTICLES TAB */}
        {activeTab === 'articles' && (
          <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
            <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', justifyContent: 'space-between', alignItems: isMobile ? 'stretch' : 'center', marginBottom: '20px', gap: '10px' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '24px', color: '#0F172A' }}>News Articles</h2>
                <p style={{ margin: '5px 0 0', color: '#64748B', fontSize: '14px' }}>Publish and manage the news feed.</p>
              </div>
              <Button onClick={() => { setEditingArticle(null); setNewArticle({ title_so: '', title_de: '', body_so: '', body_de: '' }); setImageFile(null); setIsArticleModalOpen(true); }} variant="primary" style={{ padding: '12px 20px' }}>+ Create Article</Button>
            </div>
            <Card>
              {filteredArticles.map(a => (
                <div key={a.id} style={{ display: 'flex', gap: '15px', borderBottom: '1px solid #F1F5F9', paddingBottom: '15px', marginBottom: '15px', alignItems: 'center' }}>
                  {a.image_url && <img src={a.image_url} alt="cover" style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '8px' }} />}
                  <div style={{ flex: 1 }}><h4 style={{ margin: '0 0 5px 0', fontSize: '16px', color: '#1E293B' }}>{a.title_so}</h4><p style={{ margin: 0, fontSize: '13px', color: '#64748B' }}>{a.title_de}</p></div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <Button variant="secondary" onClick={() => { setEditingArticle(a); setImageFile(null); setIsArticleModalOpen(true); }} style={{ padding: '6px 12px', fontSize: '12px' }}>Edit</Button>
                    <Button variant="danger" onClick={() => handleDeleteArticle(a.id)} style={{ padding: '6px 12px', fontSize: '12px' }}>Delete</Button>
                  </div>
                </div>
              ))}
              {filteredArticles.length === 0 && <p style={{ textAlign: 'center', color: '#94A3B8', padding: '30px' }}>No articles yet.</p>}
            </Card>
          </div>
        )}

        {/* USERS TAB */}
        {activeTab === 'users' && userRole === 'admin' && (
          <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
            <div style={{ marginBottom: '20px' }}>
              <h2 style={{ margin: 0, fontSize: '24px', color: '#0F172A' }}>User Management</h2>
              <p style={{ margin: '5px 0 0', color: '#64748B', fontSize: '14px' }}>Total Registered Users: <b>{userTotal}</b></p>
            </div>
            <Card>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <Input placeholder="🔍 Search by email..." value={userSearch} onChange={(e) => { setUserSearch(e.target.value); setUserPage(0); }} style={{ marginBottom: 0, maxWidth: '300px' }} />
                {isUsersLoading && <span style={{ fontSize: '14px', color: '#6366F1' }}>Loading...</span>}
              </div>
              <TableWrap>
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '800px' }}>
                  <thead><tr style={{ borderBottom: '2px solid #F1F5F9', textAlign: 'left' }}><th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Email</th><th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>XP</th><th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Last Active</th><th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Premium</th><th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Role</th></tr></thead>
                  <tbody>
                    {users.map(u => (
                      <tr key={u.user_id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                        <td style={{ padding: '12px', fontWeight: 'bold', fontSize: '13px', wordBreak: 'break-all' }}>{u.email}</td>
                        <td style={{ padding: '12px', fontWeight: '900', fontSize: '13px', color: '#6366F1' }}>{u.total_xp}</td>
                        <td style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>{u.last_active_date ? new Date(u.last_active_date).toLocaleDateString() : 'Never'}</td>
                        <td style={{ padding: '12px' }}><Button variant={u.is_premium ? 'danger' : 'success'} onClick={async () => { await supabase.from('user_stats').update({ is_premium: !u.is_premium }).eq('user_id', u.user_id); fetchUsers(); }} style={{ padding: '4px 8px', fontSize: '11px' }}>{u.is_premium ? 'Revoke' : 'Grant'}</Button></td>
                        <td style={{ padding: '12px' }}><select value={u.role || 'user'} onChange={async (e) => { await supabase.from('user_stats').update({ role: e.target.value }).eq('user_id', u.user_id); fetchUsers(); }} style={{ padding: '6px', borderRadius: '6px', border: '1px solid #E2E8F0', fontSize: '12px' }}><option value="user">User</option><option value="news_editor">News Editor</option><option value="a1_editor">A1 Editor</option><option value="admin">Admin</option></select></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableWrap>
              <Pagination currentPage={userPage + 1} totalItems={userTotal} itemsPerPage={usersPerPage} onPageChange={(p) => setUserPage(p - 1)} />
            </Card>
          </div>
        )}
      </div>

      {/* --- MODALS --- */}

      {/* LESSON MODAL */}
      <Modal isOpen={isLessonModalOpen} onClose={() => setIsLessonModalOpen(false)} title={editingLesson ? `Manage: ${editingLesson.title_so}` : 'Create New Lesson'} maxWidth="800px">
        {!editingLesson ? (
          <form onSubmit={handleCreateLesson}>
            <Input placeholder="ID (e.g., a1-01-vacation)" value={newLesson.id} onChange={(e) => setNewLesson({...newLesson, id: e.target.value})} required />
            <div style={{ display: 'flex', gap: '15px' }}>
              <Input type="number" placeholder="Unit Number" value={newLesson.unit} onChange={(e) => setNewLesson({...newLesson, unit: parseInt(e.target.value)})} required style={{ flex: 1 }} />
              <select value={newLesson.level} onChange={(e) => setNewLesson({...newLesson, level: e.target.value})} style={{ flex: 1, padding: '12px', borderRadius: '10px', border: '1px solid #E2E8F0', backgroundColor: '#F8FAFC', fontSize: '15px' }}><option value="a1">Level A1</option><option value="a2">Level A2</option><option value="b1">Level B1</option></select>
            </div>
            <Input placeholder="Title (Somali)" value={newLesson.title_so} onChange={(e) => setNewLesson({...newLesson, title_so: e.target.value})} required />
            <Input placeholder="Title (German)" value={newLesson.title_de} onChange={(e) => setNewLesson({...newLesson, title_de: e.target.value})} required />
            <textarea placeholder="Grammar Notes (Optional)" value={newLesson.grammar_notes} onChange={(e) => setNewLesson({...newLesson, grammar_notes: e.target.value})} style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #E2E8F0', minHeight: '80px', marginBottom: '15px', fontFamily: 'inherit', fontSize: '15px', boxSizing: 'border-box' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
              <input type="checkbox" checked={newLesson.is_premium} onChange={(e) => setNewLesson({...newLesson, is_premium: e.target.checked})} style={{ width: '20px', height: '20px' }} /><label style={{ fontWeight: 'bold', fontSize: '15px' }}>Require Premium</label>
            </div>
            <Button type="submit" variant="success" style={{ width: '100%', padding: '14px' }}>Create Lesson</Button>
          </form>
        ) : (
          <div>
            <div style={{ backgroundColor: '#F8FAFC', padding: '20px', borderRadius: '16px', marginBottom: '20px', border: '1px solid #E2E8F0' }}>
              <h4 style={{ margin: '0 0 15px 0', fontSize: '18px', color: '#0F172A' }}>Lesson Details</h4>
              <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap', marginBottom: '10px' }}>
                <Input type="text" value={editingLesson.title_so} onChange={(e) => setEditingLesson({...editingLesson, title_so: e.target.value})} placeholder="Title Somali" style={{ flex: 1 }} />
                <Input type="text" value={editingLesson.title_de} onChange={(e) => setEditingLesson({...editingLesson, title_de: e.target.value})} placeholder="Title German" style={{ flex: 1 }} />
              </div>
              <textarea value={editingLesson.grammar_notes || ''} onChange={(e) => setEditingLesson({...editingLesson, grammar_notes: e.target.value})} style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #E2E8F0', minHeight: '80px', marginBottom: '15px', fontFamily: 'inherit', fontSize: '15px', boxSizing: 'border-box' }} placeholder="Grammar Notes" />
              <Button onClick={handleSaveLesson} variant="success" style={{ width: '100%' }}>Save Lesson Details</Button>
            </div>
            
            <div style={{ backgroundColor: '#F8FAFC', padding: '20px', borderRadius: '16px', marginBottom: '20px', border: '1px solid #E2E8F0' }}>
              <h4 style={{ margin: '0 0 15px 0', fontSize: '18px', color: '#0F172A' }}>Vocabulary ({vocabulary.length})</h4>
              <form onSubmit={handleAddVocab} style={{ display: 'flex', gap: '10px', marginBottom: '15px', flexWrap: 'wrap' }}>
                <Input placeholder="German Word" value={newDe} onChange={(e) => setNewDe(e.target.value)} required style={{ flex: 1, marginBottom: 0 }} />
                <Input placeholder="Somali Translation" value={newSo} onChange={(e) => setNewSo(e.target.value)} required style={{ flex: 1, marginBottom: 0 }} />
                <Button type="submit" variant="primary">Add</Button>
              </form>
              <div style={{ maxHeight: '200px', overflowY: 'auto', backgroundColor: '#FFF', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                {vocabulary.map(v => (
                  <div key={v.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 15px', borderBottom: '1px solid #F1F5F9' }}><span style={{ fontSize: '14px' }}><b>{v.de}</b> — {v.so}</span><button onClick={() => handleDeleteVocab(v.id)} style={{ color: '#F43F5E', border: 'none', background: 'none', cursor: 'pointer', fontWeight: 'bold' }}>X</button></div>
                ))}
                {vocabulary.length === 0 && <div style={{ padding: '15px', color: '#94A3B8', fontSize: '13px', fontStyle: 'italic', textAlign: 'center' }}>No vocabulary yet.</div>}
              </div>
            </div>
            
            <div style={{ backgroundColor: '#F8FAFC', padding: '20px', borderRadius: '16px', border: '1px solid #E2E8F0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                <h4 style={{ margin: 0, fontSize: '18px', color: '#0F172A' }}>Activities ({lessonActivities.length})</h4>
                <Button onClick={() => openNewActivityModal(editingLesson.id)} variant="primary" style={{ padding: '8px 12px', fontSize: '12px' }}>+ Add Activity</Button>
              </div>
              {lessonActivities.map(act => (
                <div key={act.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '15px', backgroundColor: '#FFF', borderRadius: '10px', border: '1px solid #E2E8F0', marginBottom: '10px', alignItems: 'center' }}>
                  <div><span style={{ fontWeight: 'bold', fontSize: '15px', color: '#1E293B' }}>{act.title_so}</span><span style={{ fontSize: '12px', color: '#64748B', marginLeft: '10px', textTransform: 'uppercase', fontWeight: 'bold' }}>({act.type})</span></div>
                  <div style={{ display: 'flex', gap: '8px' }}><Button variant="secondary" onClick={() => openEditActivityModal(act)} style={{ padding: '6px 10px', fontSize: '12px' }}>Edit</Button><Button variant="danger" onClick={() => handleDeleteActivity(act.id)} style={{ padding: '6px 10px', fontSize: '12px' }}>Del</Button></div>
                </div>
              ))}
              {lessonActivities.length === 0 && <p style={{ color: '#94A3B8', fontSize: '14px', fontStyle: 'italic', textAlign: 'center', margin: 0 }}>No activities yet.</p>}
            </div>
          </div>
        )}
      </Modal>

      {/* ACTIVITY MODAL (WITH INLINE EDITING) */}
      <Modal isOpen={isActivityModalOpen} onClose={() => setIsActivityModalOpen(false)} title={editingActivity ? 'Edit Activity' : 'Create New Activity'} maxWidth="800px">
        <form onSubmit={handleSaveActivity}>
          {!editingActivity && (
            <select value={newActivity.lesson_id} onChange={(e) => setNewActivity({...newActivity, lesson_id: e.target.value})} required style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #E2E8F0', backgroundColor: '#F8FAFC', marginBottom: '15px', fontSize: '15px' }}>
              <option value="">Select Lesson...</option>
              {lessons.map(l => <option key={l.id} value={l.id}>{l.level.toUpperCase()} - {l.title_so}</option>)}
            </select>
          )}
          <select value={editingActivity ? editingActivity.type : newActivity.type} onChange={(e) => editingActivity ? setEditingActivity({...editingActivity, type: e.target.value}) : setNewActivity({...newActivity, type: e.target.value})} style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #E2E8F0', backgroundColor: '#F8FAFC', marginBottom: '15px', fontSize: '15px' }}>
            <option value="reading">Reading</option><option value="listening">Listening</option><option value="grammar">Grammar</option><option value="fill_blank">Fill in the Blank</option>
          </select>
          <Input placeholder="Title (Somali)" value={editingActivity ? editingActivity.title_so : newActivity.title_so} onChange={(e) => editingActivity ? setEditingActivity({...editingActivity, title_so: e.target.value}) : setNewActivity({...newActivity, title_so: e.target.value})} required />
          <Input placeholder="Title (German)" value={editingActivity ? editingActivity.title_de : newActivity.title_de} onChange={(e) => editingActivity ? setEditingActivity({...editingActivity, title_de: e.target.value}) : setNewActivity({...newActivity, title_de: e.target.value})} required />
          
          <div style={{ border: '2px solid #E2E8F0', padding: '20px', borderRadius: '12px', backgroundColor: '#F8FAFC', marginBottom: '20px' }}>
            <label style={{ fontWeight: 'bold', fontSize: '14px', marginBottom: '10px', display: 'block', color: '#334155' }}>German Content (For TTS):</label>
            <textarea value={editingActivity ? editingActivity.content_de : newActivity.content_de} onChange={(e) => editingActivity ? setEditingActivity({...editingActivity, content_de: e.target.value}) : setNewActivity({...newActivity, content_de: e.target.value})} required style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #CBD5E1', minHeight: '100px', marginBottom: '15px', fontFamily: 'inherit', fontSize: '15px', boxSizing: 'border-box' }} />
            <Button type="button" variant="primary" onClick={() => { const text = editingActivity ? editingActivity.content_de : newActivity.content_de; if ('speechSynthesis' in window) { window.speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'de-DE'; window.speechSynthesis.speak(u); } }} style={{ backgroundColor: '#1CB0F6', width: '100%' }}>🔊 Listen to German Text</Button>
          </div>

          <textarea placeholder="Somali Translation..." value={editingActivity ? editingActivity.content_so : newActivity.content_so} onChange={(e) => editingActivity ? setEditingActivity({...editingActivity, content_so: e.target.value}) : setNewActivity({...newActivity, content_so: e.target.value})} required style={{ width: '100%', padding: '12px', borderRadius: '12px', border: '1px solid #E2E8F0', minHeight: '80px', marginBottom: '20px', fontFamily: 'inherit', fontSize: '15px', boxSizing: 'border-box' }} />

          {/* QUESTIONS SECTION */}
          <div style={{ marginTop: '20px', borderTop: '2px solid #E2E8F0', paddingTop: '20px' }}>
            <h4 style={{ margin: '0 0 15px 0', fontSize: '18px', color: '#0F172A' }}>Questions ({newActivity.type === 'fill_blank' ? fillBlankQuestions.length : activityQuestions.length})</h4>
            
            {(editingActivity ? editingActivity.type : newActivity.type) === 'fill_blank' ? (
              <div>
                <Input placeholder="Word Bank (comma separated)" value={wordBank} onChange={(e) => setWordBank(e.target.value)} />
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '15px' }}>
                  {fillBlankQuestions.map((q, i) => (
                    <Card key={i} style={{ padding: '15px', backgroundColor: '#F8FAFC', display: 'flex', gap: '10px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
                      <div style={{ flex: 2, minWidth: '200px' }}><Input placeholder="Sentence (use ___ for blank)" value={q.text} onChange={(e) => updateFbQuestion(i, 'text', e.target.value)} style={{ marginBottom: 0 }} /></div>
                      <div style={{ flex: 1, minWidth: '100px' }}><Input placeholder="Answer" value={q.answer} onChange={(e) => updateFbQuestion(i, 'answer', e.target.value)} style={{ marginBottom: 0 }} /></div>
                      <Button type="button" variant="danger" onClick={() => removeFbQuestion(i)} style={{ padding: '12px' }}>Delete</Button>
                    </Card>
                  ))}
                </div>
                <Button type="button" variant="secondary" onClick={() => setFillBlankQuestions([...fillBlankQuestions, { text: '', answer: '' }])}>+ Add Blank Sentence</Button>
              </div>
            ) : (
              <div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', marginBottom: '15px' }}>
                  {activityQuestions.map((q, i) => (
                    <Card key={i} style={{ padding: '15px', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                      <div style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
                        <Input placeholder="Question" value={q.question} onChange={(e) => updateQuestion(i, 'question', e.target.value)} style={{ flex: 2, marginBottom: 0 }} />
                        <Button type="button" variant="danger" onClick={() => removeQuestion(i)} style={{ padding: '12px' }}>Delete</Button>
                      </div>
                      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                        <Input placeholder="Options (comma separated)" value={Array.isArray(q.options) ? q.options.join(', ') : q.options} onChange={(e) => updateQuestion(i, 'options', e.target.value.split(',').map(s => s.trim()))} style={{ flex: 2, marginBottom: 0 }} />
                        <Input placeholder="Correct Answer" value={q.answer} onChange={(e) => updateQuestion(i, 'answer', e.target.value)} style={{ flex: 1, marginBottom: 0 }} />
                      </div>
                    </Card>
                  ))}
                </div>
                <Button type="button" variant="secondary" onClick={() => setActivityQuestions([...activityQuestions, { question: '', options: [], answer: '' }])}>+ Add Question</Button>
              </div>
            )}
          </div>

          <Button type="submit" variant="success" style={{ marginTop: '30px', width: '100%', padding: '16px', fontSize: '16px' }}>{editingActivity ? 'Save Activity Changes' : 'Publish Activity'}</Button>
        </form>
      </Modal>

      {/* ARTICLE MODAL */}
      <Modal isOpen={isArticleModalOpen} onClose={() => setIsArticleModalOpen(false)} title={editingArticle ? 'Edit Article' : 'Create New Article'} maxWidth="800px">
        <form onSubmit={editingArticle ? handleUpdateArticle : handleCreateArticle}>
          <Input placeholder="Title (Somali)" value={editingArticle ? editingArticle.title_so : newArticle.title_so} onChange={(e) => editingArticle ? setEditingArticle({...editingArticle, title_so: e.target.value}) : setNewArticle({...newArticle, title_so: e.target.value})} required />
          <Input placeholder="Title (German)" value={editingArticle ? editingArticle.title_de : newArticle.title_de} onChange={(e) => editingArticle ? setEditingArticle({...editingArticle, title_de: e.target.value}) : setNewArticle({...newArticle, title_de: e.target.value})} required />
          
          {editingArticle && editingArticle.image_url && !imageFile && (
            <div style={{ marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '10px' }}><img src={editingArticle.image_url} alt="Current" style={{ width: '50px', height: '50px', objectFit: 'cover', borderRadius: '8px' }} /><span style={{ fontSize: '13px', color: '#64748B' }}>Current Image (Upload new to replace)</span></div>
          )}
          <input type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files[0])} style={{ marginBottom: '15px', width: '100%', fontSize: '14px' }} />
          
          <textarea placeholder="Body (Somali)" value={editingArticle ? editingArticle.body_so : newArticle.body_so} onChange={(e) => editingArticle ? setEditingArticle({...editingArticle, body_so: e.target.value}) : setNewArticle({...newArticle, body_so: e.target.value})} required style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #E2E8F0', minHeight: '150px', marginBottom: '15px', fontFamily: 'inherit', fontSize: '15px', boxSizing: 'border-box' }} />
          <textarea placeholder="Body (German)" value={editingArticle ? editingArticle.body_de : newArticle.body_de} onChange={(e) => editingArticle ? setEditingArticle({...editingArticle, body_de: e.target.value}) : setNewArticle({...newArticle, body_de: e.target.value})} required style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #E2E8F0', minHeight: '150px', marginBottom: '15px', fontFamily: 'inherit', fontSize: '15px', boxSizing: 'border-box' }} />
          
          <Button type="submit" variant="success" disabled={uploading} style={{ width: '100%', padding: '14px' }}>{uploading ? 'Saving...' : (editingArticle ? 'Save Changes' : 'Publish Article')}</Button>
        </form>
      </Modal>
    </div>
  );
} 