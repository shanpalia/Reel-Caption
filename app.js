const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const toast = (message) => { const el = $('#toast'); el.textContent = message; el.classList.add('show'); clearTimeout(window.toastTimer); window.toastTimer = setTimeout(() => el.classList.remove('show'), 2200); };
let mode = 'offline';
let saved = [];
try { const stored = JSON.parse(localStorage.getItem('rcs_saved') || '[]'); saved = Array.isArray(stored) ? stored.filter(x => x && typeof x.content === 'string') : []; } catch { saved = []; }
let moodFromHome = '';

function navigate(view) {
  $$('.page').forEach(p => p.classList.toggle('active', p.id === 'view-' + view));
  $$('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.view === view));
  $('#crumb').textContent = ({home:'Overview',caption:'Caption Studio',shayari:'Shayari Studio',hashtags:'Hashtag Studio',description:'Description Maker',saved:'My Collection'})[view] || 'Overview';
  $('.sidebar').classList.remove('open');
  if (view === 'saved') renderSaved();
  window.scrollTo({top:0,behavior:'smooth'});
}
$$('[data-view]').forEach(b => b.addEventListener('click', () => navigate(b.dataset.view)));
$$('[data-go]').forEach(b => b.addEventListener('click', () => navigate(b.dataset.go)));
$('#menuToggle').addEventListener('click', () => $('.sidebar').classList.toggle('open'));
$('#themeToggle').addEventListener('click', () => { document.body.classList.toggle('dark'); localStorage.setItem('rcs_dark', document.body.classList.contains('dark') ? '1' : '0'); });
if (localStorage.getItem('rcs_dark') === '1') document.body.classList.add('dark');
$$('[data-mode]').forEach(b => b.addEventListener('click', () => {
  mode = b.dataset.mode; $$('[data-mode]').forEach(x => x.classList.toggle('selected', x === b));
  $('#onlineNote').textContent = mode === 'online' ? 'Online AI is not configured yet. Add a secure backend endpoint to enable it. Your API key must never be placed in this website.' : 'Offline creator engine is ready now. No account or API key required.';
}));
$$('[data-mood]').forEach(b => b.addEventListener('click', () => { moodFromHome = b.dataset.mood; $('#captionMood').value = moodFromHome === 'Emotional' ? 'Emotional' : moodFromHome; $('#captionTopic').focus(); navigate('caption'); }));

const templates = {
  Attitude: [
    t => `I don't need to prove a point — my journey speaks for itself. ${t ? 'This is my kind of moment.' : 'Quiet confidence, always.'}`,
    t => `Not here to fit in. Here to leave a mark. ${t || 'My vibe, my rules.'}`,
    t => `The energy is different when you know your worth. ✨`
  ],
  Romantic: [t => `Some moments feel like a favourite song on repeat. ❤️ ${t}`, t => `A little magic, a lot of feeling — that's the whole story. ✨`, t => `In a world full of noise, some feelings speak softly. 🤍`],
  Emotional: [t => `Some stories stay with us long after the moment has passed. ${t}`, t => `Not every feeling needs a name. Some just need a little space. 🌙`, t => `A quiet heart can carry the loudest stories. 🤍`],
  Motivation: [t => `One step at a time. The version you dream of is built today. ✨`, t => `Keep showing up. Your progress is worth more than perfection. 💚`, t => `Small moves. Clear purpose. Unstoppable growth.`],
  Funny: [t => `Plot twist: I was just here for the memories. 😂 ${t}`, t => `POV: The plan was simple. The result had other ideas. 😅`],
  Travel: [t => `Collecting moments, not just miles. 🌍 ${t}`, t => `A new view, a fresh perspective, and a little more wonder.`],
  Friendship: [t => `Good people make ordinary moments unforgettable. 🤝 ${t}`, t => `Same madness, new memories. 💚`]
};
function langAdjust(text, lang) {
  if (lang === 'Hindi') return text.replace('Some moments feel like a favourite song on repeat. ❤️','कुछ पल पसंदीदा धुन की तरह दिल में ठहर जाते हैं। ❤️').replace('One step at a time. The version you dream of is built today. ✨','एक-एक कदम से ही मंज़िल बनती है। आज की मेहनत कल की पहचान है। ✨').replace('Not here to fit in. Here to leave a mark.','भीड़ में शामिल होने नहीं, अपनी पहचान बनाने आए हैं।').replace('Quiet confidence, always.','खामोशी भी अपना अंदाज़ रखती है।');
  if (lang === 'Urdu') return 'ہر لمحہ اپنی ایک کہانی رکھتا ہے۔ ✨\n\n' + text;
  if (lang === 'English') return text;
  return text;
}
function renderCards(container, items, type) {
  container.className = '';
  container.innerHTML = '';
  items.forEach((item, i) => {
    const card = document.createElement('div'); card.className = 'result-card';
    if (type === 'hashtags') {
      const wrap = document.createElement('div'); wrap.className = 'hashtags-output'; item.split(' ').forEach(tag => { const s = document.createElement('span'); s.textContent = tag; wrap.appendChild(s); }); card.appendChild(wrap);
    } else { const p = document.createElement('p'); p.textContent = item; card.appendChild(p); }
    const actions = document.createElement('div'); actions.className = 'result-actions';
    const copy = document.createElement('button'); copy.textContent = 'Copy'; copy.addEventListener('click', () => copyText(item));
    const save = document.createElement('button'); save.textContent = '♡ Save'; save.addEventListener('click', () => saveItem(item, type));
    actions.append(copy, save); card.appendChild(actions); container.appendChild(card);
  });
}
async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(text);
    else {
      const field = document.createElement('textarea'); field.value = text; field.setAttribute('readonly', '');
      field.style.position = 'fixed'; field.style.opacity = '0'; document.body.appendChild(field); field.select();
      const copied = document.execCommand('copy'); field.remove(); if (!copied) throw new Error('Copy failed');
    }
    toast('Copied to clipboard');
  } catch { toast('Copy नहीं हो पाया — text select करके copy करें'); }
}
function saveItem(content, type) { saved.unshift({content,type,date:new Date().toISOString()}); saved = saved.slice(0,100); try { localStorage.setItem('rcs_saved', JSON.stringify(saved)); toast('Collection में save हो गया'); } catch { toast('Browser storage भर गया है'); } }
function makeCaptions() {
  const topic = $('#captionTopic').value.trim(); if (!topic) return toast('Please describe your reel first');
  if (mode === 'online') { toast('Online AI needs a secure backend connection'); return; }
  const mood = $('#captionMood').value, lang = $('#captionLang').value;
  const source = templates[mood] || templates.Attitude;
  const items = source.map(fn => langAdjust(fn(topic), lang));
  renderCards($('#captionResults'), items, 'caption'); $('#captionCount').textContent = items.length + ' ideas';
}
$('#generateCaption').addEventListener('click', makeCaptions);


