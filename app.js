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
  $('#crumb').textContent = ({home:'Overview',caption:'Caption Studio',shayari:'Shayari Studio',ghazal:'Ghazal Studio',hashtags:'Hashtag Studio',description:'Description Maker',saved:'My Collection'})[view] || 'Overview';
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
const ghazalCategories = {
 'Love':'Love','Sad':'Sad','Dard':'Sad','Judai':'Sad','Ishq':'Love','Zindagi':'Life','Bewafa':'Sad'
};

const ghazalLongTexts = {
 Love: `मैंने तुझे चाहा तो कोई हिसाब नहीं रखा,
तेरे बाद किसी और को ख़ास नहीं रखा।

कुछ बातें थीं जो लफ़्ज़ों तक आ न सकीं,
कुछ ख़्वाब थे जो आँखों से जा न सके।
तू दूर हुआ तो ये एहसास हुआ मुझे,
कुछ लोग दिल से चाहकर भी भुलाए न जा सके।

मैंने हर शाम से तेरा पता पूछा है,
हर ख़ामोश रात में तेरा ज़िक्र छेड़ा है।
तूने शायद कभी महसूस भी नहीं किया,
किसी ने तुझे अपनी दुआओं में कितना रखा है।

न कोई शिकवा है, न कोई इल्ज़ाम तुझ पर,
बस एक अधूरी-सी बात रह गई है दिल पर।
तू अपनी दुनिया में हँसता रहे हमेशा,
मेरी दुआ का असर रहे तेरे हर सफ़र पर।

कभी लौटकर आए तो सवाल नहीं करूँगा,
बीते हुए लम्हों का हिसाब नहीं करूँगा।
बस कुछ देर बैठकर तुझे देखूँगा,
फिर शायद अपनी ख़ामोशी से ही बात करूँगा।

मोहब्बत का मतलब पा लेना ही नहीं होता,
हर चाहत का मुकम्मल हो जाना ज़रूरी नहीं होता।
कुछ रिश्ते दूरियों में भी ज़िंदा रहते हैं,
हर अपना हमेशा पास हो, ये ज़रूरी नहीं होता।

तू याद रहे तो कोई शिकायत नहीं,
तेरी ख़ुशी से बढ़कर मेरी चाहत नहीं।
मैंने तुझे दिल में जगह दी थी, सौदा नहीं किया,
इसलिए तेरे जाने पर भी मोहब्बत कम नहीं हुई।`
};

