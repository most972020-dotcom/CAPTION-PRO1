import React, { useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

function App() {
  const [files, setFiles] = useState([]);
  const [selected, setSelected] = useState(-1);
  const [clips, setClips] = useState([]);
  const [idea, setIdea] = useState('فيديو قصير سينمائي عن السفر والمغامرة');
  const [duration, setDuration] = useState(30);
  const [platform, setPlatform] = useState('ريلز عمودي');
  const [plan, setPlan] = useState('');
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);
  const current = files[selected];
  const total = useMemo(() => clips.reduce((s, c) => s + Number(c.duration || 0), 0), [clips]);

  function importFiles(e) {
    const incoming = [...e.target.files].map(file => ({ file, url: URL.createObjectURL(file), name: file.name, type: file.type }));
    setFiles(old => [...old, ...incoming]);
    e.target.value = '';
  }
  function addClip(item = current) {
    if (!item) return;
    setClips(old => [...old, { id: crypto.randomUUID(), ...item, start: 0, duration: 5 }]);
  }
  function updateClip(id, key, value) { setClips(old => old.map(c => c.id === id ? { ...c, [key]: value } : c)); }
  function removeClip(id) { setClips(old => old.filter(c => c.id !== id)); }
  async function generatePlan() {
    setBusy(true); setPlan('');
    try {
      const r = await fetch('/api/ai/edit-plan', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idea, duration, platform }) });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || 'حدث خطأ');
      setPlan(data.plan);
    } catch (e) { setPlan(`تعذر الاتصال بمساعد الذكاء الاصطناعي: ${e.message}\n\nيمكنك تشغيل المحرر الأساسي دون AI، ثم إعداد GEMINI_API_KEY في الخادم.`); }
    finally { setBusy(false); }
  }
  function saveProject() {
    const data = { app: 'CAPTION PRO', version: 'AI Studio Web 1.0', clips: clips.map(({ file, url, ...c }) => ({ name: c.name, start: c.start, duration: c.duration })) };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'caption-project.json'; a.click(); URL.revokeObjectURL(a.href);
  }
  return <div className="app">
    <header><div className="brand"><span className="logo">C</span><div><b>CAPTION PRO</b><small>استوديو المونتاج الذكي</small></div></div><div className="head-actions"><span className="badge">نسخة الويب • AI Studio</span><button className="secondary" onClick={saveProject}>حفظ المشروع</button><button onClick={() => inputRef.current?.click()}>＋ استيراد وسائط</button><input ref={inputRef} type="file" accept="video/*,audio/*,image/*" multiple hidden onChange={importFiles}/></div></header>
    <main>
      <aside className="library panel"><div className="section-title"><h3>مكتبة الوسائط</h3><span>{files.length} ملف</span></div><button className="wide secondary" onClick={() => inputRef.current?.click()}>＋ إضافة ملفات</button><div className="media-list">{files.map((f,i)=><button key={i} className={`media-item ${selected===i?'active':''}`} onClick={()=>setSelected(i)}><span className="file-icon">{f.type.startsWith('video')?'▶':f.type.startsWith('audio')?'♫':'▧'}</span><span className="file-name">{f.name}</span></button>)}</div><p className="hint">الملفات تبقى على جهازك داخل جلسة المتصفح؛ لا يتم رفعها تلقائيًا.</p></aside>
      <section className="workspace"><div className="preview panel"><div className="preview-top"><b>المعاينة</b><span>{current?.name || 'اختر ملفًا من المكتبة'}</span></div><div className="screen">{current?.type.startsWith('video')?<video key={current.url} src={current.url} controls />:current?.type.startsWith('image')?<img src={current.url}/>:current?.type.startsWith('audio')?<div className="audio-preview">♫<audio src={current.url} controls/></div>:<div className="empty-preview"><div className="play">▶</div><b>CAPTION PRO</b><small>مساحة معاينة الفيديو</small></div>}</div><div className="preview-bottom"><button disabled={!current} onClick={()=>addClip()}>إضافة المحدد إلى الخط الزمني</button><span>المقاطع: {clips.length} • المدة التقريبية: {total} ثانية</span></div></div>
      <div className="timeline panel"><div className="section-title"><h3>الخط الزمني</h3><span>ترتيب المقاطع</span></div>{clips.length===0?<div className="timeline-empty">استورد ملفًا ثم اضغط «إضافة المحدد إلى الخط الزمني»</div>:<div className="tracks">{clips.map((c,i)=><div className="clip" key={c.id}><div className="clip-head"><b>{i+1}. {c.name}</b><button className="remove" onClick={()=>removeClip(c.id)}>حذف</button></div><div className="clip-controls"><label>بداية <input type="number" min="0" step="0.1" value={c.start} onChange={e=>updateClip(c.id,'start',e.target.value)}/></label><label>المدة <input type="number" min="0.1" step="0.1" value={c.duration} onChange={e=>updateClip(c.id,'duration',e.target.value)}/></label></div></div>)}</div>}<div className="track-labels"><span>VIDEO 1</span><span>TEXT / AUDIO — قريبًا</span></div></div></section>
      <aside className="right"><section className="panel tools"><div className="section-title"><h3>قوالب التصدير</h3></div><div className="template-grid"><button onClick={()=>setPlatform('ريلز عمودي')}>9:16<small>ريلز / Shorts</small></button><button onClick={()=>setPlatform('يوتيوب أفقي')}>16:9<small>YouTube</small></button><button onClick={()=>setPlatform('مربع للسوشيال')}>1:1<small>مربع</small></button></div><div className="divider"/><h3>تصدير المشروع</h3><p className="hint">هذا النموذج الأولي يحفظ ترتيب المقاطع وبيانات المشروع. تصيير فيديو نهائي متعدد المسارات يحتاج مرحلة محرك التصدير.</p><button className="wide secondary" onClick={saveProject}>تنزيل ملف المشروع JSON</button></section>
      <section className="panel ai"><div className="ai-title"><span>✦</span><h3>CAPTION AI</h3><em>Gemini</em></div><label>فكرة الفيديو</label><textarea value={idea} onChange={e=>setIdea(e.target.value)} rows="3"/><div className="row"><label>المدة بالثواني<input type="number" min="5" max="180" value={duration} onChange={e=>setDuration(Number(e.target.value))}/></label><label>المنصة<select value={platform} onChange={e=>setPlatform(e.target.value)}><option>ريلز عمودي</option><option>يوتيوب أفقي</option><option>مربع للسوشيال</option></select></label></div><button className="wide" disabled={busy} onClick={generatePlan}>{busy?'جارٍ إنشاء الخطة...':'✦ أنشئ خطة مونتاج بالذكاء الاصطناعي'}</button>{plan&&<pre className="plan">{plan}</pre>}<p className="hint">يحتاج مساعد Gemini إلى إعداد GEMINI_API_KEY في أسرار الخادم. لا تضع المفتاح في كود المتصفح.</p></section></aside>
    </main><footer>CAPTION PRO • مشروع أولي متوافق مع بيئة تطبيقات الويب في Google AI Studio</footer>
  </div>
}

createRoot(document.getElementById('root')).render(<App/>);