const shayariSets = {
 Love:[
 ['तेरे होने से लम्हों को आवाज़ मिलती है,','खामोश दिनों को भी एक नई परवाज़ मिलती है।'],
 ['किसी नाम से नहीं, एहसास से पहचान है तेरी,','मेरी हर सुकून भरी शाम में जगह है तेरी।'],
 ['मुलाक़ातों का मौसम हो ज़रूरी तो नहीं,','दिल में रहना भी किसी रिश्ते से कम नहीं।'],
 ['तेरी यादों ने मेरे घर में उजाला रखा है,','मैंने हर दर्द को हँसकर भी संभाला रखा है।'],
 ['नज़रों से दूर रहकर भी जो करीब रहे,','वही तो दिल के सबसे अज़ीज़ नसीब रहे।'],
 ['तेरे ख़याल से महक उठती है तन्हाई भी,','जैसे वीरान शहर में लौट आए रौनक़ कोई।']
 ],
 Sad:[
 ['कुछ बातें लफ़्ज़ों तक आकर लौट जाती हैं,','कुछ यादें बिना दस्तक दिल में उतर जाती हैं।'],
 ['हमने ख़ामोशी को भी हुनर बना लिया,','जो समझ न सके, उनसे फ़ासला बना लिया।'],
 ['रात ने पूछा, आज इतना चुप क्यों है दिल,','हमने कहा, कुछ जवाब वक़्त पर छोड़ दिए हैं।'],
 ['जिसे अपना कहा वही अजनबी निकला,','मेरे भरोसे का मौसम भी अजीब निकला।'],
 ['आँखों में ठहरी नमी कुछ कहती रही,','होंठों की हँसी दुनिया से छुपाती रही।'],
 ['अब किसी से कोई शिकायत नहीं करते,','टूटे हुए ख़्वाबों की नुमाइश नहीं करते।']
 ],
 Attitude:[
 ['अपनी राहों का नक़्शा ख़ुद बनाते हैं,','हम हवा के रुख़ से मंज़िल नहीं बदलते हैं।'],
 ['मेरी पहचान किसी शोर की मोहताज नहीं,','जो असली हो, उसे दिखावे की दरकार नहीं।'],
 ['झुकना आता है अदब के लिए हमें,','मिटना मंज़ूर नहीं किसी के वहम के लिए।'],
 ['हमारी ख़ामोशी को कमज़ोरी न समझना,','समंदर भी हर वक़्त तूफ़ान नहीं रखता।'],
 ['क़द्र करनी है तो किरदार की करना,','चेहरे तो वक़्त के साथ बदल जाते हैं।'],
 ['हमसे मुक़ाबला हो तो उसूलों से करना,','भीड़ का हिस्सा बनकर शोर नहीं करते।']
 ],
 Life:[
 ['हर मोड़ ने कुछ नया सिखाया है मुझे,','गिरकर भी रास्तों ने उठाया है मुझे।'],
 ['सफ़र की धूप से घबराना कैसा,','यही तो रंग जीवन में भरती है।'],
 ['कुछ पन्ने अधूरे रहें तो अच्छा है,','हर कहानी का पूरा होना ज़रूरी नहीं।'],
 ['वक़्त की ठोकरों ने इतना सिखा दिया,','हर मुसाफ़िर को अपना रास्ता बना दिया।'],
 ['जो खो गया उसे आवाज़ न देते रहना,','नए सवेरों को पुराने नाम न देते रहना।'],
 ['कभी धूप मिली तो कभी छाँव मिली,','इसी अदल-बदल में ज़िंदगी की पहचान मिली।']
 ],
 Friendship:[
 ['कुछ रिश्ते रोज़ बातों से नहीं चलते,','बस साथ होने के यक़ीन से पलते हैं।'],
 ['हँसी की वजहें बदलती रहती हैं,','सच्चे दोस्त यादों में वहीं रहते हैं।'],
 ['मुश्किल में जो बिना बुलाए आ जाए,','दोस्ती का असली मतलब वही समझाए।'],
 ['न कोई हिसाब, न मतलब की बात होती है,','सच्चे यारों से ही हर शाम ख़ास होती है।'],
 ['दूरियों से दोस्ती कम नहीं होती,','सच्ची याद कभी मौसम की मोहताज नहीं होती।'],
 ['कुछ लोग सफ़र को घर बना देते हैं,','दोस्ती में अजनबी भी अपने बना देते हैं।']
 ],
 Motivation:[
 ['रास्ता कठिन है तो क़दम और मज़बूत रख,','मंज़िल से पहले अपने इरादे बुलंद रख।'],
 ['वक़्त की धूल से सपने धुँधले न होने देना,','हर सुबह ख़ुद को फिर से चुनना।'],
 ['थककर ठहरना मगर हार मत मानना,','अपने हुनर को कभी बेकार मत जानना।'],
 ['अँधेरों से कह दो कि हौसला बाक़ी है,','मेरे सफ़र में अभी रास्ता बाक़ी है।'],
 ['जो आज पसीने में अपना कल लिखते हैं,','वही लोग दुनिया में मिसाल बनते हैं।'],
 ['धीरे सही मगर आगे बढ़ते रहना,','अपने सपनों से हर रोज़ मिलते रहना।']
 ]
};
function generateShayari() {
 const topic=$('#shayariTopic').value.trim(), mood=$('#shayariMood').value, lang=$('#shayariLang').value, format=$('#shayariFormat').value;
 const rows=[...(shayariSets[mood]||shayariSets.Love)].map(value=>({value,sort:Math.random()})).sort((a,b)=>a.sort-b.sort).map(x=>x.value);
 if(format==='Ghazal'){
   let ghazal=rows.slice(0,6).map(pair=>pair.join('\n')).join('\n\n');
   if(topic) ghazal='मौज़ू: '+topic+'\n\n'+ghazal;
   if(lang==='Urdu') ghazal='غزل\n\n'+ghazal;
   if(lang==='English') ghazal='A Ghazal\n\n'+ghazal;
   if(lang==='Hinglish') ghazal+='\n\n— dil se';
   renderCards($('#shayariResults'),[ghazal],'shayari'); return;
 }
 const items=rows.slice(0,6).map((pair,i)=>{
   let value=pair.join('\n');
   if(i===0&&topic) value+='\n\n'+topic;
   if(lang==='Urdu') value='ہر احساس کی اپنی زبان ہوتی ہے۔\n'+value;
   if(lang==='English') value='Some feelings deserve poetry.\n'+value;
   if(lang==='Hinglish') value+='\n— dil se';
   return value;
 });
 renderCards($('#shayariResults'),items,'shayari');
}
$('#generateShayari').addEventListener('click', generateShayari);