const ghazalSherSets = {
 Love:[
 ['तेरी हँसी से सुबह का उजाला निकल पड़ा,','वीरान दिल में जीने का रास्ता निकल पड़ा।'],
 ['तेरे क़रीब आके ये एहसास हो गया,','जैसे दुआ के हाथ में विश्वास हो गया।'],
 ['तेरी नज़र ने छू लिया मौसम की तरह से,','खिलने लगा है दिल भी किसी गुलशन की तरह से।'],
 ['हर शाम तेरे नाम का दीपक जलाते हैं,','हम दूर रह के भी तुझे दिल में बुलाते हैं।'],
 ['तेरे बिना भी तेरा ही चर्चा रहा यहाँ,','दिल का हर एक रास्ता तुझ तक गया वहाँ।'],
 ['मिलना न मिलना वक़्त की मर्ज़ी सही मगर,','तेरा ख़याल साथ है हर मोड़ पर मगर।'],
 ['लफ़्ज़ों में ढाल पाना मोहब्बत की बात क्या,','ख़ामोश धड़कनों से बड़ा कोई ख़त नहीं।'],
 ['तू सामने हो तो कोई दुनिया नहीं दिखे,','तू दूर हो तो कोई तमन्ना नहीं दिखे।']
 ],
 Sad:[
 ['आँखों में रात भर कोई दरिया ठहर गया,','होंठों पे एक नाम था, कहने से रह गया।'],
 ['हमने हँसी की ओट में ग़म को छुपा लिया,','दुनिया ने पूछ भी लिया तो मुस्कुरा दिया।'],
 ['कुछ ख़्वाब थे जो नींद के संग टूटते रहे,','कुछ लोग थे जो पास से ही छूटते रहे।'],
 ['ख़ामोशियों ने आज कहानी सुना दी है,','दिल ने पुराने दर्द की गठरी उठा ली है।'],
 ['जिस मोड़ पर यक़ीन का सूरज ढला कभी,','उस मोड़ से ही लौट के आया नहीं कोई।'],
 ['अब अश्क भी आँखों में ठहरना नहीं चाहते,','हम दर्द को बाज़ार में रखना नहीं चाहते।'],
 ['हर शख़्स पूछता है तबीयत का हाल अब,','कैसे कहें कि दिल ही हमारा उदास है।'],
 ['तन्हा सफ़र में याद का साया मिला हमें,','टूटे हुए मकान में दरवाज़ा मिला हमें।']
 ],
 Dard:[
 ['सीने में एक दर्द पुराना सँभालकर,','फिरते हैं हम ज़माने से चेहरा सँवारकर।'],
 ['जिसको सुनाना चाहते थे दास्ताँ अपनी,','वो ही चला गया हमें ख़ामोश छोड़कर।'],
 ['मरहम की आस थी तो ज़ख़्म और मिल गए,','हम अपने ही सवालों के जवाब बन न सके।'],
 ['हर चोट ने सिखाया है जीने का फ़लसफ़ा,','पत्थर के शहर में भी धड़कता रहा दिल।'],
 ['कुछ दर्द ऐसे होते हैं दिखते नहीं कभी,','आँखों में भी उतरते हैं, बहते नहीं कभी।'],
 ['हमने तो अपने हिस्से की बारिश भी बाँट दी,','फिर भी हमारे घर में धुआँ रह गया कहीं।'],
 ['जो बात दिल में थी वो ज़ुबाँ तक न आ सकी,','एक उम्र इस ख़ामुशी के नाम हो गई।'],
 ['टूटा तो इस तरह कि आवाज़ तक न हुई,','बिखरा तो इस तरह कि किसी को ख़बर न थी।']
 ],
 Judai:[
 ['रुख़्सत के बाद घर में अजब सन्नाटा रहा,','दरवाज़ा खुला था और रास्ता अकेला रहा।'],
 ['मिलने की आस दिल में जलाते रहे मगर,','मौसम बदल गए, हम वहीं के वहीं रहे।'],
 ['तेरे शहर से लौट के इतना समझ गए,','कुछ रास्ते सफ़र नहीं, यादें बना करते हैं।'],
 ['दूरी ने तेरी याद को कम तो नहीं किया,','बस बात करने का कोई बहाना नहीं रहा।'],
 ['स्टेशन पे छूटती हुई आवाज़ की तरह,','तू दूर जा के भी मेरे अंदर ठहर गया।'],
 ['हमने तेरे बिछड़ने को तक़दीर मान लिया,','आँखों ने फिर भी रोज़ तेरा इंतज़ार किया।'],
 ['वो आख़िरी मुलाक़ात अभी तक है याद में,','जैसे कोई चराग़ रखा हो अँधेरी रात में।'],
 ['जुदा हुए तो दिल ने ये जाना है देर से,','कुछ लोग दूर होकर भी जाते नहीं दिल से।']
 ],
 Ishq:[
 ['इश्क़ ने हमको अपने ही अंदर उतार दिया,','एक अजनबी से दिल का सफ़र ख़ास कर दिया।'],
 ['नज़र मिली तो वक़्त का एहसास खो गया,','एक पल में जैसे उम्र का मौसम बदल गया।'],
 ['इश्क़ कोई शोर नहीं, दिल की सदा भी है,','ये आग भी है और रूह की ठंडी हवा भी है।'],
 ['तेरे ही नाम से हर बात शुरू होती है,','मेरी हर दुआ में तेरी जगह होती है।'],
 ['हमने किताब-ए-दिल का हर इक पन्ना खोलकर,','तेरा ही अक्स देखा हर इक लफ़्ज़ जोड़कर।'],
 ['ना जीत की तमन्ना, ना हार का मलाल,','इश्क़ में बस तेरा होना ही है कमाल।'],
 ['ये दिल किसी दलील से माना नहीं कभी,','इश्क़ का रास्ता किसी नक़्शे से चला नहीं।'],
 ['तू मिल भी जाए तो ये चाहत रहेगी फिर,','हर रोज़ तुझसे पहली मुलाक़ात हो नई।']
 ],
 Zindagi:[
 ['रास्तों की धूल से चेहरा न मोड़ना,','मंज़िल मिले न मिले, चलना न छोड़ना।'],
 ['हर सुबह एक नया इम्तिहान लाती है,','ज़िंदगी गिराकर भी चलना सिखाती है।'],
 ['जो खो गया उसे दिल में दफ़्न कर दिया,','जो मिल गया उसी को सफ़र कर लिया।'],
 ['वक़्त की धूप ने रंग बदलना सिखा दिया,','हर मुश्किल ने ख़ुद से मिलना सिखा दिया।'],
 ['कुछ ख़्वाब टूटकर भी हौसला बने रहे,','कुछ लोग दूर होकर भी रास्ता बने रहे।'],
 ['नदी ने पत्थरों से टकराकर ये कह दिया,','रुकना नहीं, यही तो सफ़र का सलीक़ा है।'],
 ['हर एक मोड़ पे उम्मीद का दिया रखना,','अँधेरा कितना भी हो, दिल में सवेरा रखना।'],
 ['हिसाब उम्र का लम्हों से मत लगाया कर,','जो मुस्कुरा के जिया वही ज़िंदगी है।']
 ],
 Bewafa:[
 ['जिसे वफ़ा का नाम दिया, वो बदल गया,','मौसम की तरह रंग दिखाकर निकल गया।'],
 ['हमने तो उसके नाम पे दुनिया लुटा दी थी,','उसने हमारी याद भी आसान कर दी थी।'],
 ['वादों की धूप ढल गई, साये बिखर गए,','हम देखते ही रह गए, अपने किधर गए।'],
 ['वो लौटकर भी आए तो क्या फ़ायदा हुआ,','जिस दिल में घर था, वही दर बंद हो गया।'],
 ['चेहरे पे मुस्कुराहट, इरादों में फ़ासले,','कुछ लोग इस तरह भी मोहब्बत निभा गए।'],
 ['हमने सवाल पूछे तो ख़ामोश हो गए,','वो अपनी बेवफ़ाई के क़िस्से छुपा गए।'],
 ['अब नाम उसका लब पे कभी आएगा नहीं,','टूटा हुआ यक़ीन दोबारा बनेगा नहीं।'],
 ['वफ़ा की राह में हम आख़िरी मुसाफ़िर थे,','वो रास्ता बदल के किसी और के हमसफ़र थे।']
 ]
};

