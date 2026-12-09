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
const Input = (props) => <input {...props} style={{ width: '100%', padding: '12px 16px', borderRadius: '10px', border: '1px solid #E2E8F0', fontSize: '16px', outline: 'none', backgroundColor: '#F8FAFC', marginBottom: '12px', boxSizing: 'border-box', ...props.style }} />;
const Button = ({ children, onClick, type = 'button', variant = 'primary', style }) => {
  const base = { padding: '10px 16px', borderRadius: '10px', border: 'none', fontWeight: '700', cursor: 'pointer', fontSize: '14px', transition: 'all 0.2s' };
  const variants = {
    primary: { backgroundColor: '#6366F1', color: 'white' },
    danger: { backgroundColor: '#F43F5E', color: 'white' },
    secondary: { backgroundColor: '#F1F5F9', color: '#334155' },
    success: { backgroundColor: '#10B981', color: 'white' }
  };
  return <button type={type} onClick={onClick} style={{ ...base, ...variants[variant], ...style }}>{children}</button>;
};

const TableWrap = ({ children }) => (
  <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
    {children}
  </div>
);

const Modal = ({ isOpen, onClose, title, children, maxWidth = '600px' }) => {
  if (!isOpen) return null;
  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(15,23,42,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '20px' }}>
      <div style={{ backgroundColor: '#FFF', borderRadius: '16px', width: '100%', maxWidth, maxHeight: '90vh', display: 'flex', flexDirection: 'column', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
        <div style={{ padding: '20px', borderBottom: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0, fontSize: '20px', color: '#0F172A' }}>{title}</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', color: '#94A3B8' }}>✕</button>
        </div>
        <div style={{ padding: '20px', overflowY: 'auto', flex: 1 }}>
          {children}
        </div>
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

  // Search & Pagination States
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

  // Modal States
  const [isLessonModalOpen, setIsLessonModalOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState(null);
  const [lessonActivities, setLessonActivities] = useState([]); 
  
  const [isActivityModalOpen, setIsActivityModalOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState(null);

  const [isArticleModalOpen, setIsArticleModalOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  // Lesson Form States
  const [newLesson, setNewLesson] = useState({ id: '', level: 'a1', unit: 1, title_so: '', title_de: '', grammar_notes: '', is_premium: false, author_id: '' });
  const [vocabulary, setVocabulary] = useState([]); // <--- VOCABULARY STATE
  const [newDe, setNewDe] = useState('');
  const [newSo, setNewSo] = useState('');

  // Activity Form States
  const [newActivity, setNewActivity] = useState({ lesson_id: '', type: 'reading', title_so: '', title_de: '', content_so: '', content_de: '', image_url: '' });
  const [wordBank, setWordBank] = useState('');
  const [fbSentence, setFbSentence] = useState('');
  const [fbAnswer, setFbAnswer] = useState('');
  const [fillBlankQuestions, setFillBlankQuestions] = useState([]);
  const [activityQuestions, setActivityQuestions] = useState([]);
  const [newQ, setNewQ] = useState({ question: '', options: '', answer: '' });

  // Article Form States
  const [newArticle, setNewArticle] = useState({ title_so: '', title_de: '', body_so: '', body_de: '', author_id: '' });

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
      fetchLessons();
      fetchActivities();
      if (userRole === 'admin') fetchUsers();
      if (userRole === 'admin' || userRole === 'news_editor') fetchArticles();
    }
  }, [session, activeTab, userRole]);

  useEffect(() => {
    if (userRole === 'admin') fetchUsers();
  }, [userSearch, userPage]);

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
    // Fetch vocabulary for this lesson
    const { data: vocabData } = await supabase.from('vocabulary').select('*').eq('lesson_id', lesson.id);
    if (vocabData) setVocabulary(vocabData);
    // Fetch activities for this lesson
    const { data: actData } = await supabase.from('activities').select('*').eq('lesson_id', lesson.id);
    if (actData) setLessonActivities(actData);
    setIsLessonModalOpen(true);
  }

  async function handleSaveLesson() {
    await supabase.from('lessons').update({ title_so: editingLesson.title_so.trim(), title_de: editingLesson.title_de.trim(), grammar_notes: editingLesson.grammar_notes ? editingLesson.grammar_notes.trim() : '', unit: editingLesson.unit, is_premium: editingLesson.is_premium }).eq('id', editingLesson.id);
    alert("Lesson saved!"); fetchLessons();
  } 

  async function handleDeleteLesson(id) {
    if (!window.confirm("Delete this lesson and all its activities?")) return;
    await supabase.from('lessons').delete().eq('id', id); fetchLessons(); fetchActivities();
  }

  async function handleAddVocab(e) {
    e.preventDefault();
    const { data } = await supabase.from('vocabulary').insert({ lesson_id: editingLesson.id, de: newDe.trim(), so: newSo.trim() }).select();
    if (data) { setVocabulary([...vocabulary, data[0]]); setNewDe(''); setNewSo(''); }
  }

  async function handleDeleteVocab(id) { 
    await supabase.from('vocabulary').delete().eq('id', id); 
    setVocabulary(vocabulary.filter(v => v.id !== id)); 
  }

  // --- HANDLERS: ACTIVITIES ---
  async function handleCreateActivity(e) {
    e.preventDefault();
    let finalQuestions = newActivity.type === 'fill_blank' 
      ? { wordBank: wordBank.split(',').map(w => w.trim()).filter(w => w !== ''), sentences: fillBlankQuestions.map(q => ({ text: q.text.trim(), answer: q.answer.trim() })) } 
      : activityQuestions.map(q => ({ question: q.question.trim(), options: q.options.map(o => o.trim()), answer: q.answer.trim() }));
    const cleanActivity = { ...newActivity, title_so: newActivity.title_so.trim(), title_de: newActivity.title_de.trim(), content_so: newActivity.content_so.trim(), content_de: newActivity.content_de.trim(), questions: finalQuestions };
    const { error } = await supabase.from('activities').insert(cleanActivity);
    if (!error) { alert("Activity published!"); setIsActivityModalOpen(false); fetchActivities(); if (editingLesson) handleEditClick(editingLesson); } else alert("Error: " + error.message);
  }

  async function handleUpdateActivity() {
    if (!editingActivity) return;
    const { error } = await supabase.from('activities').update({ title_so: editingActivity.title_so.trim(), title_de: editingActivity.title_de.trim(), content_so: editingActivity.content_so.trim(), content_de: editingActivity.content_de.trim(), image_url: editingActivity.image_url, questions: editingActivity.questions }).eq('id', editingActivity.id);
    if (!error) { alert("Activity updated!"); setIsActivityModalOpen(false); fetchActivities(); if (editingLesson) handleEditClick(editingLesson); } else alert("Error: " + error.message);
  }

  async function handleDeleteActivity(id) {
    if (!window.confirm("Delete this activity?")) return;
    await supabase.from('activities').delete().eq('id', id); fetchActivities(); if (editingLesson) handleEditClick(editingLesson);
  }

  function handleAddQuestion(e) {
    e.preventDefault();
    setActivityQuestions([...activityQuestions, { question: newQ.question.trim(), options: newQ.options.split(',').map(s => s.trim()).filter(s => s !== ''), answer: newQ.answer.trim() }]);
    setNewQ({ question: '', options: '', answer: '' });
  }

  // --- HANDLERS: ARTICLES ---
  async function handleCreateArticle(e) {
    e.preventDefault(); setUploading(true); let imageUrl = '';
    if (imageFile) {
      const fileName = `${Date.now()}.${imageFile.name.split('.').pop()}`;
      const { error } = await supabase.storage.from('article-images').upload(fileName, imageFile);
      if (!error) { const { data: { publicUrl } } = supabase.storage.from('article-images').getPublicUrl(fileName); imageUrl = publicUrl; }
    }
    const cleanArticle = { title_so: newArticle.title_so.trim(), title_de: newArticle.title_de.trim(), body_so: newArticle.body_so.trim(), body_de: newArticle.body_de.trim(), image_url: imageUrl, author_id: session?.user?.id };
    const { error } = await supabase.from('articles').insert(cleanArticle);
    if (!error) { alert("Article published!"); setIsArticleModalOpen(false); setNewArticle({ title_so: '', title_de: '', body_so: '', body_de: '' }); setImageFile(null); fetchArticles(); }
    setUploading(false);
  }

  async function handleUpdateArticle(e) {
    e.preventDefault();
    if (!editingArticle) return;
    setUploading(true); let imageUrl = editingArticle.image_url || '';
    if (imageFile) {
      const fileName = `${Date.now()}.${imageFile.name.split('.').pop()}`;
      const { error } = await supabase.storage.from('article-images').upload(fileName, imageFile);
      if (!error) { const { data: { publicUrl } } = supabase.storage.from('article-images').getPublicUrl(fileName); imageUrl = publicUrl; }
    }
    const cleanArticle = { title_so: editingArticle.title_so.trim(), title_de: editingArticle.title_de.trim(), body_so: editingArticle.body_so.trim(), body_de: editingArticle.body_de.trim(), image_url: imageUrl };
    const { error } = await supabase.from('articles').update(cleanArticle).eq('id', editingArticle.id);
    if (!error) { alert("Article updated!"); setIsArticleModalOpen(false); setEditingArticle(null); setImageFile(null); fetchArticles(); }
    setUploading(false);
  }

  async function handleDeleteArticle(id) {
    if (!window.confirm("Delete this article?")) return;
    await supabase.from('articles').delete().eq('id', id); fetchArticles();
  }

  // --- FILTERS & PAGINATION ---
  const filteredLessons = lessons.filter(l => {
    const matchesSearch = l.title_so.toLowerCase().includes(searchQuery.toLowerCase()) || l.id.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesLevel = l.level === lessonLevelFilter.toLowerCase();
    return matchesSearch && matchesLevel;
  });
  const paginatedLessons = filteredLessons.slice((lessonPage - 1) * lessonsPerPage, lessonPage * lessonsPerPage);

  const filteredActivities = activities.filter(a => {
    if (!activitySearch) return true;
    const lowerSearch = activitySearch.toLowerCase();
    return a.title_so.toLowerCase().includes(lowerSearch) || a.title_de.toLowerCase().includes(lowerSearch) || (lessons.find(l => l.id === a.lesson_id)?.title_so.toLowerCase().includes(lowerSearch));
  });
  const paginatedActivities = filteredActivities.slice((activityPage - 1) * activitiesPerPage, activityPage * activitiesPerPage);

  const filteredArticles = articles.filter(a => {
    if (userRole === 'admin') return true;
    return a.author_id === session?.user?.id;
  });

  // TABS DEFINITION
  const allTabs = [
    { key: 'lessons', label: 'Lessons', icon: '📚', roles: ['admin', 'a1_editor'] },
    { key: 'activities', label: 'Activities', icon: '✏️', roles: ['admin', 'a1_editor'] },
    { key: 'articles', label: 'Articles', icon: '📰', roles: ['admin', 'news_editor'] },
    { key: 'users', label: 'Users', icon: '👥', roles: ['admin'] },
  ];
  const visibleTabs = allTabs.filter(t => t.roles.includes(userRole));

  // --- LOGIN SCREEN ---
  if (!session) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', backgroundColor: '#0F172A', padding: '20px', boxSizing: 'border-box' }}>
        <form onSubmit={async (e) => { e.preventDefault(); const { error } = await supabase.auth.signInWithPassword({ email, password }); if (error) setError(error.message); }} style={{ background: '#1E293B', padding: '30px', borderRadius: '24px', boxShadow: '0 10px 40px rgba(0,0,0,0.5)', width: '100%', maxWidth: '400px', color: 'white' }}>
          <h1 style={{ textAlign: 'center', marginBottom: '30px', fontSize: '26px', fontWeight: '900' }}>Jarmalka Admin</h1>
          {error && <p style={{ color: '#F43F5E', textAlign: 'center', background: '#450a0a', padding: '10px', borderRadius: '8px', fontSize: '14px' }}>{error}</p>}
          <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required style={{ width: '100%', padding: '14px', borderRadius: '8px', border: 'none', marginBottom: '15px', background: '#334155', color: 'white', fontSize: '16px', boxSizing: 'border-box' }} />
          <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required style={{ width: '100%', padding: '14px', borderRadius: '8px', border: 'none', marginBottom: '20px', background: '#334155', color: 'white', fontSize: '16px', boxSizing: 'border-box' }} />
          <Button type="submit" style={{ width: '100%' }}>Login</Button>
        </form>
      </div>
    );
  }

  // --- MAIN DASHBOARD ---
  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#F8FAFC', fontFamily: 'system-ui, sans-serif' }}>
      
      {/* SIDEBAR (DESKTOP) */}
      {!isMobile && (
        <div style={{ width: '250px', backgroundColor: '#0F172A', color: 'white', padding: '30px 20px', display: 'flex', flexDirection: 'column', position: 'sticky', top: 0, height: '100vh', boxSizing: 'border-box', flexShrink: 0 }}>
          <h1 style={{ fontSize: '24px', fontWeight: '900', marginBottom: '40px', letterSpacing: '-1px' }}>Jarmalka CMS</h1>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {visibleTabs.map(tab => (
              <button key={tab.key} onClick={() => setActiveTab(tab.key)} style={{ padding: '12px', borderRadius: '8px', background: activeTab === tab.key ? '#6366F1' : 'transparent', color: 'white', border: 'none', textAlign: 'left', fontWeight: 'bold', cursor: 'pointer', fontSize: '15px' }}>
                {tab.icon} {tab.label}
              </button>
            ))}
          </div>
          <div style={{ marginTop: 'auto', fontSize: '12px', color: '#64748B' }}>
            <p style={{ wordBreak: 'break-all' }}>Logged in as: <br/><b style={{ color: 'white' }}>{session.user.email}</b></p>
            <p>Role: <b style={{ color: '#10B981', textTransform: 'uppercase' }}>{userRole}</b></p>
            <Button onClick={() => supabase.auth.signOut()} variant="danger" style={{ width: '100%', marginTop: '10px' }}>Logout</Button>
          </div>
        </div>
      )}

      {/* MOBILE HEADER & NAVIGATION */}
      {isMobile && (
        <>
          <div style={{ position: 'fixed', top: 0, left: 0, right: 0, height: '60px', backgroundColor: '#0F172A', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px', zIndex: 100, boxSizing: 'border-box' }}>
            <h1 style={{ fontSize: '18px', fontWeight: '900', margin: 0 }}>Jarmalka CMS</h1>
            <button onClick={() => supabase.auth.signOut()} style={{ padding: '8px 12px', background: '#F43F5E', color: 'white', border: 'none', borderRadius: '8px', fontSize: '12px', fontWeight: 'bold' }}>Logout</button>
          </div>
          
          <div style={{ position: 'fixed', top: '60px', left: 0, right: 0, height: '50px', backgroundColor: '#1E293B', display: 'flex', alignItems: 'center', padding: '0 10px', gap: '10px', overflowX: 'auto', zIndex: 99, borderBottom: '1px solid #334155', boxSizing: 'border-box' }}>
            {visibleTabs.map(tab => (
              <button key={tab.key} onClick={() => setActiveTab(tab.key)} style={{ padding: '8px 16px', borderRadius: '20px', background: activeTab === tab.key ? '#6366F1' : 'transparent', color: activeTab === tab.key ? 'white' : '#94A3B8', border: 'none', fontWeight: 'bold', fontSize: '13px', whiteSpace: 'nowrap', cursor: 'pointer' }}>
                {tab.icon} {tab.label}
              </button>
            ))}
          </div>
        </>
      )}

      {/* MAIN CONTENT AREA */}
      <div style={{ flex: 1, padding: isMobile ? '126px 16px 30px 16px' : '40px', overflowY: 'auto', boxSizing: 'border-box', minWidth: 0 }}>
        
        {!visibleTabs.some(t => t.key === activeTab) && (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
            <h2 style={{ color: '#F43F5E', fontSize: '22px', fontWeight: 'bold' }}>Access Denied</h2>
          </div>
        )}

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
                    <button key={level} onClick={() => { setLessonLevelFilter(level); setLessonPage(1); }} style={{ flex: 1, padding: '8px 16px', borderRadius: '8px', border: 'none', fontWeight: 'bold', cursor: 'pointer', backgroundColor: lessonLevelFilter === level ? '#FFF' : 'transparent', boxShadow: lessonLevelFilter === level ? '0 2px 10px rgba(0,0,0,0.05)' : 'none', color: lessonLevelFilter === level ? '#0F172A' : '#64748B', fontSize: '14px' }}>
                      {level}
                    </button>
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
                <p style={{ margin: '5px 0 0', color: '#64748B', fontSize: '14px' }}>Manage reading, listening, and grammar tasks.</p>
              </div>
              <Button onClick={() => { setEditingActivity(null); setNewActivity({ lesson_id: '', type: 'reading', title_so: '', title_de: '', content_so: '', content_de: '', image_url: '' }); setActivityQuestions([]); setFillBlankQuestions([]); setIsActivityModalOpen(true); }} variant="primary" style={{ padding: '12px 20px' }}>+ Create Activity</Button>
            </div>

            <Card>
              <div style={{ marginBottom: '20px' }}>
                <Input placeholder="🔍 Search activities by title or lesson..." value={activitySearch} onChange={(e) => { setActivitySearch(e.target.value); setActivityPage(1); }} style={{ marginBottom: 0 }} />
              </div>

              <TableWrap>
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '600px' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid #F1F5F9', textAlign: 'left' }}>
                      <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Lesson</th>
                      <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Type</th>
                      <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Title</th>
                      <th style={{ padding: '12px', fontSize: '13px', color: '#64748B', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedActivities.map((act) => {
                      const lesson = lessons.find(l => l.id === act.lesson_id);
                      return (
                        <tr key={act.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                          <td style={{ padding: '12px', fontSize: '13px', color: '#64748B', maxWidth: '200px' }}>{lesson ? lesson.title_so : act.lesson_id}</td>
                          <td style={{ padding: '12px' }}><span style={{ textTransform: 'capitalize', fontSize: '12px', fontWeight: 'bold', padding: '4px 8px', borderRadius: '12px', backgroundColor: act.type === 'reading' ? '#E0F2FE' : act.type === 'grammar' ? '#F3E8FF' : '#FEF9C3', color: act.type === 'reading' ? '#0284C7' : act.type === 'grammar' ? '#9333EA' : '#CA8A04' }}>{act.type}</span></td>
                          <td style={{ padding: '12px', fontWeight: '600', color: '#1E293B' }}>{act.title_so}</td>
                          <td style={{ padding: '12px', textAlign: 'right' }}>
                            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                              <Button variant="secondary" onClick={() => { setEditingActivity(act); setActivityQuestions(act.questions || []); setIsActivityModalOpen(true); }} style={{ padding: '6px 12px', fontSize: '12px' }}>Edit</Button>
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
                  <div style={{ flex: 1 }}>
                    <h4 style={{ margin: '0 0 5px 0', fontSize: '16px', color: '#1E293B' }}>{a.title_so}</h4>
                    <p style={{ margin: 0, fontSize: '13px', color: '#64748B' }}>{a.title_de}</p>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <Button variant="secondary" onClick={() => { setEditingArticle(a); setImageFile(null); setIsArticleModalOpen(true); }} style={{ padding: '6px 12px', fontSize: '12px' }}>Edit</Button>
                    <Button variant="danger" onClick={() => handleDeleteArticle(a.id)} style={{ padding: '6px 12px', fontSize: '12px' }}>Delete</Button>
                  </div>
                </div>
              ))}
              {filteredArticles.length === 0 && <p style={{ textAlign: 'center', color: '#94A3B8', padding: '30px' }}>No articles published yet.</p>}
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
                  <thead>
                    <tr style={{ borderBottom: '2px solid #F1F5F9', textAlign: 'left' }}>
                      <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Email</th>
                      <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>XP</th>
                      <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Last Active</th>
                      <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Premium</th>
                      <th style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>Role</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map(u => (
                      <tr key={u.user_id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                        <td style={{ padding: '12px', fontWeight: 'bold', fontSize: '13px', wordBreak: 'break-all' }}>{u.email}</td>
                        <td style={{ padding: '12px', fontWeight: '900', fontSize: '13px', color: '#6366F1' }}>{u.total_xp}</td>
                        <td style={{ padding: '12px', fontSize: '13px', color: '#64748B' }}>{u.last_active_date ? new Date(u.last_active_date).toLocaleDateString() : 'Never'}</td>
                        <td style={{ padding: '12px' }}>
                          <Button variant={u.is_premium ? 'danger' : 'success'} onClick={async () => { await supabase.from('user_stats').update({ is_premium: !u.is_premium }).eq('user_id', u.user_id); fetchUsers(); }} style={{ padding: '4px 8px', fontSize: '11px' }}>{u.is_premium ? 'Revoke' : 'Grant'}</Button>
                        </td>
                        <td style={{ padding: '12px' }}>
                          <select value={u.role || 'user'} onChange={async (e) => { await supabase.from('user_stats').update({ role: e.target.value }).eq('user_id', u.user_id); fetchUsers(); }} style={{ padding: '6px', borderRadius: '6px', border: '1px solid #E2E8F0', fontSize: '12px' }}>
                            <option value="user">User</option>
                            <option value="news_editor">News Editor</option>
                            <option value="a1_editor">A1 Editor</option>
                            <option value="admin">Admin</option>
                          </select>
                        </td>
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
      
      <Modal isOpen={isLessonModalOpen} onClose={() => setIsLessonModalOpen(false)} title={editingLesson ? `Edit: ${editingLesson.title_so}` : 'Create New Lesson'} maxWidth="800px">
        {!editingLesson ? (
          <form onSubmit={handleCreateLesson}>
            <Input placeholder="ID (e.g., a1-01-vacation)" value={newLesson.id} onChange={(e) => setNewLesson({...newLesson, id: e.target.value})} required />
            <div style={{ display: 'flex', gap: '15px' }}>
              <Input type="number" placeholder="Unit Number" value={newLesson.unit} onChange={(e) => setNewLesson({...newLesson, unit: parseInt(e.target.value)})} required style={{ flex: 1 }} />
              <select value={newLesson.level} onChange={(e) => setNewLesson({...newLesson, level: e.target.value})} style={{ flex: 1, padding: '12px', borderRadius: '10px', border: '1px solid #E2E8F0', backgroundColor: '#F8FAFC' }}>
                <option value="a1">Level A1</option><option value="a2">Level A2</option><option value="b1">Level B1</option>
              </select>
            </div>
            <Input placeholder="Title (Somali)" value={newLesson.title_so} onChange={(e) => setNewLesson({...newLesson, title_so: e.target.value})} required />
            <Input placeholder="Title (German)" value={newLesson.title_de} onChange={(e) => setNewLesson({...newLesson, title_de: e.target.value})} required />
            <textarea placeholder="Grammar Notes (Optional)" value={newLesson.grammar_notes} onChange={(e) => setNewLesson({...newLesson, grammar_notes: e.target.value})} style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #E2E8F0', minHeight: '60px', marginBottom: '15px', fontFamily: 'inherit' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
              <input type="checkbox" checked={newLesson.is_premium} onChange={(e) => setNewLesson({...newLesson, is_premium: e.target.checked})} style={{ width: '20px', height: '20px' }} />
              <label style={{ fontWeight: 'bold' }}>Require Premium</label>
            </div>
            <Button type="submit" variant="success" style={{ width: '100%' }}>Create Lesson</Button>
          </form>
        ) : (
          <div>
            {/* LESSON DETAILS */}
            <div style={{ backgroundColor: '#F8FAFC', padding: '15px', borderRadius: '12px', marginBottom: '20px' }}>
              <h4 style={{ margin: '0 0 10px 0' }}>Lesson Details</h4>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <Input type="text" value={editingLesson.title_so} onChange={(e) => setEditingLesson({...editingLesson, title_so: e.target.value})} placeholder="Title Somali" style={{ flex: 1 }} />
                <Input type="text" value={editingLesson.title_de} onChange={(e) => setEditingLesson({...editingLesson, title_de: e.target.value})} placeholder="Title German" style={{ flex: 1 }} />
              </div>
              <textarea value={editingLesson.grammar_notes || ''} onChange={(e) => setEditingLesson({...editingLesson, grammar_notes: e.target.value})} style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #E2E8F0', minHeight: '60px', marginBottom: '10px', fontFamily: 'inherit' }} placeholder="Grammar Notes" />
              <Button onClick={handleSaveLesson} variant="success" style={{ width: '100%' }}>Save Lesson Details</Button>
            </div>

            {/* VOCABULARY SECTION (RESTORED HERE) */}
            <div style={{ backgroundColor: '#F8FAFC', padding: '15px', borderRadius: '12px', marginBottom: '20px' }}>
              <h4 style={{ margin: '0 0 10px 0' }}>Vocabulary ({vocabulary.length})</h4>
              <form onSubmit={handleAddVocab} style={{ display: 'flex', gap: '10px', marginBottom: '15px', flexWrap: 'wrap' }}>
                <Input placeholder="German Word" value={newDe} onChange={(e) => setNewDe(e.target.value)} required style={{ flex: 1, marginBottom: 0 }} />
                <Input placeholder="Somali Translation" value={newSo} onChange={(e) => setNewSo(e.target.value)} required style={{ flex: 1, marginBottom: 0 }} />
                <Button type="submit" variant="primary">Add</Button>
              </form>
              <div style={{ maxHeight: '150px', overflowY: 'auto', backgroundColor: '#FFF', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                {vocabulary.map(v => (
                  <div key={v.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 15px', borderBottom: '1px solid #F1F5F9' }}>
                    <span style={{ fontSize: '14px' }}><b>{v.de}</b> — {v.so}</span>
                    <button onClick={() => handleDeleteVocab(v.id)} style={{ color: '#F43F5E', border: 'none', background: 'none', cursor: 'pointer', fontWeight: 'bold' }}>X</button>
                  </div>
                ))}
                {vocabulary.length === 0 && <div style={{ padding: '15px', color: '#94A3B8', fontSize: '13px', fontStyle: 'italic', textAlign: 'center' }}>No vocabulary added yet.</div>}
              </div>
            </div>
            
            {/* ACTIVITIES SECTION */}
            <div style={{ backgroundColor: '#F8FAFC', padding: '15px', borderRadius: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <h4 style={{ margin: 0 }}>Activities ({lessonActivities.length})</h4>
                <Button onClick={() => { setEditingActivity(null); setNewActivity({ lesson_id: editingLesson.id, type: 'reading', title_so: '', title_de: '', content_so: '', content_de: '', image_url: '' }); setActivityQuestions([]); setFillBlankQuestions([]); setIsActivityModalOpen(true); }} variant="primary" style={{ padding: '6px 12px', fontSize: '12px' }}>+ Add Activity</Button>
              </div>
              {lessonActivities.map(act => (
                <div key={act.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px', backgroundColor: '#FFF', borderRadius: '8px', border: '1px solid #E2E8F0', marginBottom: '8px', alignItems: 'center' }}>
                  <div>
                    <span style={{ fontWeight: 'bold', fontSize: '14px' }}>{act.title_so}</span>
                    <span style={{ fontSize: '12px', color: '#64748B', marginLeft: '10px', textTransform: 'capitalize' }}>({act.type})</span>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <Button variant="secondary" onClick={() => { setEditingActivity(act); setActivityQuestions(act.questions || []); setIsActivityModalOpen(true); }} style={{ padding: '4px 8px', fontSize: '11px' }}>Edit</Button>
                    <Button variant="danger" onClick={() => handleDeleteActivity(act.id)} style={{ padding: '4px 8px', fontSize: '11px' }}>Del</Button>
                  </div>
                </div>
              ))}
              {lessonActivities.length === 0 && <p style={{ color: '#94A3B8', fontSize: '14px', fontStyle: 'italic', textAlign: 'center' }}>No activities yet. Click "+ Add Activity" to create one.</p>}
            </div>
          </div>
        )}
      </Modal>

      <Modal isOpen={isActivityModalOpen} onClose={() => setIsActivityModalOpen(false)} title={editingActivity ? 'Edit Activity' : 'Create New Activity'} maxWidth="700px">
        <form onSubmit={editingActivity ? handleUpdateActivity : handleCreateActivity}>
          {!editingActivity && (
            <select value={newActivity.lesson_id} onChange={(e) => setNewActivity({...newActivity, lesson_id: e.target.value})} required style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #E2E8F0', backgroundColor: '#F8FAFC', marginBottom: '12px' }}>
              <option value="">Select Lesson...</option>
              {lessons.map(l => <option key={l.id} value={l.id}>{l.level.toUpperCase()} - {l.title_so}</option>)}
            </select>
          )}
          <select value={editingActivity ? editingActivity.type : newActivity.type} onChange={(e) => editingActivity ? setEditingActivity({...editingActivity, type: e.target.value}) : setNewActivity({...newActivity, type: e.target.value})} style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #E2E8F0', backgroundColor: '#F8FAFC', marginBottom: '12px' }}>
            <option value="reading">Reading</option><option value="listening">Listening</option><option value="grammar">Grammar</option><option value="fill_blank">Fill in the Blank</option>
          </select>
          <Input placeholder="Title (Somali)" value={editingActivity ? editingActivity.title_so : newActivity.title_so} onChange={(e) => editingActivity ? setEditingActivity({...editingActivity, title_so: e.target.value}) : setNewActivity({...newActivity, title_so: e.target.value})} required />
          <Input placeholder="Title (German)" value={editingActivity ? editingActivity.title_de : newActivity.title_de} onChange={(e) => editingActivity ? setEditingActivity({...editingActivity, title_de: e.target.value}) : setNewActivity({...newActivity, title_de: e.target.value})} required />
          <Input placeholder="Image URL (Optional)" value={editingActivity ? editingActivity.image_url : newActivity.image_url} onChange={(e) => editingActivity ? setEditingActivity({...editingActivity, image_url: e.target.value}) : setNewActivity({...newActivity, image_url: e.target.value})} />
          
          <div style={{ border: '2px solid #E2E8F0', padding: '15px', borderRadius: '10px', backgroundColor: '#F8FAFC', marginBottom: '12px' }}>
            <label style={{ fontWeight: 'bold', fontSize: '13px', marginBottom: '8px', display: 'block' }}>German Content (For TTS):</label>
            <textarea value={editingActivity ? editingActivity.content_de : newActivity.content_de} onChange={(e) => editingActivity ? setEditingActivity({...editingActivity, content_de: e.target.value}) : setNewActivity({...newActivity, content_de: e.target.value})} required style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #CBD5E1', minHeight: '100px', marginBottom: '10px', fontFamily: 'inherit' }} />
            <Button type="button" variant="primary" onClick={() => { const text = editingActivity ? editingActivity.content_de : newActivity.content_de; if ('speechSynthesis' in window) { window.speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'de-DE'; window.speechSynthesis.speak(u); } }} style={{ backgroundColor: '#1CB0F6', width: '100%' }}>🔊 Listen to German Text</Button>
          </div>

          <textarea placeholder="Somali Translation..." value={editingActivity ? editingActivity.content_so : newActivity.content_so} onChange={(e) => editingActivity ? setEditingActivity({...editingActivity, content_so: e.target.value}) : setNewActivity({...newActivity, content_so: e.target.value})} required style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #E2E8F0', minHeight: '80px', marginBottom: '12px', fontFamily: 'inherit' }} />

          {(editingActivity ? editingActivity.type : newActivity.type) === 'fill_blank' ? (
            <div style={{ border: '2px solid #6366F1', padding: '15px', borderRadius: '10px', backgroundColor: '#EEF2FF' }}>
              <Input placeholder="Word Bank (comma separated)" value={wordBank} onChange={(e) => setWordBank(e.target.value)} />
              <Input placeholder="Sentence (use ___ for blank)" value={fbSentence} onChange={(e) => setFbSentence(e.target.value)} />
              <Input placeholder="Answer" value={fbAnswer} onChange={(e) => setFbAnswer(e.target.value)} />
              <Button type="button" variant="secondary" onClick={() => { if(fbSentence && fbAnswer) { setFillBlankQuestions([...fillBlankQuestions, { text: fbSentence, answer: fbAnswer }]); setFbSentence(''); setFbAnswer(''); } }}>+ Add Sentence</Button>
              {fillBlankQuestions.map((q, i) => <div key={i} style={{ fontSize: '12px', marginTop: '8px', color: '#4F46E5', fontWeight: 'bold' }}>✓ {q.text}</div>)}
            </div>
          ) : (
            <div style={{ borderTop: '2px solid #F1F5F9', paddingTop: '15px' }}>
              <Input placeholder="Question" value={newQ.question} onChange={(e) => setNewQ({...newQ, question: e.target.value})} />
              <Input placeholder="Options (comma separated)" value={newQ.options} onChange={(e) => setNewQ({...newQ, options: e.target.value})} />
              <Input placeholder="Correct Answer" value={newQ.answer} onChange={(e) => setNewQ({...newQ, answer: e.target.value})} />
              <Button type="button" variant="secondary" onClick={handleAddQuestion}>+ Add Question</Button>
              {activityQuestions.map((q, i) => <div key={i} style={{ fontSize: '12px', marginTop: '8px', color: '#4F46E5', fontWeight: 'bold' }}>✓ {q.question}</div>)}
            </div>
          )}
          <Button type="submit" variant="success" style={{ marginTop: '15px', width: '100%' }}>{editingActivity ? 'Save Changes' : 'Publish Activity'}</Button>
        </form>
      </Modal>

      <Modal isOpen={isArticleModalOpen} onClose={() => setIsArticleModalOpen(false)} title={editingArticle ? 'Edit Article' : 'Create New Article'} maxWidth="800px">
        <form onSubmit={editingArticle ? handleUpdateArticle : handleCreateArticle}>
          <Input placeholder="Title (Somali)" value={editingArticle ? editingArticle.title_so : newArticle.title_so} onChange={(e) => editingArticle ? setEditingArticle({...editingArticle, title_so: e.target.value}) : setNewArticle({...newArticle, title_so: e.target.value})} required />
          <Input placeholder="Title (German)" value={editingArticle ? editingArticle.title_de : newArticle.title_de} onChange={(e) => editingArticle ? setEditingArticle({...editingArticle, title_de: e.target.value}) : setNewArticle({...newArticle, title_de: e.target.value})} required />
          
          {editingArticle && editingArticle.image_url && !imageFile && (
            <div style={{ marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <img src={editingArticle.image_url} alt="Current" style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '6px' }} />
              <span style={{ fontSize: '12px', color: '#64748B' }}>Current Image (Upload new to replace)</span>
            </div>
          )}
          <input type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files[0])} style={{ marginBottom: '12px', width: '100%', fontSize: '14px' }} />
          
          <textarea placeholder="Body (Somali)" value={editingArticle ? editingArticle.body_so : newArticle.body_so} onChange={(e) => editingArticle ? setEditingArticle({...editingArticle, body_so: e.target.value}) : setNewArticle({...newArticle, body_so: e.target.value})} required style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #E2E8F0', minHeight: '150px', marginBottom: '12px', fontFamily: 'inherit' }} />
          <textarea placeholder="Body (German)" value={editingArticle ? editingArticle.body_de : newArticle.body_de} onChange={(e) => editingArticle ? setEditingArticle({...editingArticle, body_de: e.target.value}) : setNewArticle({...newArticle, body_de: e.target.value})} required style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #E2E8F0', minHeight: '150px', marginBottom: '12px', fontFamily: 'inherit' }} />
          
          <Button type="submit" variant="success" disabled={uploading} style={{ width: '100%' }}>{uploading ? 'Saving...' : (editingArticle ? 'Save Changes' : 'Publish Article')}</Button>
        </form>
      </Modal>

    </div>
  );
}