const ghazalCategories = {
 'Love':'Love','Sad':'Sad','Dard':'Sad','Judai':'Sad','Ishq':'Love','Zindagi':'Life','Bewafa':'Sad'
};
const extraLines = {
 Love:['तेरे ख़याल से रोशन मेरी हर रात रहे,','मेरे लफ़्ज़ों में बस तेरे एहसास की बात रहे।'],
 Sad:['टूटे हुए ख़्वाबों की आवाज़ कौन सुने,','भीड़ में तन्हा दिल का राज़ कौन सुने।'],
 Attitude:['हम अपने ज़मीर का सौदा नहीं करते,','हर चमकती चीज़ के आगे सजदा नहीं करते।'],
 Life:['गिरकर संभलना ही सफ़र की रवायत है,','हर नई सुबह में जीने की इनायत है।'],
 Friendship:['वक़्त बदले मगर अपनापन कम न हो,','दोस्ती का ये रिश्ता कभी ख़त्म न हो।'],
 Motivation:['इरादों की लौ को कभी कम न होने देना,','मुश्किलों को अपनी राह का ग़म न होने देना।']
};

let selectedShayariMood='Love', selectedGhazalMood='Love';
function fullFourLine(pair,mood) {
 const extra=extraLines[mood]||extraLines.Love;
 return [pair[0],pair[1],extra[0],extra[1]].join('\n');
}
function buildCategoryTabs(rootId,categories,selected,onSelect) {
 const root=$(rootId); root.innerHTML='';
 categories.forEach(category=>{
  const button=document.createElement('button'); button.className='mood-tab'+(selected===category?' active':''); button.textContent=category;
  button.addEventListener('click',()=>onSelect(category)); root.appendChild(button);
 });
}
function openPoetryDetail(title,content,kind) {
 $('#poetryLibrary').hidden=true; $('#poetryDetail').hidden=false;
 $('#poetryDetailTitle').textContent=title;
 $('#poetryDetailType').textContent=kind==='Ghazal'?'COMPLETE GHAZAL':'COMPLETE SHAYARI';
 $('#poetryDetailContent').textContent=content;
 $('#poetryDetailCopy').onclick=()=>copyText(content);
 window.scrollTo({top:0,behavior:'smooth'});
}
function renderPoetryList(rootId,entries,kind,mood) {
 const root=$(rootId); root.className=''; root.innerHTML='';
 entries.forEach((content,index)=>{
  const card=document.createElement('button'); card.type='button'; card.className='result-card poetry-list-card';
  const title=document.createElement('strong'); title.textContent=(kind==='Ghazal'?'ग़ज़ल':'शायरी')+' '+(index+1);
  const preview=document.createElement('span'); preview.textContent=content.split('\n').slice(0,2).join(' / ');
  const hint=document.createElement('small'); hint.textContent=mood+' · पूरी रचना पढ़ने के लिए क्लिक करें';
  card.append(title,preview,hint);
  card.addEventListener('click',()=>openPoetryDetail(title.textContent+' · '+mood,content,kind));
  root.appendChild(card);
 });
}
function showDailyShayari() {
 const today=new Date();
 $('#dailyShayariDate').textContent='आज की तारीख: '+today.toLocaleDateString('hi-IN',{day:'numeric',month:'long',year:'numeric'});
 const shayariSource=shayariSets[selectedShayariMood]||shayariSets.Love;
 renderPoetryList('#dailyShayariResults',shayariSource.map(pair=>fullFourLine(pair,selectedShayariMood)),'Shayari',selectedShayariMood);
 const ghazalMood=ghazalCategories[selectedGhazalMood]||'Love';
 const ghazalSource=shayariSets[ghazalMood]||shayariSets.Love;
 const ghazalEntries=ghazalSource.map(pair=>fullFourLine(pair,ghazalMood)+'\n\n'+fullFourLine(pair,ghazalMood));
 renderPoetryList('#dailyGhazalResults',ghazalEntries,'Ghazal',selectedGhazalMood);
}
function renderPoetryCategoryTabs() {
 buildCategoryTabs('#dailyShayariTabs',Object.keys(shayariSets),selectedShayariMood,mood=>{selectedShayariMood=mood;renderPoetryCategoryTabs();showDailyShayari();});
 buildCategoryTabs('#dailyGhazalTabs',Object.keys(ghazalCategories),selectedGhazalMood,mood=>{selectedGhazalMood=mood;renderPoetryCategoryTabs();showDailyShayari();});
}
$('#poetryBack').addEventListener('click',()=>{$('#poetryDetail').hidden=true;$('#poetryLibrary').hidden=false;});
renderPoetryCategoryTabs();
showDailyShayari();