const extraLines = {
 Love:['तेरे ख़याल से रोशन मेरी हर रात रहे,','मेरे लफ़्ज़ों में बस तेरे एहसास की बात रहे।'],
 Sad:['टूटे हुए ख़्वाबों की आवाज़ कौन सुने,','भीड़ में तन्हा दिल का राज़ कौन सुने।'],
 Attitude:['हम अपने ज़मीर का सौदा नहीं करते,','हर चमकती चीज़ के आगे सजदा नहीं करते।'],
 Life:['गिरकर संभलना ही सफ़र की रवायत है,','हर नई सुबह में जीने की इनायत है।'],
 Friendship:['वक़्त बदले मगर अपनापन कम न हो,','दोस्ती का ये रिश्ता कभी ख़त्म न हो।'],
 Motivation:['इरादों की लौ को कभी कम न होने देना,','मुश्किलों को अपनी राह का ग़म न होने देना।']
};

let selectedShayariMood='Love', selectedGhazalMood='Love', activePoetryType='Shayari';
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
 const suffix=kind==='Ghazal'?'Ghazal':'';
 $('#poetryLibrary'+suffix).hidden=true; $('#poetryDetail'+suffix).hidden=false;
 $('#poetryDetailTitle'+suffix).textContent=title;
 $('#poetryDetailType'+suffix).textContent=kind==='Ghazal'?'COMPLETE GHAZAL':'COMPLETE SHAYARI';
 const output=$('#poetryDetailContent'+suffix);
 output.replaceChildren();
 const stanzas=content.split(/\n\s*\n/);
 stanzas.forEach((stanza,index)=>{
  const block=document.createElement('div');
  block.className='poetry-stanza'+(index===stanzas.length-1?' poetry-stanza-final':'');
  block.textContent=stanza;
  output.appendChild(block);
 });
 $('#poetryDetailCopy'+suffix).onclick=()=>copyText(content);
 window.scrollTo({top:0,behavior:'smooth'});
}
const poetryPageState={Shayari:1,Ghazal:1};
function renderPoetryList(rootId,entries,kind,mood) {
 const root=$(rootId); root.className=''; root.innerHTML='';
 const perPage=5;
 const totalPages=Math.max(1,Math.ceil(entries.length/perPage));
 poetryPageState[kind]=Math.min(poetryPageState[kind]||1,totalPages);
 const currentPage=poetryPageState[kind];
 const start=(currentPage-1)*perPage;
 const info=document.createElement('p');
 info.className='poetry-page-info';
 info.textContent='कुल '+entries.length+' रचनाएँ · '+start+'–'+Math.min(start+perPage,entries.length)+' दिख रही हैं · पेज '+currentPage+'/'+totalPages;
 root.appendChild(info);
 entries.slice(start,start+perPage).forEach((content,index)=>{
  const itemNumber=start+index+1;
  const card=document.createElement('button'); card.type='button'; card.className='result-card poetry-list-card';
  const title=document.createElement('strong'); title.textContent=(kind==='Ghazal'?'ग़ज़ल':'शायरी')+' '+itemNumber;
  const preview=document.createElement('span'); preview.textContent=content.split('\n').slice(0,2).join(' / ');
  const hint=document.createElement('small'); hint.textContent=mood+' · पूरी रचना पढ़ने के लिए क्लिक करें';
  card.append(title,preview,hint);
  card.addEventListener('click',()=>openPoetryDetail(title.textContent+' · '+mood,content,kind));
  root.appendChild(card);
 });
 if(totalPages>1){
  const nav=document.createElement('nav'); nav.className='poetry-pagination'; nav.setAttribute('aria-label','Poetry pages');
  const addButton=(label,page,disabled,active=false)=>{
   const button=document.createElement('button'); button.type='button'; button.textContent=label;
   button.className='page-number'+(active?' active':''); button.disabled=disabled;
   button.setAttribute('aria-current',active?'page':'false');
   button.addEventListener('click',()=>{poetryPageState[kind]=page;renderPoetryList(rootId,entries,kind,mood);root.scrollIntoView({behavior:'smooth',block:'start'});});
   nav.appendChild(button);
  };
  addButton('«',1,currentPage===1);
  addButton('‹ पिछला',currentPage-1,currentPage===1);
  const pages=new Set([1,totalPages,currentPage-1,currentPage,currentPage+1]);
  const visible=[...pages].filter(p=>p>=1&&p<=totalPages).sort((a,b)=>a-b);
  let previous=0;
  visible.forEach(page=>{
   if(previous&&page-previous>1){const dots=document.createElement('span');dots.className='page-ellipsis';dots.textContent='…';nav.appendChild(dots);}
   addButton(String(page),page,false,page===currentPage);
   previous=page;
  });
  addButton('अगला ›',currentPage+1,currentPage===totalPages);
  addButton('»',totalPages,currentPage===totalPages);
  root.appendChild(nav);
 }
}\nfunction showDailyShayari() {
 const today=new Date();
 $('#dailyShayariDate').textContent='आज की तारीख: '+today.toLocaleDateString('hi-IN',{day:'numeric',month:'long',year:'numeric'});
 const shayariSource=shayariSets[selectedShayariMood]||shayariSets.Love;
 renderPoetryList('#dailyShayariResults',shayariSource.map(pair=>fullFourLine(pair,selectedShayariMood)),'Shayari',selectedShayariMood);
 const ghazalSource=ghazalSherSets[selectedGhazalMood]||ghazalSherSets.Love;
 const ghazalMixes=[
  [0,1,2,3,4,5],[1,2,3,4,5,6],[2,3,4,5,6,7],[3,4,5,6,7,0],[4,5,6,7,0,1],
  [5,6,7,0,1,2],[6,7,0,1,2,3],[7,0,1,2,3,4],[0,2,4,6,1,3],[1,3,5,7,2,4]
 ];
 const ghazalEntries=ghazalMixes.map(indices=>indices.map(index=>ghazalSource[index].join('\n')).join('\n\n'));
 if(ghazalLongTexts[selectedGhazalMood]) ghazalEntries.unshift(ghazalLongTexts[selectedGhazalMood]);
 renderPoetryList('#dailyGhazalResults',ghazalEntries.slice(0,10),'Ghazal',selectedGhazalMood);
}
function renderPoetryCategoryTabs() {
 buildCategoryTabs('#dailyShayariTabs',Object.keys(shayariSets),selectedShayariMood,mood=>{selectedShayariMood=mood;poetryPageState.Shayari=1;renderPoetryCategoryTabs();showDailyShayari();});
 buildCategoryTabs('#dailyGhazalTabs',Object.keys(ghazalCategories),selectedGhazalMood,mood=>{selectedGhazalMood=mood;poetryPageState.Ghazal=1;renderPoetryCategoryTabs();showDailyShayari();});
}
$('#poetryBack').addEventListener('click',()=>{$('#poetryDetail').hidden=true;$('#poetryLibrary').hidden=false;showDailyShayari();});
$('#poetryBackGhazal').addEventListener('click',()=>{$('#poetryDetailGhazal').hidden=true;$('#poetryLibraryGhazal').hidden=false;showDailyShayari();});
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