function makeHashtags() {
  const topic = $('#hashtagTopic').value.trim(); if (!topic) return toast('Describe your post to get hashtags');
  const words = topic.toLowerCase().match(/[a-z0-9]+/g) || [];
  const clean = [...new Set(words.filter(w => w.length > 2).map(w => '#' + w.replace(/[^a-z0-9]/g,'')))];
  const platform = $('#hashtagPlatform').value;
  const base = ['#reels','#reelsinstagram','#contentcreator','#creatorcommunity','#creativecontent','#reelitfeelit','#instagood','#videooftheday','#newpost','#explorepage'];
  const platformTags = platform === 'Facebook' ? ['#facebookreels','#facebookcreator','#meta'] : platform === 'YouTube Shorts' ? ['#shorts','#youtubeshorts','#shortvideo'] : ['#instagramreels','#instagramcreator','#reelkarofeelkaro'];
  const count = Number($('#hashtagCountSelect').value);
  const tags = [...clean,...platformTags,...base].filter((v,i,a)=>a.indexOf(v)===i).slice(0,count);
  renderCards($('#hashtagResults'), [tags.join(' ')], 'hashtags');
}
$('#generateHashtags').addEventListener('click', makeHashtags);

function makeDescription() {
  const topic = $('#descriptionTopic').value.trim(); if (!topic) return toast('Describe your reel first');
  const tone = $('#descriptionTone').value, lang = $('#descriptionLang').value;
  let text = tone === 'Emotional' ? `${topic}\n\nSome moments stay with us, quietly becoming part of who we are. If this spoke to you, leave a 🤍.\n\nWhat did this make you feel?` : tone === 'Funny' ? `${topic}\n\nLife is better when we don't take every moment too seriously. 😂\n\nTag someone who gets it!` : tone === 'Professional' ? `${topic}\n\nA little glimpse into this moment. Follow for more original content and creative stories.\n\nShare your thoughts below.` : tone === 'Inspirational' ? `${topic}\n\nKeep creating, keep growing, and trust the work you put in. ✨\n\nSave this as a reminder.` : `${topic}\n\nEvery reel has a story. Here's a little piece of mine. ✨\n\nWhat part was your favourite? Let me know below!\n\nFollow for more.`;
  if (lang === 'Hindi') text = `${topic}\n\nहर पल की अपनी एक कहानी होती है। इस एहसास से जुड़े हों तो अपनी बात ज़रूर कहें। 🤍\n\nआपको यह कैसा लगा? कमेंट में बताइए।`;
  if (lang === 'English') text = `${topic}\n\nA small moment, a story worth sharing. ✨\n\nTell me what you think in the comments.`;
  renderCards($('#descriptionResults'), [text], 'description');
}
$('#generateDescription').addEventListener('click', makeDescription);

function renderSaved() {
  const root = $('#savedResults'); root.innerHTML = '';
  if (!saved.length) { root.className='results-empty'; root.innerHTML='<div class="empty-icon">♡</div><strong>Nothing saved yet</strong><p>Save a caption or shayari and it will appear here.</p>'; return; }
  root.className='';
  saved.forEach((item,index)=>{ const row=document.createElement('div');row.className='saved-item';const p=document.createElement('p');p.textContent=item.content;const meta=document.createElement('small');meta.textContent=(item.type||'creation')+' · '+new Date(item.date).toLocaleDateString();const del=document.createElement('button');del.textContent='Remove';del.addEventListener('click',()=>{saved.splice(index,1);localStorage.setItem('rcs_saved',JSON.stringify(saved));renderSaved()});row.append(meta,p,del);root.appendChild(row);});
}
$('#clearSaved').addEventListener('click',()=>{saved=[];localStorage.setItem('rcs_saved','[]');renderSaved();toast('Collection cleared');});
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
