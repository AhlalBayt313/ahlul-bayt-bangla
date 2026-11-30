
// ============================================================================
// OVERLAY CLOSE ANIMATION HELPER
// ============================================================================
// Mirrors closePersonDetail()'s pattern (script-4-boot.js): add a .closing
// class (CSS in style.css plays the reverse fade+scale), then delay the
// actual state flip + render() (which unmounts the overlay) until the
// animation finishes, instead of snapping straight to removal. Shared by
// all 9 editor/login overlay close cases below since only one such overlay
// is ever open at a time, so one generic selector finds whichever is open.
// The `applyStateChange` callback is exactly the state-mutation line each
// case already had — nothing about what each close does is changed, only
// when render() fires afterward.
//
// Both this function and closePersonDetail() used to each hardcode their
// own copy of the "check prefers-reduced-motion, add .closing, delay by
// 180ms/0ms" timing logic. That's now factored into _animatedClose() below
// (shared by both) — only the duplicated timing mechanics moved; what each
// caller does once the delay is over (state+render here, hidden+focus in
// closePersonDetail) is unchanged.
function _animatedClose(el, onComplete) {
    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.classList.add('closing');
    setTimeout(onComplete, reduceMotion ? 0 : 180);
}

function closeOverlayAnimated(applyStateChange) {
    const el = document.querySelector(
        '.modal-overlay, #knowledge-editor-overlay, #dua-editor-overlay, .fixed.inset-0.z-50:has(> .fade-in)'
    );
    if (!el || el.classList.contains('closing')) {
        // Already animating out (e.g. a second click during the delay), or
        // not found (defensive) — just apply the state change directly.
        applyStateChange();
        render();
        return;
    }
    _animatedClose(el, () => { applyStateChange(); render(); });
}

// ============================================================================
// EVENT LISTENERS
// ============================================================================
function setupEventListeners() {
    const app = document.getElementById('app'); // kept for reference
    document.addEventListener('click', e => {
        const btn = e.target.closest('[data-action]');
        if (btn) {
            const action=btn.getAttribute('data-action');
            const param=btn.getAttribute('data-param');
            const param2=btn.getAttribute('data-param2');
            switch(action){
                case 'toggleDarkMode': toggleDarkMode(); break;
                case 'toggleLanguage': toggleLanguage(); break;
                case 'toggleMenu': toggleMenu(); break;
                case 'changePage': changePage(param); break;
                case 'cycleFontSize': cycleFontSize(); break;
                case 'setFontSize': setFontSize(param); break;
                case 'toggleTimeline': state.showTimeline=!state.showTimeline; render(); break;
                case 'setTimelineEra': state.timelineEra=param; render(); break;
                case 'toggleMuharramEvent': {
                    const arr = state.expandedMuharramEvents || (state.expandedMuharramEvents=[]);
                    const idx = arr.indexOf(param);
                    if (idx > -1) arr.splice(idx,1); else arr.push(param);
                    render(); break;
                }
                case 'setDuaTab': state.duaTab=param; render(); break;  // NEW: Set dua/ziyarat/amal tab
                case 'setDuaCategory': state.duaCategory=param; render(); break;  // NEW: Set dua category filter
                case 'toggleDuaCatExpanded': state.duaCatExpanded=!state.duaCatExpanded; render(); break;  // NEW: "আরও দেখুন" toggle for dua category chips
                case 'setZiyaratCategory': state.ziyaratCategory=param; render(); break;  // NEW: Set ziyarat category filter (12 Imams / Masumeen / Comprehensive)
                case 'toggleZiyaratGroup': {
                    // NEW: expand/collapse a multi-variant Ziyarat group (e.g. Imam
                    // Reza's 8 texts, sharing the same `.group` key) in the list —
                    // mirrors toggleMuharramEvent's exact array-toggle idiom above.
                    const arr = state.expandedZiyaratGroups || (state.expandedZiyaratGroups=[]);
                    const idx = arr.indexOf(param);
                    if (idx > -1) arr.splice(idx,1); else arr.push(param);
                    render(); break;
                }
                case 'setAmalCategory': state.amalCategory=param; render(); break;  // NEW: Set amal category filter (daily / weekly / ramadan / special)
                case 'setDuaCollection': state.duaCollection=param; render(); break;  // NEW: Set dua collection filter (Ahl al-Bayt / Sahifa / Ramadan etc.)
                case 'sharePost': { const allP=[...(typeof blogPosts!=='undefined'?blogPosts:[]),...state.customPosts]; const p=allP.find(x=>String(x.id)===String(param)); if(p) sharePost(p,state.language); break; }
                case 'shareHadith': shareHadith(getDailyHadith(),state.language); break;
                case 'shareDua': {
                    let duaItem;
                    if (typeof param === 'string' && param.startsWith('c')) {
                        const cid = param.slice(1);
                        duaItem = state.customDuas.find(x => x.id === cid);
                    } else {
                        duaItem = isNaN(param) ? duas.find(x => x.id === param) : duas[parseInt(param)];
                    }
                    if(duaItem) shareDua(duaItem,state.language); break;
                }
                // Extra-personality fallback added alongside viewImam's below (Zaynab/
                // Abbas' new detail page's own Share button routes through here by
                // im.id — without this it silently did nothing for them).
                case 'shareImamQuote': { const im2=imams.find(x=>x.id===parseInt(param))||masumeen.find(x=>x.id===param)
                    ||(window.__nabiMasumeenExtraCards||[]).find(x=>x.id===param)
                    ||(typeof ADDITIONAL_PERSONALITIES!=='undefined'?ADDITIONAL_PERSONALITIES.find(x=>x.id===param):null);
                    if(im2) shareImamQuote(im2,state.language); break; }
                case 'toggleBookmark': toggleBookmark(param,param2); break;
                // PHASE 3 (2026-08-22): shared Copy/Share/Favorite actions for
                // Dua/Ziyarat/Amal cards & detail pages — see ucActionBar()
                // and its helper functions in script-1-core.js.
                case 'ucCopy': if(typeof ucCopyItem==='function') ucCopyItem(param,param2); break;
                case 'ucShare': if(typeof ucShareItem==='function') ucShareItem(param,param2); break;
                case 'ucToggleFavorite': if(typeof toggleKcFavorite==='function') toggleKcFavorite(param,param2); break;
                case 'setBookmarksTab': state.bookmarksTab=param; render(); break;
                case 'clearReadingHistory': state.readingHistory=[]; saveState(); render(); break;
                case 'readPost': readPost(param); break;
                case 'readDua': readDua(param); break;
                case 'setHijriOffset': { const v = Math.max(-1, Math.min(1, parseInt(param, 10) || 0));
                    try { if (v === 0) localStorage.removeItem('ahlbayt_hijri_offset'); else localStorage.setItem('ahlbayt_hijri_offset', String(v)); } catch(e) {}
                    { const hn = approxHijriNow(); calState.hijriMonth = hn.month; calState.hijriYear = hn.year; calState.lastNavDir = null; }
                    render(); break; }
                case 'openCalEvent': if(typeof calOpenEvent==='function') calOpenEvent(param); break;
                case 'setCalSecondary': if(typeof calToggleSecondary==='function') calToggleSecondary(param); break;
                case 'calToday': { const hn = approxHijriNow(); calState.hijriMonth = hn.month; calState.hijriYear = hn.year; calState.selDay = 0; calState.lastNavDir = null; render(); break; }
                case 'calPrev': calState.lastNavDir='prev'; calState.hijriMonth--; if(calState.hijriMonth<1){calState.hijriMonth=12;calState.hijriYear--;} render(); break;
                case 'calNext': calState.lastNavDir='next'; calState.hijriMonth++; if(calState.hijriMonth>12){calState.hijriMonth=1;calState.hijriYear++;} render(); break;
                case 'showAdminLogin': state.showAdminLogin=true; render(); break;
                case 'closeAdminLogin': closeOverlayAnimated(() => { state.showAdminLogin=false; state.adminLoginError=''; }); break;
                case 'adminLogout': adminLogout(); break;
                case 'adminLogin': {
                    const pw=document.getElementById('admin-pw-input');
                    if(pw) tryAdminLogin(pw.value); break;
                }
                // AYAH NAVIGATION & SHARE
                case 'ayahNext': {
                    const pool = getAyahPoolSize();
                    const now = new Date();
                    const dayOfYear = dayOfYearLocal(now);
                    const current = state.ayahIndex >= 0 ? state.ayahIndex : dayOfYear % pool;
                    state.ayahIndex = (current + 1) % pool;
                    render(); break;
                }
                case 'ayahPrev': {
                    const pool = getAyahPoolSize();
                    const now = new Date();
                    const dayOfYear = dayOfYearLocal(now);
                    const current = state.ayahIndex >= 0 ? state.ayahIndex : dayOfYear % pool;
                    state.ayahIndex = (current - 1 + pool) % pool;
                    render(); break;
                }
                case 'shareAyah': {
                    const ay = getDailyAyah();
                    const l = state.language;
                    const text = (ay.arabic || '') + '\n\n' + (l==='bn' ? (ay.meaningBn||ay.meaningEn||'') : (ay.meaningEn||ay.meaningBn||'')) + '\n— ' + (l==='bn' ? (ay.ref||ay.refEn||'') : (ay.refEn||ay.ref||''));
                    if (navigator.share) { navigator.share({ title: l==='bn'?'আজকের আয়াত':'Today\'s Verse', text }).catch(()=>{}); }
                    else { navigator.clipboard && navigator.clipboard.writeText(text).then(()=>showToast(l==='bn'?'✅ কপি হয়েছে!':'✅ Copied!','success')).catch(()=>{}); }
                    break;
                }
                // HADITH NAVIGATION & SHARE
                case 'hadithNext': {
                    const pool = getHadithPoolSize();
                    const now = new Date();
                    const dayOfYear = dayOfYearLocal(now);
                    const current = state.hadithIndex > 0 ? state.hadithIndex : dayOfYear % pool;
                    state.hadithIndex = (current + 1) % pool;
                    render(); break;
                }
                case 'hadithPrev': {
                    const pool = getHadithPoolSize();
                    const now = new Date();
                    const dayOfYear = dayOfYearLocal(now);
                    const current = state.hadithIndex > 0 ? state.hadithIndex : dayOfYear % pool;
                    state.hadithIndex = (current - 1 + pool) % pool;
                    render(); break;
                }
                // ✅ REMOVED: duplicate 'shareHadith' case (dead code — the
                // earlier case above always matched first in the switch, so
                // this block never ran; it also duplicated logic already in
                // shareHadith()/shareContent()).
                // TASBEEH
                // HOME PAGE — quiz-of-the-day mini widget
                case 'homeQuizAnswer': homeQuizAnswer(param); break;
                case 'tasbeehTap': tasbeehTap(); break;
                case 'tasbeehReset': tasbeehReset(); break;
                case 'tasbeehSetLabel': tasbeehSetLabel(parseInt(param)); break;
                case 'selectTasbeeh': tasbeehSetLabel(parseInt(param)); break;
                case 'resetTasbeeh': tasbeehReset(); break;
                case 'saveTasbeehHistory': {
                    if (state.tasbeehCount > 0) {
                        state.tasbeehHistory.unshift({
                            dhikrIdx: state.tasbeehSelected||0,
                            label: state.tasbeehLabel,
                            count: state.tasbeehCount,
                            date: localDate(),
                            target: state.tasbeehTarget
                        });
                        if (state.tasbeehHistory.length > 20) state.tasbeehHistory.pop();
                        state.tasbeehCount = 0;
                        saveState();
                        render();
                        showToast(state.language==='bn'?'সেভ হয়েছে ✅':'Saved ✅','success');
                    } else {
                        showToast(state.language==='bn'?'কাউন্ট শূন্য, কিছু নেই সেভ করার':'Count is zero, nothing to save','error');
                    }
                    break;
                }
                // QUIZ
                case 'quizAnswer': quizAnswer(parseInt(param)); break;
                case 'quizSetCategory': state.quizCategory = param; render(); break;
                case 'quizSetDifficulty': state.quizDifficulty = param; render(); break;
                case 'quizSetLength': state.quizLength = parseInt(param); render(); break;
                case 'quizToggleTimer': state.quizTimerEnabled = !state.quizTimerEnabled; saveState(); render(); break;
                case 'quizStart': startQuiz(state.quizCategory, state.quizDifficulty, state.quizLength); break;
                case 'quizStartDaily': startDailyQuiz(); break;
                case 'quizNext': quizNext(); break;
                case 'quizPlayAgain': quizPlayAgain(); break;
                case 'quizBackToSetup': quizBackToSetup(); break;
                case 'quizShare': shareQuizResult(); break;
                // v121 quiz-plus.js
                case 'quizShowStats': quizTimerClear(); state.quizStage = 'stats'; render(); window.scrollTo(0, 0); break;
                case 'quizStartMistakes': quizPlusStartMistakes(); break;
                case 'quizStartFlash': quizPlusStartFlash(); break;
                case 'quizFlashFlip': quizPlusFlashFlip(); break;
                case 'quizFlashMark': quizPlusFlashMark(param === '1'); break;
                case 'quizResetProgress': quizPlusReset(); break;
                // v122 prayer-reminders.js
                case 'prToggleMaster': prSetMaster(!prLoad().on); break;
                case 'prTogglePrayer': prTogglePrayer(param); break;
                case 'prSetLead': prSetLead(param); break;
                case 'prToggleEvents': prToggleEvents(); break;
                case 'prSetDays': prSetDays(param); break;
                case 'prTest': prTest(); break;
                case 'prExportIcs': prExportIcs(); break;
                case 'prSetMethod': prSetMethod(param); break;
                // v123 data-backup.js
                case 'abToggleExport': abToggleExport(param); break;
                case 'abToggleImport': abToggleImport(param); break;
                case 'abSetMode': abSetMode(param); break;
                case 'abExport': abExport(); break;
                case 'abPickFile': abPickFile(); break;
                case 'abApply': abApply(); break;
                case 'abCancel': abCancel(); break;
                case 'openQuizEditor': state.showQuizEditor=true; state.editingQuizQuestion={}; render(); break;
                case 'closeQuizEditor': closeOverlayAnimated(() => { state.showQuizEditor=false; state.editingQuizQuestion=null; }); break;
                case 'editQuizQuestion': {
                    const idx=parseInt(param);
                    state.editingQuizQuestion={...state.customQuizQuestions[idx], _idx:idx};
                    state.showQuizEditor=true; render(); break;
                }
                case 'saveQuizQuestion': saveQuizQuestion(state.editingQuizQuestion && state.editingQuizQuestion._idx!=null ? state.editingQuizQuestion._idx : ''); break;
                case 'deleteQuizQuestion': deleteQuizQuestion(param); break;
                // NOTIFICATIONS
                case 'requestNotify': requestNotificationPermission(); break;
                // BLOG EDITOR
                case 'openBlogEditor': openBlogEditor(); break;
                case 'openBlogEditorEdit': {
                    let post=state.customPosts.find(p=>p.id===param);
                    if(!post && typeof blogPosts !== 'undefined') {
                        post = blogPosts.find(p=>p.id===param);
                    }
                    if(post) openBlogEditor(post); break;
                }
                case 'closeBlogEditor': closeBlogEditor(); break;
                case 'saveBlogPost': saveBlogPost(); break;
                case 'deleteCustomPost': deleteCustomPost(param); break;
                case 'promptBlogWorkerSettings': promptBlogWorkerSettings(); break;
                case 'setBlogFilter': state.blogFilter=param; render(); break;
                // DUA / ZIYARAT
                // ✅ REMOVED: duplicate 'setDuaTab' case (identical to the
                // one defined earlier in this switch; unreachable dead code).
                case 'setKcTab':
                    state.kcTab=param; state.kcCategory=''; state.kcSearch=''; state.kcPage=1; state.kcDetail=null; state.kcSourceFilter='';
                    if (typeof kcLoadTab==='function') kcLoadTab(param); else { kcSimulateLoad(); render(); }
                    break;
                case 'setKcCategory': state.kcCategory=param; state.kcPage=1; state.kcDetail=null; state.kcSourceFilter=''; render(); break;
                case 'kcSetPage': state.kcPage=parseInt(param)||1; window.scrollTo({top:0,behavior:'smooth'}); render(); break;
                case 'kcOpenDetail': {
                    state.kcDetail={type:param,id:param2}; window.scrollTo({top:0,behavior:'instant'});
                    window._kcJustOpenedDetail = true;
                    const kcItem = typeof kcFindItem==='function' ? kcFindItem(param,param2) : null;
                    if (kcItem && kcItem.hasFullData) {
                        render(); // already fully loaded — a single render is enough
                    } else {
                        render(); // immediate render with whatever's available (e.g. question only)
                        if (typeof ensureKcItemContent==='function') {
                            ensureKcItemContent(param2,param).then(()=>{
                                if (state.kcDetail && state.kcDetail.type===param && state.kcDetail.id===param2) render();
                            });
                        }
                    }
                    break;
                }
                case 'kcCloseDetail': state.kcDetail=null; render(); break;
                case 'kcCopy': if(typeof kcCopyItem==='function') kcCopyItem(param,param2); break;
                case 'kcShare': if(typeof kcShareItem==='function') kcShareItem(param,param2); break;
                case 'kcToggleFavorite': if(typeof toggleKcFavorite==='function') toggleKcFavorite(param,param2); break;
                // PHASE 3 sub-phase B (2026-08-22): inline accordion expand/
                // collapse for Masail/Fatwa/Q&A cards — same array-of-keys
                // pattern as the existing 'toggleMuharramEvent' case above.
                // Purely additive to the existing "বিস্তারিত/View" full
                // detail-page navigation (kcOpenDetail, untouched).
                case 'toggleKcAccordion': {
                    const arr = state.kcExpanded || (state.kcExpanded=[]);
                    const key = `${param}-${param2}`;
                    const idx = arr.indexOf(key);
                    if (idx > -1) arr.splice(idx,1); else arr.push(key);
                    render(); break;
                }
                case 'setKcFilter': state.kcFilter=param; state.kcPage=1; render(); break;
                case 'openKnowledgeEditor':
                    if(!state.isAdmin) { state.showAdminLogin=true; render(); break; }
                    state.knowledgeEditorType = param;
                    state.editingKnowledgeItem = {};
                    state.editingKnowledgeIdx = -1;
                    state.showKnowledgeEditor = true;
                    render(); break;
                case 'editKnowledgeItem':
                    if(!state.isAdmin) return;
                    {const dtype=btn.getAttribute('data-dtype'); const idx=parseInt(param);
                    const dataMap2={nahjul:'nahjulBalagha',sahifa:'sahifaSajjadiya',imamhadiths:'imamHadiths',specialdays:'specialDays'};
                    const arr=state[dataMap2[dtype]];
                    if(arr&&arr[idx]){state.knowledgeEditorType=dtype;state.editingKnowledgeItem={...arr[idx]};state.editingKnowledgeIdx=idx;state.showKnowledgeEditor=true;render();}}
                    break;
                case 'deleteKnowledgeItem':
                    if(!state.isAdmin) return;
                    {const dtype=btn.getAttribute('data-dtype'); const idx=parseInt(param);
                    const dataMap3={nahjul:'nahjulBalagha',sahifa:'sahifaSajjadiya',imamhadiths:'imamHadiths',specialdays:'specialDays'};
                    const arrKey=dataMap3[dtype];
                    if(arrKey&&state[arrKey]){
                        if(confirm(state.language==='bn'?'মুছে ফেলবেন?':'Delete this item?')){
                            state[arrKey].splice(idx,1);saveState();render();}}}
                    break;
                case 'closeKnowledgeEditor':
            closeOverlayAnimated(() => { state.showKnowledgeEditor=false;state.editingKnowledgeItem=null; }); break;
        case 'openDuaEditor': openDuaEditor(null, param); break;
                case 'editCustomDua': {
                    const dtype=btn.getAttribute('data-dtype')||'dua';
                    const arr=customArrayForType(dtype);
                    const item=arr.find(x=>x.id===param);
                    if(item) openDuaEditor(item, dtype);
                    break;
                }
                case 'closeDuaEditor': closeDuaEditor(); break;
                case 'saveDuaItem': saveDuaItem(); break;
                case 'deleteCustomDua': {
                    const dtype=btn.getAttribute('data-dtype')||'dua';
                    deleteCustomDua(param, dtype); break;
                }
                // HADITH / AYAH MANAGEMENT
                case 'openHadithEditor': state.showHadithEditor=true; state.editingHadith={}; render(); break;
                case 'closeHadithEditor': closeOverlayAnimated(() => { state.showHadithEditor=false; state.editingHadith=null; }); break;
                case 'editHadith': {
                    const idx=parseInt(param);
                    state.editingHadith={...state.customHadiths[idx], _idx:idx};
                    state.showHadithEditor=true; render(); break;
                }
                case 'saveHadith': {
                    const textBn=(document.getElementById('he-textBn')?.value||'').trim();
                    const textEn=(document.getElementById('he-textEn')?.value||'').trim();
                    const sourceBn=(document.getElementById('he-sourceBn')?.value||'').trim();
                    const sourceEn=(document.getElementById('he-sourceEn')?.value||'').trim();
                    if(!textBn&&!textEn){showToast(state.language==='bn'?'হাদিস লিখুন':'Please enter hadith text','warning');break;}
                    const item={textBn,textEn,sourceBn,sourceEn};
                    const idx=param!==''&&param!=null?parseInt(param):null;
                    if(idx!=null && !isNaN(idx)) state.customHadiths[idx]=item;
                    else state.customHadiths.push(item);
                    if(state.customHadiths.length>0) state.hadithIndex = state.hadithIndex % state.customHadiths.length;
                    state.showHadithEditor=false; state.editingHadith=null;
                    saveState(); render(); break;
                }
                case 'deleteHadith': {
                    if(!confirm(state.language==='bn'?'এই হাদিস মুছবেন?':'Delete this hadith?')) break;
                    state.customHadiths.splice(parseInt(param),1);
                    saveState(); render(); break;
                }
                case 'openAyahEditor': state.showAyahEditor=true; state.editingAyah={}; render(); break;
                case 'closeAyahEditor': closeOverlayAnimated(() => { state.showAyahEditor=false; state.editingAyah=null; }); break;
                case 'editAyah': {
                    const idx=parseInt(param);
                    state.editingAyah={...state.customAyahs[idx], _idx:idx};
                    state.showAyahEditor=true; render(); break;
                }
                case 'saveAyah': {
                    const arabic=(document.getElementById('ae-arabic')?.value||'').trim();
                    const meaningBn=(document.getElementById('ae-meaningBn')?.value||'').trim();
                    const meaningEn=(document.getElementById('ae-meaningEn')?.value||'').trim();
                    const ref=(document.getElementById('ae-ref')?.value||'').trim();
                    const refEn=(document.getElementById('ae-refEn')?.value||'').trim();
                    if(!arabic){showToast(state.language==='bn'?'আরবি আয়াত লিখুন':'Please enter Arabic ayah','warning');break;}
                    const item={arabic,meaningBn,meaningEn,ref,refEn};
                    const idx=param!==''&&param!=null?parseInt(param):null;
                    if(idx!=null && !isNaN(idx)) state.customAyahs[idx]=item;
                    else state.customAyahs.push(item);
                    state.showAyahEditor=false; state.editingAyah=null;
                    saveState(); render(); break;
                }
                case 'deleteAyah': {
                    if(!confirm(state.language==='bn'?'এই আয়াত মুছবেন?':'Delete this ayah?')) break;
                    state.customAyahs.splice(parseInt(param),1);
                    saveState(); render(); break;
                }
                case 'readZiyarat': {
                    // ✅ FIXED: built-in ziyarat entries (which carry the same
                    // kind of string `id` as custom ones, e.g. "ziyarat-ashura")
                    // were never matched by id here — only customZiyarat-by-id,
                    // a title-string match that can't match an id, and a
                    // parseInt() fallback that's always NaN for a non-numeric
                    // id — so clicking any built-in Ziyarat card silently did
                    // nothing. Checking `ziyarats` by id (like customZiyarat)
                    // fixes this without touching either existing fallback.
                    const zitem=state.customZiyarat.find(x=>x.id===param) || ziyarats.find(x=>x.id===param) || ziyarats.find(x=>x.titleEn===param||x.titleBn===param) || ziyarats[parseInt(param)];
                    if(zitem){
                        state.currentZiyarat=zitem;state.previousPage=state.currentPage;state.currentPage='readZiyarat';
                        window._ziyaratJustOpened = true;
                        window.scrollTo(0,0);
                        if (typeof ensureZiyaratContent==='function' && !zitem.hasFullData) {
                            render();
                            ensureZiyaratContent(zitem).then(()=>{ if (state.currentZiyarat===zitem) render(); });
                        } else {
                            render();
                        }
                    }
                    break;
                }
                case 'readAmal': readAmal(param); break;  // NEW: Amal — logic lives in readAmal() (script-1-core.js)
                // IMAM PAGE
                case 'viewImam': {
                    // Extra fallback (added for Zaynab bint Ali's full detail page): extra
                    // personalities with string ids (e.g. 'zainab') that now carry full
                    // birthBn/martyrdomBn/fullBioBn/sourcesBn data are looked up from the
                    // nabiMasumeenList extras cache the card grid builds
                    // (window.__nabiMasumeenExtraCards, set in renderImamsPage()) first,
                    // then — bug fix, 2026-09-03 — ADDITIONAL_PERSONALITIES directly as a
                    // final fallback, since the cache is only populated after that page has
                    // rendered at least once; reaching an extra via search or the Male/
                    // Female Personalities tabs without ever visiting /imams first would
                    // otherwise silently fail. imams/masumeen lookups above are untouched.
                    state.currentImam=imams.find(im=>im.id===parseInt(param)) || masumeen.find(m=>m.id===param)
                        || (window.__nabiMasumeenExtraCards||[]).find(x=>x.id===param)
                        || (typeof ADDITIONAL_PERSONALITIES!=='undefined' ? ADDITIONAL_PERSONALITIES.find(p=>p.id===param) : null);
                    state.previousPage=state.currentPage; state.currentPage='imamDetail';
                    render(); window.scrollTo(0,0); break;
                }
                // Search result → Hadith of the Day widget (home page). Sets the
                // widget to show this specific hadith (see getDailyHadith()'s
                // "hadithIndex > 0 = manual mode" logic).
                case 'viewHadith': {
                    state.hadithIndex = parseInt(param) || 0;
                    state.previousPage = state.currentPage; state.currentPage = 'home';
                    saveState(); render();
                    setTimeout(()=>document.getElementById('hadith-of-day-widget')?.scrollIntoView({behavior:'smooth',block:'center'}), 60);
                    break;
                }
                // Search result → Family Tree page, opens the person's detail modal
                // (prophet / fatima). The 12 Imams already route via viewImam above.
                case 'viewFamilyPerson': {
                    state.previousPage = state.currentPage; state.currentPage = 'familyTree';
                    render(); window.scrollTo(0,0);
                    setTimeout(()=>{ if(typeof showPersonDetail==='function') showPersonDetail(param); }, 60);
                    break;
                }
                // ── মুহাররম ইভেন্ট CRUD ──
                case 'openMuharramEditor': {
                    if(!state.isAdmin){state.showAdminLogin=true;render();break;}
                    state.editingMuharramEvent = param ? {...state.muharramEvents.find(x=>x.id===param)} : {id:'mev_'+Date.now(), icon:'🕌', date:'', titleBn:'', descBn:'', color:'#dc2626'};
                    state.showMuharramEditor = true; render(); break;
                }
                case 'closeMuharramEditor': { closeOverlayAnimated(() => { state.showMuharramEditor=false; state.editingMuharramEvent=null; }); break; }
                case 'saveMuharramEvent': {
                    if(!state.editingMuharramEvent) break;
                    const me = state.editingMuharramEvent;
                    me.icon    = document.getElementById('mev-icon')?.value?.trim() || '🕌';
                    me.date    = document.getElementById('mev-date')?.value?.trim() || '';
                    me.titleBn = document.getElementById('mev-title')?.value?.trim() || '';
                    me.descBn  = document.getElementById('mev-desc')?.value?.trim() || '';
                    me.color   = document.getElementById('mev-color')?.value || '#dc2626';
                    // ✅ FIX: দুটো required field ভ্যালিডেট করো, alert() → showToast()
                    if (!me.date) {
                        showToast(state.language==='bn'?'⚠️ তারিখ (হিজরি) লিখুন':'⚠️ Please enter the Hijri date', 'error');
                        document.getElementById('mev-date')?.focus();
                        break;
                    }
                    if (!me.titleBn) {
                        showToast(state.language==='bn'?'⚠️ বাংলা শিরোনাম লিখুন':'⚠️ Please enter a title', 'error');
                        document.getElementById('mev-title')?.focus();
                        break;
                    }
                    const idx=state.muharramEvents.findIndex(x=>x.id===me.id);
                    if(idx>-1) state.muharramEvents[idx]=me; else state.muharramEvents.push(me);
                    state.showMuharramEditor=false; state.editingMuharramEvent=null;
                    saveState(); render(); showToast(state.language==='bn'?'সংরক্ষিত হয়েছে ✓':'Saved ✓','success'); break;
                }
                case 'deleteMuharramEvent': {
                    if(!confirm(state.language==='bn'?'এই ঘটনা মুছবেন?':'Delete this event?')) break;
                    state.muharramEvents = state.muharramEvents.filter(x=>x.id!==param);
                    saveState(); render(); showToast(state.language==='bn'?'মুছে ফেলা হয়েছে':'Deleted','warning'); break;
                }
                // ── শিয়া বিশেষ দিন CRUD ──
                case 'openShiaDayEditor': {
                    if(!state.isAdmin){state.showAdminLogin=true;render();break;}
                    state.editingShiaDay = param ? {...state.shiaSpecialDays.find(x=>x.id===param)} : {id:'sd_'+Date.now(), icon:'✨', type:'eid', hijriDate:'', titleBn:'', arabicTitle:'', descBn:'', amaal:'', importance:'', color:'#059669'};
                    state.showShiaDayEditor = true; render(); break;
                }
                case 'closeShiaDayEditor': { closeOverlayAnimated(() => { state.showShiaDayEditor=false; state.editingShiaDay=null; }); break; }
                case 'saveShiaDay': {
                    if(!state.editingShiaDay) break;
                    const sd = state.editingShiaDay;
                    sd.icon        = document.getElementById('sd-icon')?.value?.trim() || '✨';
                    sd.type        = document.getElementById('sd-type')?.value || 'eid';
                    sd.hijriDate   = document.getElementById('sd-hijridate')?.value?.trim() || '';
                    sd.titleBn     = document.getElementById('sd-title')?.value?.trim() || '';
                    sd.arabicTitle = document.getElementById('sd-arabic')?.value?.trim() || '';
                    sd.descBn      = document.getElementById('sd-desc')?.value?.trim() || '';
                    sd.amaal       = document.getElementById('sd-amaal')?.value?.trim() || '';
                    sd.importance  = document.getElementById('sd-importance')?.value?.trim() || '';
                    sd.color = sd.type==='eid'?'#059669':sd.type==='martyrdom'?'#dc2626':'#b45309';
                    // ✅ FIX: title + hijriDate ভ্যালিডেট করো, alert() → showToast()
                    if (!sd.titleBn) {
                        showToast(state.language==='bn'?'⚠️ বাংলা শিরোনাম লিখুন':'⚠️ Please enter a title', 'error');
                        document.getElementById('sd-title')?.focus();
                        break;
                    }
                    if (!sd.hijriDate) {
                        showToast(state.language==='bn'?'⚠️ হিজরি তারিখ লিখুন':'⚠️ Please enter the Hijri date', 'error');
                        document.getElementById('sd-hijridate')?.focus();
                        break;
                    }
                    const idx=state.shiaSpecialDays.findIndex(x=>x.id===sd.id);
                    if(idx>-1) state.shiaSpecialDays[idx]=sd; else state.shiaSpecialDays.push(sd);
                    state.showShiaDayEditor=false; state.editingShiaDay=null;
                    saveState(); render(); showToast(state.language==='bn'?'সংরক্ষিত হয়েছে ✓':'Saved ✓','success'); break;
                }
                case 'deleteShiaDay': {
                    if(!confirm(state.language==='bn'?'এই বিশেষ দিন মুছবেন?':'Delete this special day?')) break;
                    state.shiaSpecialDays = state.shiaSpecialDays.filter(x=>x.id!==param);
                    saveState(); render(); showToast(state.language==='bn'?'মুছে ফেলা হয়েছে':'Deleted','warning'); break;
                }
            }
        }
        if(e.target.classList.contains('overlay-close')&&state.menuOpen){state.menuOpen=false;render();}
    });
    // Keyboard activation for non-native [data-action] controls (e.g. the
    // Dua/Ziyarat/Amal uc-card-row divs, which carry role="button"
    // tabindex="0" but aren't real <button>/<a> elements, so browsers don't
    // fire click on Enter/Space for them automatically). Delegated, additive
    // — the existing click listener above is untouched; this just simulates
    // a click for keyboard users on the same [data-action] elements.
    document.addEventListener('keydown', e => {
        if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Spacebar') return;
        const el = e.target.closest('[data-action][role="button"]');
        if (!el) return;
        e.preventDefault();
        el.click();
    });
    document.addEventListener('input', e => {
        // NOTE: search-input is only ever rendered by renderSearchPage(), which
        // handles its own live update via searchResultsHTML() (see that function).
        // [Phase A cleanup] The old doSearch()/_performSearch() dispatch path
        // (a redundant full-page re-render 300ms after every keystroke, which
        // was defocusing the search field) has been removed entirely — it had
        // no live callers. search-engine.js's performSearch() is the only
        // search implementation now, same as it already was in practice.
        // Dua editor live sync
        if(state.editingDua) {
            if(e.target.id==='dua-ed-titleBn') state.editingDua.titleBn=e.target.value;
            if(e.target.id==='dua-ed-titleEn') state.editingDua.titleEn=e.target.value;
            if(e.target.id==='dua-ed-arabic') state.editingDua.arabic=e.target.value;
            if(e.target.id==='dua-ed-translit') state.editingDua.transliteration=e.target.value;
            if(e.target.id==='dua-ed-meaningBn') state.editingDua.meaningBn=e.target.value;
            if(e.target.id==='dua-ed-meaningEn') state.editingDua.meaningEn=e.target.value;
            if(e.target.id==='dua-ed-fullBn') state.editingDua.fullTextBn=e.target.value;
            if(e.target.id==='dua-ed-source') state.editingDua.source=e.target.value;
            if(e.target.id==='dua-ed-occasion') state.editingDua.occasion=e.target.value;
        }
        if(!state.editingPost) return;
        if(e.target.id==='blog-editor-titleBn') state.editingPost.titleBn=e.target.value;
        if(e.target.id==='blog-editor-titleEn') state.editingPost.titleEn=e.target.value;
        if(e.target.id==='blog-editor-category') state.editingPost.category=e.target.value;
        if(e.target.id==='blog-editor-readTime') state.editingPost.readTime=e.target.value;
        if(e.target.id==='blog-editor-excerpt') state.editingPost.excerpt=e.target.value;
        if(e.target.id==='blog-editor-contentBn') state.editingPost.contentBn=e.target.value;
        if(e.target.id==='blog-editor-contentEn') state.editingPost.contentEn=e.target.value;
    });
    document.addEventListener('submit', e => {
        if(e.target.id==='contact-form') submitContactForm(e);
        if(e.target.id==='admin-login-form'){
            e.preventDefault();
            const pw=document.getElementById('admin-pw-input');
            if(pw) tryAdminLogin(pw.value);
        }
    });
    document.addEventListener('keydown', e => {
        if(e.target.id==='admin-pw-input'&&e.key==='Enter'){
            e.preventDefault(); tryAdminLogin(e.target.value);
        }
        if(e.key==='Escape'){
            if(state.menuOpen) toggleMenu();
            else if(state.showAdminLogin){state.showAdminLogin=false;state.adminLoginError='';render();}
            // Admin content-editor modals — same Escape-to-close behavior as
            // the menu/login above, just covering the seven editor modals
            // (blog/dua/ziyarat/amal editors close via their own handlers
            // already; these six use the showXEditor flag pattern).
            else if(state.showQuizEditor){state.showQuizEditor=false;state.editingQuizQuestion=null;render();}
            else if(state.showKnowledgeEditor){state.showKnowledgeEditor=false;state.editingKnowledgeItem=null;render();}
            else if(state.showHadithEditor){state.showHadithEditor=false;state.editingHadith=null;render();}
            else if(state.showAyahEditor){state.showAyahEditor=false;state.editingAyah=null;render();}
            else if(state.showMuharramEditor){state.showMuharramEditor=false;state.editingMuharramEvent=null;render();}
            else if(state.showShiaDayEditor){state.showShiaDayEditor=false;state.editingShiaDay=null;render();}
            else if(state.showDuaEditor && typeof closeDuaEditor==='function'){closeDuaEditor();}
            else if(state.showBlogEditor && typeof closeBlogEditor==='function'){closeBlogEditor();}
        }
        // Quiz keyboard shortcuts — only while actually playing, and only when
        // focus isn't in a text field (so this never interferes with typing,
        // e.g. in the admin quiz editor's inputs).
        if (state.currentPage === 'quiz' && state.quizStage === 'playing') {
            const tag = e.target && e.target.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
            const optMap = {'1':0,'2':1,'3':2,'4':3,'a':0,'b':1,'c':2,'d':3,'A':0,'B':1,'C':2,'D':3};
            if (state.quizAnswered === null && optMap.hasOwnProperty(e.key)) {
                e.preventDefault(); quizAnswer(optMap[e.key]);
            } else if (state.quizAnswered !== null && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault(); quizNext();
            }
        }
    });
}


// ============================================================================
// RENDER HELPERS — Hijri Banner & Daily Ayah (avoid nested backticks)
// ============================================================================
// ============================================================================
// v107 — HIJRI DATE STRIP (V2) + MOON-SIGHTING ADJUSTMENT ROW
// ----------------------------------------------------------------------------
// (The old renderHijriBanner() was removed in v119; this V2 strip replaced it.)
// V2: one primary Hijri date (large) + one small secondary line
// (Gregorian · Bangla). All three dates use the SAME numeral language as the
// UI language: bn -> Bengali digits + Bengali month names, en -> Latin digits
// + English month names.
// ============================================================================
const _hbGregMonthsEn = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const _hbGregMonthsBn = ['জানুয়ারি','ফেব্রুয়ারি','মার্চ','এপ্রিল','মে','জুন','জুলাই','আগস্ট','সেপ্টেম্বর','অক্টোবর','নভেম্বর','ডিসেম্বর'];
const _hbBanglaMonthsEn = ['Boishakh','Joishtho','Asharh','Shrabon','Bhadro','Ashwin','Kartik','Ogrohayon','Poush','Magh','Falgun','Choitro'];

function renderHijriBannerV2(d, l) {
    const bn = l === 'bn';
    const h = approxHijriNow();
    const g = new Date();
    const bd = getBanglaDateFull(g);
    const ev = hijriEvents[h.month + '-' + h.day];
    const num = n => bn ? toBengaliDigits(n) : String(n);

    const hijriStr = bn
        ? num(h.day) + ' ' + hijriMonthsBn[h.month-1] + ' ' + num(h.year) + ' হিজরি'
        : h.day + ' ' + hijriMonthsEn[h.month-1] + ' ' + h.year + ' AH';
    const gregStr = num(g.getDate()) + ' ' + (bn ? _hbGregMonthsBn : _hbGregMonthsEn)[g.getMonth()] + ' ' + num(g.getFullYear());
    const banglaStr = bn
        ? bd.strFull
        : bd.day + ' ' + _hbBanglaMonthsEn[bd.month] + ' ' + bd.year + ' BS';

    const mainColor = d ? '#fcd34d' : '#92400e';
    const subColor  = d ? '#a7f3d0' : '#065f46';
    const sepColor  = d ? 'rgba(167,243,208,.45)' : 'rgba(6,95,70,.4)';

    const evHtml = ev
        ? '<div class="event-banner flex items-center gap-2 px-4 py-2 rounded-2xl text-sm font-bold" style="background:linear-gradient(135deg,rgba(180,83,9,.15),rgba(5,150,105,.1));border:1px solid rgba(180,83,9,.3);color:' + (d?'#fcd34d':'#92400e') + '">✨ ' + (bn?ev.bn:ev.en) + ' <span style="opacity:.7">' + (bn?'আজকে':'today') + '</span></div>'
        : '';
    const nextHtml = renderNextEventRow(getNextHijriEvent(), d, l, 'hb-next'); // v110

    return '<div class="flex flex-wrap items-center justify-between gap-3 mb-6 px-1 hmx-hb">'
        + '<div class="hb-strip' + (nextHtml ? ' hb-strip--wide' : '') + '" role="group" aria-label="' + (bn ? 'আজকের তারিখ' : "Today's date") + '">'
        +   '<div class="hb-main" style="color:' + mainColor + '"><span aria-hidden="true">🌙</span> ' + hijriStr + '</div>'
        +   '<div class="hb-sub" style="color:' + subColor + '">'
        +     '<span>📅 ' + gregStr + '</span>'
        +     '<span class="hb-sep" style="color:' + sepColor + '" aria-hidden="true">·</span>'
        +     '<span>🗓️ ' + banglaStr + '</span>'
        +   '</div>'
        +   nextHtml
        + '</div>'
        + evHtml
        + '</div>';
}

// ============================================================================
// v110 — NEXT-EVENT COUNTDOWN (home strip + calendar month list)
// ============================================================================
// First event strictly after today's (offset-aware) Hijri date. Days are counted
// between two hijriToGregorian() results, so the ±1 adjustment shifts both sides
// consistently. Returns null if nothing within 13 months.
function getNextHijriEvent() {
    const h = approxHijriNow();
    const base = hijriToGregorian(h.day, h.month, h.year);
    for (let off = 0; off <= 12; off++) {
        let m = h.month + off, y = h.year;
        while (m > 12) { m -= 12; y++; }
        const mDays = getHijriMonthDays(m, y);
        let best = null;
        for (const k in hijriEvents) {
            const parts = k.split('-');
            const km = parseInt(parts[0], 10), kd = parseInt(parts[1], 10);
            if (km !== m || kd > mDays) continue;
            if (off === 0 && kd <= h.day) continue;
            const g = hijriToGregorian(kd, m, y);
            const daysAway = Math.round((g - base) / 86400000);
            if (daysAway > 0 && (!best || daysAway < best.daysAway)) best = { ev: hijriEvents[k], day: kd, month: m, year: y, greg: g, daysAway: daysAway };
        }
        if (best) return best;
    }
    return null;
}
// Event title without the trailing " — details" part and without emoji
function hijriEventShortName(ev, l) {
    let t = String(l === 'bn' ? ev.bn : ev.en).split(' — ')[0];
    t = t.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\uFE0F\u200D]/gu, '').replace(/\s+/g, ' ').trim();
    return t;
}
// Dot colour (same mapping as the calendar cells) + pill tint per event type
function hijriEventTone(type, d) {
    const dot = type === 'ashura' ? '#dc2626' : type === 'martyrdom' ? '#f87171' : (type === 'birth' || type === 'eid') ? '#059669' : '#f59e0b';
    if (type === 'ashura' || type === 'martyrdom') return { dot: dot, bg: 'rgba(220,38,38,.12)', fg: d ? '#fca5a5' : '#b91c1c' };
    if (type === 'birth' || type === 'eid')        return { dot: dot, bg: 'rgba(5,150,105,.14)', fg: d ? '#6ee7b7' : '#065f46' };
    return { dot: dot, bg: 'rgba(245,158,11,.16)', fg: d ? '#fcd34d' : '#92400e' };
}
function hijriDaysAwayLabel(n, l) {
    if (l === 'bn') return n === 1 ? 'আগামীকাল' : 'আর ' + toBengaliDigits(n) + ' দিন';
    return n === 1 ? 'Tomorrow' : 'In ' + n + ' days';
}
// Tap target: open the calendar on that event's month with the day selected
function calOpenEvent(param) {
    const p = String(param).split('-').map(Number);
    if (p.length !== 3 || p.some(isNaN)) return;
    calState.hijriMonth = p[0]; calState.hijriYear = p[1];
    calState.selDay = p[2]; calState.selMonth = p[0]; calState.selYear = p[1];
    calState.lastNavDir = null;
    if (state.currentPage === 'calendar') render(); else changePage('calendar');
}
// The tappable "next event" row (used on the home strip and as the calendar's empty-month hint)
function renderNextEventRow(nx, d, l, cls) {
    if (!nx) return '';
    const bn = l === 'bn';
    const num = n => bn ? toBengaliDigits(n) : String(n);
    const tone = hijriEventTone(nx.ev.type, d);
    const mName = bn ? hijriMonthsBn[nx.month - 1] : hijriMonthsEn[nx.month - 1];
    const gMon = (bn ? _hbGregMonthsBn : _hbGregMonthsEn)[nx.greg.getMonth()];
    const name = hijriEventShortName(nx.ev, l);
    const when = hijriDaysAwayLabel(nx.daysAway, l);
    const mutedC = d ? '#9ca3af' : '#64748b';
    const nameC = d ? '#f3f4f6' : '#111827';
    const subC = d ? '#cbd5e1' : '#475569';
    return '<div class="' + cls + '" role="button" tabindex="0" data-action="openCalEvent" data-param="' + nx.month + '-' + nx.year + '-' + nx.day + '"'
        + ' onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();this.click();}"'
        + ' aria-label="' + sanitize((bn ? 'পরবর্তী ঘটনা: ' : 'Next event: ') + name + ', ' + when) + '">'
        + '<span aria-hidden="true" style="font-size:20px">⏳</span>'
        + '<div class="hb-next-t">'
        +   '<div style="font-size:12px;font-weight:600;color:' + mutedC + '">' + (bn ? 'পরবর্তী ঘটনা' : 'Next event') + '</div>'
        +   '<div style="font-size:14px;font-weight:700;line-height:1.35;color:' + nameC + '">' + sanitize(name) + '</div>'
        +   '<div style="font-size:12px;font-weight:600;color:' + subC + '">' + num(nx.day) + ' ' + mName + ' · ' + num(nx.greg.getDate()) + ' ' + gMon + '</div>'
        + '</div>'
        + '<span class="hb-next-pill" style="background:' + tone.bg + ';color:' + tone.fg + '">' + when + '</span>'
        + '<span aria-hidden="true" style="font-size:18px;color:' + mutedC + '">›</span>'
        + '</div>';
}

// ±1 day moon-sighting adjustment row. Same action (setHijriOffset) and same
// localStorage key (ahlbayt_hijri_offset) as before — only its location moved:
// variant 'menu'   -> mobile menu drawer (theme-aware)
// variant 'footer' -> desktop footer (the drawer is md:hidden, so desktop
//                     needs its own entry point; footer is always dark)
function renderHijriAdjustRow(variant, d, l) {
    const bn = l === 'bn';
    let off = 0;
    try { off = parseInt(localStorage.getItem('ahlbayt_hijri_offset'), 10) || 0; } catch (e) {}
    if (off < -1 || off > 1) off = 0;
    const footer = variant === 'footer';
    const dark = footer ? true : d;
    const vars = '--hj-fg:' + (dark ? '#e5e7eb' : '#334155')
        + ';--hj-mute:' + (dark ? 'rgba(255,255,255,.62)' : '#475569')
        + ';--hj-bd:' + (dark ? 'rgba(255,255,255,.22)' : '#cbd5e1')
        + ';--hj-bg:' + (dark ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.05)');
    const opts = [[-1, bn ? '−১ দিন' : '−1 day'], [0, bn ? 'স্বাভাবিক' : 'Default'], [1, bn ? '+১ দিন' : '+1 day']];
    return '<div class="hj-adj hj-adj--' + variant + (footer ? ' hidden md:flex' : '') + '" role="group" aria-label="' + (bn ? 'হিজরি তারিখ সমন্বয়' : 'Hijri date adjustment') + '" style="' + vars + '">'
        + '<span class="hj-adj-label">🌙 ' + (bn ? 'চাঁদ দেখার সমন্বয়' : 'Moon-sighting adjustment') + '</span>'
        + '<div class="hj-adj-pills">'
        + opts.map(([v, lb]) => '<button type="button" class="hj-adj-btn" data-action="setHijriOffset" data-param="' + v + '" aria-pressed="' + (off === v ? 'true' : 'false') + '">' + lb + '</button>').join('')
        + '</div></div>';
}

// ============================================================================
// ARABIC TEXT-TO-SPEECH ENGINE
// ============================================================================
const tts = {
    _speaking: false,
    _utterance: null,

    speak(text, lang='ar-SA', onEnd=null) {
        if (!('speechSynthesis' in window)) {
            showToast(state.language==='bn'?'❌ আপনার ব্রাউজারে TTS সাপোর্ট নেই':'❌ TTS not supported', 'error');
            return;
        }
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(text);
        utt.lang = lang;
        utt.rate = 0.82;
        utt.pitch = 1;
        utt.volume = 1;
        // Try to pick an Arabic voice
        const voices = window.speechSynthesis.getVoices();
        const arabicVoice = voices.find(v => v.lang.startsWith('ar'));
        if (arabicVoice) utt.voice = arabicVoice;
        utt.onstart = () => { tts._speaking = true; tts._updateBtn(true); };
        utt.onend = () => { tts._speaking = false; tts._updateBtn(false); if (onEnd) onEnd(); };
        utt.onerror = () => { tts._speaking = false; tts._updateBtn(false); };
        this._utterance = utt;
        window.speechSynthesis.speak(utt);
    },

    stop() {
        window.speechSynthesis.cancel();
        tts._speaking = false;
        tts._updateBtn(false);
    },

    toggle(text, lang='ar-SA') {
        if (tts._speaking) { tts.stop(); }
        else { tts.speak(text, lang); }
    },

    _updateBtn(playing) {
        document.querySelectorAll('.tts-play-btn').forEach(btn => {
            const icon = btn.querySelector('.tts-icon');
            if (icon) icon.textContent = playing ? '⏹' : '▶';
            btn.title = playing
                ? (state.language==='bn'?'থামান':'Stop')
                : (state.language==='bn'?'আরবি শুনুন':'Play Arabic');
        });
    }
};

// Voices load asynchronously in some browsers
if ('speechSynthesis' in window) {
    window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
}

function renderTTSBtn(arabicText, d) {
    if (!arabicText) return '';
    const escaped = arabicText.replace(/'/g, "\\'").replace(/"/g, '&quot;');
    return `<button class="tts-play-btn" onclick="tts.toggle('${escaped}')"
        title="${state.language==='bn'?'আরবি শুনুন':'Play Arabic'}"
        style="display:inline-flex;align-items:center;gap:5px;font-size:.7rem;font-weight:600;
               padding:4px 10px;border-radius:20px;border:1px solid ${d?'rgba(201,162,39,.3)':'rgba(180,83,9,.25)'};
               background:${d?'rgba(201,162,39,.08)':'rgba(180,83,9,.06)'};
               color:${d?'#fcd34d':'#92400e'};cursor:pointer;transition:color .2s, background .2s, border-color .2s, box-shadow .2s, transform .2s, opacity .2s">
        <span class="tts-icon">▶</span>
        <span>${state.language==='bn'?'শুনুন':'Listen'}</span>
    </button>`;
}

function renderDailyAyahInner(d, l) {
    const ay = getDailyAyah();
    if (!ay) return '';
    const arabic = ay.arabic || '';
    const meaning = l==='bn' ? (ay.meaningBn||ay.meaningEn||'') : (ay.meaningEn||ay.meaningBn||'');
    const ref = l==='bn' ? (ay.ref||ay.refEn||'') : (ay.refEn||ay.ref||'');
    return '<div class="' + (d?'bg-black/20':'bg-white/70') + ' rounded-2xl p-4 mb-3">'
        + '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-bottom:6px">'
        + '<p class="arabic-text arabic-reveal text-center flex-1 mb-0" dir="rtl" style="font-size:1.4rem;line-height:2;color:' + (d?'#c9a227':'#92400e') + '">' + arabic + '</p>'
        + (arabic ? renderTTSBtn(arabic, d) : '')
        + '</div>'
        + '<p class="text-xs text-center ' + (d?'text-gray-300':'text-gray-700') + ' leading-relaxed italic">' + meaning + '</p>'
        + '</div>'
        + (ref ? '<p class="text-xs font-bold text-center" style="color:' + (d?'#6ee7b7':'#059669') + '">' + ref + '</p>' : '');
}

// ============================================================================
// READING PROGRESS BAR
// ============================================================================
function initReadingProgress() {
    const bar = document.getElementById('reading-progress');
    if (!bar) return;
    let _irtTicking = false;
    let _irtDocH = document.documentElement.scrollHeight - window.innerHeight;
    const updateDocH = () => {
        _irtDocH = document.documentElement.scrollHeight - window.innerHeight;
    };
    // Same guard pattern as the scroll listener below (store the handler on
    // window, remove the previous one before adding a new one) — without
    // this, every render() -> initReadingProgress() call (i.e. every
    // navigation) added another anonymous resize listener that was never
    // removed, accumulating for the life of the session.
    window.removeEventListener('resize', window._readingProgressResizeFn);
    window._readingProgressResizeFn = updateDocH;
    window.addEventListener('resize', updateDocH, {passive:true});
    const updateProgress = () => {
        if (!_irtTicking) {
            requestAnimationFrame(() => {
                const pct = _irtDocH > 0 ? Math.min(100, (window.scrollY / _irtDocH) * 100) : 0;
                bar.style.width = pct + '%';
                _irtTicking = false;
            });
            _irtTicking = true;
        }
    };
    window.removeEventListener('scroll', window._readingProgressFn);
    window._readingProgressFn = updateProgress;
    window.addEventListener('scroll', updateProgress, { passive: true });
    updateProgress();
}

// ============================================================================
// CURRENT HIJRI DATE DISPLAY
// ============================================================================
// ============================================================================
// NEXT PRAYER COUNTDOWN (home page banner)
// ============================================================================
function getNextPrayerInfo() {
    const keys = ['fajr','dhuhr','asr','maghrib','isha'];
    const prayerNamesBn = {fajr:'ফজর',dhuhr:'যোহর',asr:'আসর',maghrib:'মাগরিব',isha:'ইশা'};
    const prayerNamesEn = {fajr:'Fajr',dhuhr:'Dhuhr',asr:'Asr',maghrib:'Maghrib',isha:'Isha'};
    const now = new Date();

    // Parse prayer time to today's Date object
    function parsePrayer(k, addDay) {
        try {
            const [t, ap] = state.prayerTimes[k].split(' ');
            let [h, m] = t.split(':').map(Number);
            if (ap === 'PM' && h !== 12) h += 12;
            if (ap === 'AM' && h === 12) h = 0;
            const tgt = new Date(now);
            tgt.setHours(h, m, 0, 0);
            if (addDay) tgt.setDate(tgt.getDate() + 1);
            return tgt;
        } catch(e) { return null; }
    }

    // Find next upcoming prayer today
    let nextKey = null, minDiff = Infinity;
    for (const k of keys) {
        const tgt = parsePrayer(k, false);
        if (!tgt) continue;
        const diff = tgt - now;
        if (diff > 0 && diff < minDiff) { minDiff = diff; nextKey = k; }
    }

    // If all prayers passed today, use tomorrow's Fajr
    if (!nextKey) {
        const tgt = parsePrayer('fajr', true);
        if (tgt) { nextKey = 'fajr'; minDiff = tgt - now; }
    }

    if (!nextKey) return null;
    const hh = Math.floor(minDiff / 3600000);
    const mm = String(Math.floor((minDiff % 3600000) / 60000)).padStart(2, '0');
    const ss = String(Math.floor((minDiff % 60000) / 1000)).padStart(2, '0');
    return {
        key: nextKey,
        nameBn: prayerNamesBn[nextKey],
        nameEn: prayerNamesEn[nextKey],
        timeStr: `${hh}:${mm}:${ss}`,
        diff: minDiff
    };
}

// ============================================================================
// QIBLA DIRECTION FINDER
// ============================================================================
function findQibla(lat, lon) {
    // Kaaba coordinates
    const kaabaLat = 21.4225;
    const kaabaLon = 39.8262;
    const lat1 = lat * Math.PI / 180;
    const lat2 = kaabaLat * Math.PI / 180;
    const deltaLon = (kaabaLon - lon) * Math.PI / 180;
    const y = Math.sin(deltaLon) * Math.cos(lat2);
    const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(deltaLon);
    const bearing = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
    return Math.round(bearing);
}

// ============================================================================
// RENDER HELPERS
// ============================================================================
function adminBtn() {
    const d=state.darkMode;
    if(state.isAdmin) return `
        <span class="admin-badge">ADMIN</span>
        <button data-action="changePage" data-param="analytics"
            class="${d?'bg-purple-900 text-purple-300':'bg-purple-100 text-purple-700'} px-3 py-1 rounded-lg text-xs font-semibold focus:outline-none"
        >📊</button>
        <button data-action="adminLogout"
            class="${d?'bg-red-900 text-red-300':'bg-red-100 text-red-700'} px-3 py-1 rounded-lg text-xs font-semibold focus:outline-none"
        >${state.language==='bn'?'লগআউট':'Logout'}</button>`;
    return `<button data-action="showAdminLogin"
        class="${d?'bg-gray-700 text-gray-300':'bg-gray-200 text-gray-600'} px-3 py-1.5 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-green-500"
        title="Admin Login"
    >🔐</button>`;
}

function renderAdminLoginModal() {
    if(!state.showAdminLogin) return '';
    const d=state.darkMode;
    const l=state.language;
    return `
    <div class="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="admin-login-title">
        <div class="${d?'bg-gray-800':'bg-white'} rounded-2xl p-8 max-w-sm w-full shadow-2xl fade-in">
            <div class="flex justify-between items-center mb-6">
                <h3 id="admin-login-title" class="text-xl font-bold">🔐 ${l==='bn'?'অ্যাডমিন লগইন':'Admin Login'}</h3>
                <button data-action="closeAdminLogin" aria-label="${l==='bn'?'বন্ধ করুন':'Close'}" class="p-1 rounded hover:bg-gray-200">✕</button>
            </div>
            <form id="admin-login-form">
                <label for="admin-pw-input" class="block mb-2 text-sm font-medium">${l==='bn'?'পাসওয়ার্ড':'Password'}</label>
                <input id="admin-pw-input" type="password" autocomplete="current-password"
                    class="${d?'bg-gray-900 border-gray-600 text-white':'bg-gray-50 border-gray-300'} border rounded-xl px-4 py-3 w-full mb-3 focus:outline-none focus:ring-2 focus:ring-green-500"
                    placeholder="${l==='bn'?'পাসওয়ার্ড দিন':'Enter password'}" autofocus />
                ${state.adminLoginError?`<p class="text-red-500 text-sm mb-3" role="alert">${sanitize(state.adminLoginError)}</p>`:''}
                <button type="submit" data-action="adminLogin"
                    class="w-full bg-green-600 text-white py-3 rounded-xl font-semibold hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500"
                >${l==='bn'?'প্রবেশ করুন':'Login'}</button>
            </form>
            <p class="text-xs text-center mt-4 ${d?'text-gray-500':'text-gray-400'}">${l==='bn'?'শুধু সাইট পরিচালকের জন্য':'For site admin only'}</p>
        </div>
    </div>`;
}

// ============================================================================
// HEADER
// ============================================================================
// ─── Theme-aware header logo ────────────────────────────────────────────────
// Dark/Light মোডের জন্য আলাদা লোগো। শুধু হেডার ব্যবহার করে — ফুটার ও স্প্ল্যাশের
// ব্যাকগ্রাউন্ড সব সময় ডার্ক, তাই ওগুলো আগের logo-mark.png-ই রেখেছে (অপরিবর্তিত)।
const THEME_LOGO_SRC = {
    light: 'assets/images/logo-mark-light.png',
    dark:  'assets/images/logo-mark-dark.png'
};
function getThemeLogoSrc(isDark) {
    return isDark ? THEME_LOGO_SRC.dark : THEME_LOGO_SRC.light;
}
// দুই মোডের ছবিই লোডের পরে idle সময়ে একবার প্রি-ফেচ — প্রথম টগলে হেডারে ফাঁকা ঝলক এড়াতে।
(function preloadThemeLogos() {
    try {
        window.addEventListener('load', function () {
            setTimeout(function () {
                [THEME_LOGO_SRC.light, THEME_LOGO_SRC.dark].forEach(function (u) {
                    var im = new Image(); im.decoding = 'async'; im.src = u;
                });
            }, 1500);
        });
    } catch (e) { /* preload is best-effort only */ }
})();

function renderHeader()
{
    const d=state.darkMode; const l=state.language;
    const mainPages=['home','blog','knowledgeCenter','dua','ahlulBaytUnified'];
    const morePages=['tasbeeh','playlists','arabic','quiz','qibla','khumsZakat','ramadan','worldMap','calendar','bookmarks','backup','about','contact'];
    const bg   = d ? 'rgba(6,20,16,.95)'      : 'rgba(255,255,255,.90)';
    const border = d ? 'rgba(52,211,153,.08)' : 'rgba(5,150,105,.10)';
    const pageIcons={home:'🏠',imams:'👑',dua:'🤲',knowledgeCenter:'📚',blog:'📝',tasbeeh:'📿',
        calendar:'📅',quiz:'🧠',qibla:'🧭',khumsZakat:'🧮',ramadan:'🌙',worldMap:'🗺️',familyTree:'🌳',ahlulBaytUnified:'👑',bookmarks:'🔖',backup:'💾',about:'ℹ️',contact:'📞',playlists:'🗂️',arabic:'🔤'};
    return `
    <header style="background:${bg};border-bottom:1.5px solid ${border};" class="sticky top-0 z-30" id="main-header">
        <div class="max-w-7xl mx-auto px-4" style="padding-top:14px;padding-bottom:14px">
            <div class="flex items-center justify-between gap-2">

                <!-- LEFT: Hamburger + Logo -->
                <div class="flex items-center gap-3">
                    <!-- Hamburger (mobile) -->
                    <button data-action="toggleMenu" aria-label="${t('menu')}"
                        aria-haspopup="true" aria-expanded="${state.menuOpen?'true':'false'}" aria-controls="mobile-menu-drawer"
                        class="md:hidden focus:outline-none transition-all hover:scale-110"
                        style="width:44px;height:44px;border-radius:12px;display:flex;align-items:center;justify-content:center;background:${d?'rgba(255,255,255,.07)':'rgba(0,0,0,.05)'}">
                        <svg width="18" height="14" viewBox="0 0 18 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                            <line x1="0" y1="1" x2="18" y2="1"/>
                            <line x1="3" y1="7" x2="18" y2="7"/>
                            <line x1="6" y1="13" x2="18" y2="13"/>
                        </svg>
                    </button>

                    <!-- Logo -->
                    <button data-action="changePage" data-param="home"
                        class="flex items-center gap-2.5 focus:outline-none group" aria-label="${t('home')}">
                        <div style="display:flex;align-items:center;flex-shrink:0;transition:transform var(--t-spring)" class="group-hover:scale-105">
                            <img src="${getThemeLogoSrc(d)}" alt="${l==='bn'?'আহলে বাইত':'Ahl al-Bayt'}" style="height:52px;width:52px;border-radius:50%;display:block" />
                        </div>
                        <div class="hidden sm:block">
                            <div class="font-bold text-sm leading-tight" style="background:linear-gradient(135deg,#059669,#b45309);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text">${l==='bn'?'আহলে বাইত':'Ahl al-Bayt'}</div>
                            <div class="text-xs leading-tight" style="color:${d?'#34d399':'#059669'};opacity:.85">${l==='bn'?'ইসলামিক জ্ঞান':'Islamic Knowledge'}</div>
                        </div>
                    </button>
                </div>

                <!-- CENTER: Desktop nav -->
                <nav class="hidden md:flex items-center gap-0.5" aria-label="${l==='bn'?'প্রধান মেনু':'Main navigation'}">
                    ${mainPages.map(page=>`
                    <button data-action="changePage" data-param="${page}"
                        ${state.currentPage===page?'aria-current="page"':''}
                        class="nav-pill px-3.5 py-2 rounded-xl text-sm focus:outline-none transition-all
                        ${state.currentPage===page
                            ?(d?'bg-emerald-900/60 text-emerald-300 font-bold':'bg-emerald-50 text-emerald-700 font-bold')
                            :(d?'text-gray-400 hover:text-white hover:bg-white/5 font-medium':'text-gray-600 hover:text-gray-900 hover:bg-gray-50 font-medium')}
                        ${state.currentPage===page?'active':''}"
                        style="${state.currentPage===page?'font-weight:700':''}"
                    >${hmxIcon(page,pageIcons[page]??'')} ${t(page)}</button>`).join('')}

                    <!-- More dropdown -->
                    <div class="relative" id="more-menu-wrap">
                        <button onclick="const dd=document.getElementById('more-dropdown');const willOpen=dd.classList.contains('hidden');dd.classList.toggle('hidden');this.setAttribute('aria-expanded',String(willOpen))"
                            class="px-3.5 py-2 rounded-xl text-sm font-medium flex items-center gap-1 focus:outline-none transition-all"
                            aria-haspopup="true" aria-expanded="false" aria-controls="more-dropdown"
                            style="color:${d?'#9ca3af':'#6b7280'}">
                            ${l==='bn'?'আরো':'More'}
                            <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M2 3.5l3 3 3-3"/></svg>
                        </button>
                        <div id="more-dropdown" class="hidden absolute right-0 top-full mt-2 w-48 rounded-2xl shadow-2xl z-50 py-2 overflow-hidden"
                            style="background:${d?'rgba(6,20,16,.97)':'rgba(255,255,255,.97)'};backdrop-filter:blur(24px);border:1px solid ${border}">
                            ${!((typeof isPWAInstalled==='function')?isPWAInstalled():false)?`
                            <button onclick="const dd=document.getElementById('more-dropdown');if(dd)dd.classList.add('hidden');if(window.triggerPWAInstall)window.triggerPWAInstall();"
                                class="flex items-center gap-2.5 w-full px-4 py-2.5 text-sm font-semibold transition-all text-left"
                                style="color:${d?'#34d399':'#059669'};background:${d?'rgba(5,150,105,.12)':'rgba(5,150,105,.08)'};border-bottom:1px solid ${border};min-height:44px"
                                aria-label="${l==='bn'?'অ্যাপ ইনস্টল করুন':'Install App'}">
                                <span style="font-size:1rem" aria-hidden="true">📲</span>
                                <span>${l==='bn'?'অ্যাপ ইনস্টল':'Install App'}</span>
                            </button>`:''}
                            ${morePages.map(page=>`
                            <button data-action="changePage" data-param="${page}"
                                ${state.currentPage===page?'aria-current="page"':''}
                                class="flex items-center gap-2.5 w-full px-4 py-2.5 text-sm transition-all
                                ${state.currentPage===page?(d?'bg-emerald-900/50 text-emerald-300 font-semibold':'bg-emerald-50 text-emerald-700 font-semibold'):(d?'text-gray-300 hover:bg-white/5':'text-gray-700 hover:bg-gray-50')}"
                            ><span style="font-size:.95rem" aria-hidden="true">${hmxIcon(page,pageIcons[page]??'📄')}</span>${t(page)}</button>`).join('')}
                        </div>
                    </div>
                </nav>

                <!-- RIGHT: Utility buttons -->
                <div class="flex items-center gap-1">
                    <!-- Search -->
                    <button data-action="changePage" data-param="searchPage" aria-label="${t('search')}"
                        class="focus:outline-none transition-all hover:scale-110"
                        style="width:36px;height:36px;border-radius:10px;display:flex;align-items:center;justify-content:center;background:${d?'rgba(255,255,255,.07)':'rgba(0,0,0,.05)'};color:${d?'#9ca3af':'#6b7280'}">
                        <svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="9" r="6"/><path d="M13.5 13.5L18 18"/></svg>
                    </button>

                    <!-- Font size +/- -->
                    <div class="hidden md:flex items-center gap-0.5 rounded-xl px-1 py-1" style="background:${d?'rgba(255,255,255,.07)':'rgba(0,0,0,.05)'}">
                        <button data-action="setFontSize" data-param="${fontSizes[Math.max(0,fontSizes.indexOf(state.fontSize)-1)]}"
                            aria-label="${l==='bn'?'হরফের আকার কমান':'Decrease font size'}"
                            class="w-6 h-6 rounded-lg flex items-center justify-center font-bold focus:outline-none hover:scale-110 transition-all"
                            style="color:${d?'#9ca3af':'#6b7280'}">−</button>
                        <span class="text-xs font-bold px-0.5 select-none" style="color:${d?'#6b7280':'#9ca3af'}" aria-hidden="true">A</span>
                        <button data-action="setFontSize" data-param="${fontSizes[Math.min(fontSizes.length-1,fontSizes.indexOf(state.fontSize)+1)]}"
                            aria-label="${l==='bn'?'হরফের আকার বাড়ান':'Increase font size'}"
                            class="w-6 h-6 rounded-lg flex items-center justify-center font-bold focus:outline-none hover:scale-110 transition-all"
                            style="color:${d?'#9ca3af':'#6b7280'}">+</button>
                    </div>

                    <!-- Admin (v104: desktop only; the login button now lives in the footer + menu drawer) -->
                    ${state.isAdmin ? `<div class="hidden md:flex items-center gap-1">${adminBtn()}</div>` : ''}

                    <!-- Language -->
                    <button data-action="toggleLanguage"
                        class="hidden md:block px-2.5 py-1.5 rounded-xl text-xs font-bold focus:outline-none hover:scale-105 transition-all"
                        style="background:${d?'rgba(255,255,255,.07)':'rgba(0,0,0,.05)'};color:${d?'#d1d5db':'#374151'}">
                        ${l==='bn'?'EN':'বাং'}
                    </button>

                    <!-- Dark mode -->
                    <button data-action="toggleDarkMode" aria-label="${l==='bn'?'থিম পরিবর্তন':'Toggle theme'}" aria-pressed="${d?'true':'false'}"
                        class="focus:outline-none hover:scale-110 transition-all"
                        style="width:36px;height:36px;border-radius:10px;display:flex;align-items:center;justify-content:center;background:${d?'rgba(251,191,36,.12)':'rgba(0,0,0,.05)'}">
                        ${d
                            ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M2 12h2M20 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>'
                            : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6b7280" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>'
                        }
                    </button>
                </div>

            </div>
        </div>
    </header>`;
}
// ============================================================================
// MOBILE MENU
// ============================================================================
function renderMobileMenu()
{
    const d=state.darkMode; const l=state.language;
    const allPages=['home','blog','dua','ahlulBaytUnified','worldMap','knowledgeCenter','calendar','tasbeeh','playlists','arabic','khumsZakat','ramadan','quiz','bookmarks','backup','about','contact','searchPage','analytics'];
    const icons={home:'🏠',blog:'📝',imams:'👑',familyTree:'🌳',ahlulBaytUnified:'👑',worldMap:'🗺️',dua:'🤲',knowledgeCenter:'📚',
        calendar:'📅',tasbeeh:'📿',khumsZakat:'🧮',ramadan:'🌙',quiz:'🧠',bookmarks:'🔖',backup:'💾',
        about:'ℹ️',contact:'📞',searchPage:'🔍',analytics:'📊',playlists:'🗂️',arabic:'🔤'};
    const border = d?'rgba(255,255,255,.06)':'rgba(0,0,0,.06)';
    return `
    <!-- Backdrop -->
    <div id="mobile-menu-backdrop"
        class="fixed inset-0 z-40 ${state.menuOpen?'show':'hidden'}"
        style="background:rgba(0,0,0,.6);backdrop-filter:blur(6px)"
        data-action="toggleMenu" aria-hidden="true"></div>

    <!-- Drawer -->
    <div id="mobile-menu-drawer" class="mobile-menu ${state.menuOpen?'open':''} fixed top-0 left-0 bottom-0 z-50 w-72 overflow-y-auto flex flex-col"
        style="background:${d?'rgba(6,18,14,.98)':'rgba(255,255,255,.98)'};backdrop-filter:blur(24px);box-shadow:12px 0 48px rgba(0,0,0,.25);border-right:1px solid ${border}">

        <!-- Header -->
        <div class="flex items-center justify-between p-5" style="border-bottom:1px solid ${border};flex-shrink:0">
            <div class="flex items-center gap-3">
                <div style="width:38px;height:38px;border-radius:50%;background:linear-gradient(135deg,#059669,#065f46);display:flex;align-items:center;justify-content:center;box-shadow:0 4px 14px rgba(5,150,105,.4)">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <path d="M12 3C8 3 4.5 6.5 4.5 11C4.5 15.5 8 19 12 19C10 16.5 9 14 9 11C9 7.5 10.5 4.5 14 3.5C13.4 3.2 12.7 3 12 3Z" fill="#fbbf24"/>
                        <circle cx="16" cy="6" r="1.8" fill="white" opacity=".9"/>
                    </svg>
                </div>
                <div>
                    <div class="font-bold text-sm" style="background:linear-gradient(135deg,#059669,#b45309);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text">${l==='bn'?'আহলে বাইত':'Ahl al-Bayt'}</div>
                    <div class="text-xs" style="color:${d?'#34d399':'#059669'};opacity:.8">${l==='bn'?'ইসলামিক জ্ঞান':'Islamic Knowledge'}</div>
                </div>
            </div>
            <button data-action="toggleMenu" aria-label="${l==='bn'?'বন্ধ করুন':'Close menu'}"
                style="width:34px;height:34px;border-radius:10px;display:flex;align-items:center;justify-content:center;background:${d?'rgba(255,255,255,.08)':'rgba(0,0,0,.06)'};color:${d?'#9ca3af':'#6b7280'}"
                class="hover:scale-110 transition-all focus:outline-none">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true">
                    <path d="M1 1l12 12M13 1L1 13"/>
                </svg>
            </button>
        </div>

        <!-- Nav items -->
        <nav class="p-3 flex-1 space-y-1" style="overflow-y:auto" aria-label="${l==='bn'?'মেনু নেভিগেশন':'Menu navigation'}">
            ${!((typeof isPWAInstalled==='function')?isPWAInstalled():false)?`
            <div class="pb-1.5">
                <button onclick="const m=document.getElementById('mobile-menu-drawer');if(m)m.classList.remove('open');const b=document.getElementById('mobile-menu-backdrop');if(b)b.classList.add('hidden');state.menuOpen=false;if(window.triggerPWAInstall)window.triggerPWAInstall();"
                    class="flex items-center gap-3 w-full px-3.5 py-3 rounded-2xl text-sm font-bold transition-all focus:outline-none text-left shadow-sm active:scale-95"
                    style="min-height:48px;background:linear-gradient(135deg,#059669,#047857);color:#ffffff;box-shadow:0 4px 14px rgba(5,150,105,.35);border:1.5px solid rgba(52,211,153,.35)">
                    <span style="width:32px;height:32px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:1.1rem;flex-shrink:0;background:rgba(255,255,255,.2)" aria-hidden="true">📲</span>
                    <span class="flex-1">${l==='bn'?'অ্যাপ ইনস্টল করুন':'Install App'}</span>
                    <span class="text-xs px-2 py-0.5 rounded-full" style="background:rgba(255,255,255,.22);font-weight:600">${l==='bn'?'অফলাইন':'Offline'}</span>
                </button>
            </div>`:''}
            ${allPages.map(page=>{
                const active = state.currentPage===page;
                return `
                <button data-action="changePage" data-param="${page}" ${active?'aria-current="page"':''}
                    class="flex items-center gap-3 w-full px-3.5 py-2.5 rounded-2xl text-sm transition-all focus:outline-none text-left"
                    style="${active
                        ? 'background:linear-gradient(135deg,rgba(5,150,105,.18),rgba(5,150,105,.08));color:#059669;border:1.5px solid rgba(5,150,105,.22);font-weight:700'
                        : 'border:1.5px solid transparent;color:'+(d?'#d1d5db':'#374151')+';font-weight:500'}">
                    <span style="width:32px;height:32px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:1rem;flex-shrink:0;${active?'background:rgba(5,150,105,.16)':'background:'+(d?'rgba(255,255,255,.06)':'rgba(0,0,0,.05)')}" aria-hidden="true">
                        ${hmxIcon(page,icons[page]||'📄')}
                    </span>
                    <span class="flex-1">${t(page)}</span>
                    ${active?'<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="#059669" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M2 6h8M6 2l4 4-4 4"/></svg>':''}
                </button>`;
            }).join('')}
        </nav>

        <!-- Footer controls -->
        <div class="p-4" style="border-top:1px solid ${border};flex-shrink:0">
            <!-- v104: font size (moved out of the mobile header) -->
            <div class="flex items-center justify-between mb-2 rounded-2xl px-3" style="background:${d?'rgba(255,255,255,.06)':'rgba(0,0,0,.05)'};min-height:48px">
                <span class="text-sm font-semibold" style="color:${d?'#d1d5db':'#374151'}">${l==='bn'?'হরফের আকার':'Text size'}</span>
                <div class="flex items-center gap-1">
                    <button data-action="setFontSize" data-param="${fontSizes[Math.max(0,fontSizes.indexOf(state.fontSize)-1)]}"
                        aria-label="${l==='bn'?'হরফের আকার কমান':'Decrease font size'}"
                        class="menu-fs-btn" style="width:44px;height:44px;border-radius:12px;font-weight:700;font-size:15px;color:${d?'#d1d5db':'#374151'}">A−</button>
                    <button data-action="setFontSize" data-param="${fontSizes[Math.min(fontSizes.length-1,fontSizes.indexOf(state.fontSize)+1)]}"
                        aria-label="${l==='bn'?'হরফের আকার বাড়ান':'Increase font size'}"
                        class="menu-fs-btn" style="width:44px;height:44px;border-radius:12px;font-weight:700;font-size:19px;color:${d?'#d1d5db':'#374151'}">A+</button>
                </div>
            </div>
            <!-- v107: Hijri ±1 day adjustment (moved here from the calendar page) -->
            ${renderHijriAdjustRow('menu', d, l)}
            <div class="grid grid-cols-2 gap-2">
                <button data-action="toggleDarkMode"
                    class="py-3 rounded-2xl text-sm font-bold hover:scale-[1.02] transition-all flex items-center justify-center gap-2"
                    style="background:${d?'rgba(251,191,36,.12)':'rgba(0,0,0,.05)'};color:${d?'#fbbf24':'#6b7280'}">
                    ${d
                        ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M2 12h2M20 12h2"/></svg> Light'
                        : '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg> Dark'
                    }
                </button>
                <button data-action="toggleLanguage"
                    class="py-3 rounded-2xl text-sm font-bold hover:scale-[1.02] transition-all flex items-center justify-center gap-2"
                    style="background:${d?'rgba(5,150,105,.12)':'rgba(5,150,105,.08)'};color:${d?'#34d399':'#059669'}">
                    🌐 ${l==='bn'?'English':'বাংলা'}
                </button>
            </div>
            <div class="flex items-center justify-center gap-2 mt-3">${state.isAdmin ? adminBtn() : `<button data-action="showAdminLogin" class="text-xs font-semibold px-3 py-2 rounded-xl" style="min-height:40px;color:${d?'#6b7280':'#9ca3af'}">🔐 ${l==='bn'?'অ্যাডমিন':'Admin'}</button>`}</div>
        </div>
    </div>`;
}
// ============================================================================
// FOOTER
// ============================================================================
function renderFooter()
{
    const l=state.language;
    const socialLinks=[
        ['https://www.facebook.com/profile.php?id=100090495041094','#1877f2',l==='bn'?'ফেসবুক':'Facebook','<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>'],
        ['https://www.instagram.com/ahl.al.bayt.a.s/','#e1306c',l==='bn'?'ইনস্টাগ্রাম':'Instagram','<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>'],
        ['https://www.youtube.com/@Ahl_al-Bayt_a.s','#ff0000',l==='bn'?'ইউটিউব':'YouTube','<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M23.495 6.205a3.007 3.007 0 00-2.088-2.088c-1.87-.501-9.396-.501-9.396-.501s-7.507-.01-9.396.501A3.007 3.007 0 00.527 6.205a31.247 31.247 0 00-.522 5.805 31.247 31.247 0 00.522 5.783 3.007 3.007 0 002.088 2.088c1.868.502 9.396.502 9.396.502s7.506 0 9.396-.502a3.007 3.007 0 002.088-2.088 31.247 31.247 0 00.5-5.783 31.247 31.247 0 00-.5-5.805zM9.609 15.601V8.408l6.264 3.602z"/></svg>'],
        ['https://x.com/Ahl_al_Bayt_a_s','#e7e9ea','X / Twitter','<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.737-8.835L1.254 2.25H8.08l4.253 5.622 5.911-5.622zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>'],
    ];
    const quickLinks=['home','blog','imams','dua','knowledgeCenter','tasbeeh','quiz','asmaul','qibla','khumsZakat','backup','contact'];
    return `
    <footer class="footer-luxury mt-16" style="position:relative;overflow:hidden">

        <!-- Geo pattern overlay -->
        <div style="position:absolute;inset:0;pointer-events:none;opacity:.06;background-image:repeating-linear-gradient(60deg,transparent,transparent 38px,rgba(5,150,105,1) 38px,rgba(5,150,105,1) 39px),repeating-linear-gradient(-60deg,transparent,transparent 38px,rgba(180,83,9,.8) 38px,rgba(180,83,9,.8) 39px)"></div>

        <!-- Gold shimmer top border -->
        <div style="height:2px;background:linear-gradient(90deg,transparent,#059669,#c9a227,#059669,transparent);background-size:200% 100%;animation:goldShimmer 3s linear infinite"></div>

        <!-- Mosque silhouette -->
        <div style="width:100%;overflow:hidden;line-height:0;opacity:.22;margin-bottom:-2px" aria-hidden="true">
            <svg viewBox="0 0 1200 130" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:110px">
                <rect x="150" y="118" width="900" height="12" rx="2" fill="#065f46" opacity=".8"/>
                <rect x="430" y="110" width="340" height="8" rx="2" fill="#059669" opacity=".6"/>
                <rect x="460" y="104" width="280" height="6" rx="2" fill="#059669" opacity=".5"/>
                <rect x="320" y="60" width="560" height="58" fill="#047857" opacity=".7"/>
                <path d="M380 118 L380 80 Q395 65 410 80 L410 118Z" fill="#022c22" opacity=".6"/>
                <path d="M450 118 L450 80 Q465 65 480 80 L480 118Z" fill="#022c22" opacity=".6"/>
                <path d="M720 118 L720 80 Q735 65 750 80 L750 118Z" fill="#022c22" opacity=".6"/>
                <path d="M790 118 L790 80 Q805 65 820 80 L820 118Z" fill="#022c22" opacity=".6"/>
                <path d="M540 118 L540 70 Q600 42 660 70 L660 118Z" fill="#022c22" opacity=".7"/>
                <path d="M510 60 Q600 5 690 60Z" fill="#059669" opacity=".95"/>
                <rect x="594" y="5" width="12" height="18" rx="3" fill="#c9a227" opacity=".95"/>
                <circle cx="600" cy="4" r="5.5" fill="#c9a227"/>
                <path d="M350 60 Q410 28 470 60Z" fill="#047857" opacity=".8"/>
                <rect x="407" y="28" width="7" height="12" rx="2" fill="#b45309" opacity=".9"/>
                <path d="M730 60 Q790 28 850 60Z" fill="#047857" opacity=".8"/>
                <rect x="787" y="28" width="7" height="12" rx="2" fill="#b45309" opacity=".9"/>
                <rect x="218" y="20" width="24" height="98" rx="3" fill="#065f46" opacity=".9"/>
                <rect x="215" y="52" width="30" height="5" rx="2" fill="#34d399" opacity=".5"/>
                <rect x="215" y="72" width="30" height="5" rx="2" fill="#34d399" opacity=".5"/>
                <path d="M218 20 Q230 2 242 20Z" fill="#c9a227"/>
                <circle cx="230" cy="1" r="4.5" fill="#c9a227"/>
                <rect x="300" y="38" width="18" height="80" rx="2" fill="#059669" opacity=".75"/>
                <path d="M300 38 Q309 20 318 38Z" fill="#b45309" opacity=".9"/>
                <rect x="882" y="38" width="18" height="80" rx="2" fill="#059669" opacity=".75"/>
                <path d="M882 38 Q891 20 900 38Z" fill="#b45309" opacity=".9"/>
                <rect x="958" y="20" width="24" height="98" rx="3" fill="#065f46" opacity=".9"/>
                <rect x="955" y="52" width="30" height="5" rx="2" fill="#34d399" opacity=".5"/>
                <rect x="955" y="72" width="30" height="5" rx="2" fill="#34d399" opacity=".5"/>
                <path d="M958 20 Q970 2 982 20Z" fill="#c9a227"/>
                <circle cx="970" cy="1" r="4.5" fill="#c9a227"/>
                <circle cx="120" cy="38" r="2.5" fill="#fcd34d" opacity=".8"/>
                <circle cx="1080" cy="30" r="2" fill="#fcd34d" opacity=".8"/>
                <circle cx="600" cy="48" r="1.5" fill="#fef3c7" opacity=".7"/>
                <circle cx="300" cy="20" r="1.5" fill="#fcd34d" opacity=".6"/>
                <circle cx="900" cy="15" r="2" fill="#fcd34d" opacity=".6"/>
            </svg>
        </div>

        <!-- Islamic geometric divider -->
        <div style="width:100%;height:24px;overflow:hidden;opacity:.18" aria-hidden="true">
            <svg width="100%" height="24" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
                <defs><pattern id="fp2" x="0" y="0" width="48" height="24" patternUnits="userSpaceOnUse">
                    <path d="M0 12 L12 0 L24 12 L36 0 L48 12 L36 24 L24 12 L12 24Z" fill="none" stroke="#B45309" stroke-width="1"/>
                    <circle cx="24" cy="12" r="2.5" fill="#059669" opacity=".9"/>
                </pattern></defs>
                <rect width="100%" height="24" fill="url(#fp2)"/>
            </svg>
        </div>

        <!-- Main content -->
        <div class="max-w-7xl mx-auto px-4 pt-10 pb-8" style="position:relative;z-index:10">
            <div class="grid md:grid-cols-3 gap-10">

                <!-- Brand column -->
                <div>
                    <div class="flex items-center gap-3 mb-5">
                        <div style="display:flex;align-items:center;flex-shrink:0">
                            <img src="assets/images/logo-mark.png" alt="${l==='bn'?'আহলে বাইত (আ.)':'Ahl al-Bayt (a.s)'}" loading="lazy" class="lazy-fade" style="height:46px;width:46px;border-radius:50%;display:block;box-shadow:0 4px 18px rgba(0,0,0,.25)" />
                        </div>
                        <div>
                            <h2 class="font-bold text-lg text-white leading-tight">${l==='bn'?'আহলে বাইত (আ.)':'Ahl al-Bayt (a.s)'}</h2>
                            <p class="text-xs" style="color:rgba(52,211,153,.7)">${l==='bn'?'ইসলামিক জ্ঞান কেন্দ্র':'Islamic Knowledge Center'}</p>
                        </div>
                    </div>
                    <p class="text-sm leading-relaxed mb-5" style="color:rgba(255,255,255,.52)">
                        ${l==='bn'
                            ?'কুরআন, হাদিস ও আহলে বাইত (আ.)-এর শিক্ষায় আলোকিত হওয়ার জন্য আপনার বিশ্বস্ত উৎস।'
                            :"Your trusted source for enlightenment through Quran, Hadith & Ahl al-Bayt's (AS) teachings."}
                    </p>
                    <!-- Social links -->
                    <div class="flex gap-2 flex-wrap">
                        ${socialLinks.map(([href,color,label,svg])=>`
                        <a href="${href}" target="_blank" rel="noopener noreferrer" title="${label}" aria-label="${label}"
                            style="width:40px;height:40px;border-radius:12px;background:${color}20;border:1px solid ${color}35;
                            display:flex;align-items:center;justify-content:center;color:${color};
                            transition:transform var(--t-spring),box-shadow var(--t-base)"
                            onmouseover="this.style.transform='scale(1.18) translateY(-3px)';this.style.boxShadow='0 8px 20px ${color}45'"
                            onmouseout="this.style.transform='';this.style.boxShadow=''">
                            <span aria-hidden="true">${svg}</span>
                        </a>`).join('')}
                    </div>
                </div>

                <!-- Quick links -->
                <div>
                    <h3 class="font-bold text-white mb-4 flex items-center gap-2">
                        <span style="width:20px;height:2px;background:linear-gradient(90deg,#059669,#c9a227);border-radius:2px" aria-hidden="true"></span>
                        ${l==='bn'?'দ্রুত লিংক':'Quick Links'}
                    </h3>
                    <div class="grid grid-cols-2 gap-y-2 gap-x-3">
                        ${quickLinks.map(p=>`
                        <button data-action="changePage" data-param="${p}"
                            class="text-left text-sm transition-all hover:translate-x-1"
                            style="color:rgba(255,255,255,.5);display:flex;align-items:center;gap:5px"
                            onmouseover="this.style.color='#34d399'"
                            onmouseout="this.style.color='rgba(255,255,255,.5)'">
                            <svg width="9" height="9" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M2 6h8M6 2l4 4-4 4"/></svg>
                            ${t(p)}
                        </button>`).join('')}
                    </div>
                </div>

                <!-- Contact -->
                <div>
                    <h3 class="font-bold text-white mb-4 flex items-center gap-2">
                        <span style="width:20px;height:2px;background:linear-gradient(90deg,#059669,#c9a227);border-radius:2px" aria-hidden="true"></span>
                        ${l==='bn'?'যোগাযোগ':'Contact'}
                    </h3>
                    <div class="space-y-3">
                        <a href="mailto:theroleofahlalbaytas@gmail.com"
                            class="flex items-center gap-3 text-sm transition-all"
                            style="color:rgba(255,255,255,.5)"
                            onmouseover="this.style.color='#34d399'"
                            onmouseout="this.style.color='rgba(255,255,255,.5)'">
                            <span style="width:32px;height:32px;border-radius:10px;background:rgba(5,150,105,.15);border:1px solid rgba(5,150,105,.2);display:flex;align-items:center;justify-content:center;flex-shrink:0" aria-hidden="true">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                            </span>
                            theroleofahlalbaytas@gmail.com
                        </a>
                        <a href="tel:+8801636428274"
                            class="flex items-center gap-3 text-sm transition-all"
                            style="color:rgba(255,255,255,.5)"
                            onmouseover="this.style.color='#34d399'"
                            onmouseout="this.style.color='rgba(255,255,255,.5)'">
                            <span style="width:32px;height:32px;border-radius:10px;background:rgba(5,150,105,.15);border:1px solid rgba(5,150,105,.2);display:flex;align-items:center;justify-content:center;flex-shrink:0" aria-hidden="true">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 9.5a19.79 19.79 0 01-3.07-8.67A2 2 0 012 .82h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L6.09 8.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z"/></svg>
                            </span>
                            +880 1636428274
                        </a>
                    </div>
                </div>
            </div>

            <!-- Bottom bar -->
            <div style="border-top:1px solid rgba(255,255,255,.06);margin-top:2.5rem;padding-top:1.75rem;text-align:center">
                <p class="arabic-text mb-2" dir="rtl"
                    style="font-size:1.55rem;background:linear-gradient(135deg,#34d399,#c9a227);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text">
                    اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَآلِ مُحَمَّدٍ
                </p>
                <div class="justify-center mb-4">${renderHijriAdjustRow('footer', true, l)}</div>
                ${!((typeof isPWAInstalled==='function')?isPWAInstalled():false)?`
                <div class="mt-3 mb-3 flex justify-center">
                    <button onclick="if(window.triggerPWAInstall)window.triggerPWAInstall();"
                        class="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all hover:scale-105 active:scale-95"
                        style="min-height:44px;background:rgba(52,211,153,.12);color:#34d399;border:1px solid rgba(52,211,153,.25)"
                        aria-label="${l==='bn'?'অ্যাপ ইনস্টল করুন':'Install App'}">
                        <span aria-hidden="true">📲</span>
                        <span>${l==='bn'?'অ্যাপ ইনস্টল করুন (অফলাইনেও চলবে)':'Install App (Works Offline)'}</span>
                    </button>
                </div>`:''}
                <p class="text-xs" style="color:rgba(255,255,255,.28)">
                    © ${new Date().getFullYear()} ${l==='bn'?'আহলে বাইত (আ.)':'Ahl al-Bayt (a.s)'}
                    · ${l==='bn'?'সর্বস্বত্ব সংরক্ষিত':'All rights reserved'}
                </p>
                ${state.isAdmin ? '' : `<button data-action="showAdminLogin" class="text-xs mt-2 px-3 py-2 focus:outline-none" style="color:rgba(255,255,255,.28);min-height:40px" aria-label="${l==='bn'?'অ্যাডমিন লগইন':'Admin Login'}">🔐 ${l==='bn'?'অ্যাডমিন':'Admin'}</button>`}
            </div>
        </div>
    </footer>`;
}
// ============================================================================
// PRAYER TIMES WIDGET
// ============================================================================
function renderPrayerWidget()
{
    const d=state.darkMode; const l=state.language;
    const ptNote = (typeof prayerFallbackNote==='function') ? prayerFallbackNote(l) : '';
    const ptApprox = ptNote ? '~' : '';
    const prayerIcons={fajr:'🌅',dhuhr:'☀️',asr:'🌤',maghrib:'🌇',isha:'🌙'};
    const prayerBg={
        fajr:   'linear-gradient(135deg,#1e3a5f,#1e40af)',
        dhuhr:  'linear-gradient(135deg,#78350f,#b45309)',
        asr:    'linear-gradient(135deg,#065f46,#059669)',
        maghrib:'linear-gradient(135deg,#7f1d1d,#dc2626)',
        isha:   'linear-gradient(135deg,#1e1b4b,#4c1d95)',
    };
    function getActive(){
        const keys=['fajr','dhuhr','asr','maghrib','isha'];
        const now=new Date();
        let nextIdx=-1;
        for(let i=0;i<keys.length;i++){
            try{
                const[tm,ap]=state.prayerTimes[keys[i]].split(' ');
                let[h,m]=tm.split(':').map(Number);
                if(ap==='PM'&&h!==12)h+=12;
                if(ap==='AM'&&h===12)h=0;
                const tgt=new Date(now); tgt.setHours(h,m,0,0);
                if(tgt>now){nextIdx=i;break;}
            }catch(e){}
        }
        if(nextIdx===-1) return 'isha';
        if(nextIdx===0)  return null;
        return keys[nextIdx-1];
    }
    const activePrayer  = getActive();
    const nextPrayerInfo= getNextPrayerInfo();
    const nextPrayer    = nextPrayerInfo?nextPrayerInfo.key:null;
    const hasGPS        = !!state.userLocation;

    return `
    <div class="card-luxury ${d?'bg-gray-800 border-gray-700':'bg-white border-gray-100'} border reveal" style="box-shadow:var(--shadow-md)">
        <div class="gold-top-bar" style="border-radius:var(--r-lg) var(--r-lg) 0 0"></div>
        <div class="p-5">

            <!-- Header row -->
            <div class="flex items-center justify-between mb-4 flex-wrap gap-2">
                <h3 class="font-bold text-base flex items-center gap-2">
                    <span style="width:30px;height:30px;border-radius:9px;background:linear-gradient(135deg,#059669,#065f46);display:flex;align-items:center;justify-content:center;font-size:.85rem;box-shadow:0 3px 10px rgba(5,150,105,.4)">🕌</span>
                    ${t('prayerTimes')}
                </h3>
                <div class="flex items-center gap-2">
                    <button onclick="requestGPSPrayerTimes()"
                        style="display:flex;align-items:center;gap:5px;font-size:.68rem;font-weight:700;
                        padding:5px 11px;border-radius:50px;cursor:pointer;transition:color .2s, background .2s, border-color .2s, box-shadow .2s, transform .2s, opacity .2s;
                        background:${hasGPS?(d?'rgba(5,150,105,.2)':'rgba(5,150,105,.1)'):(d?'rgba(255,255,255,.07)':'rgba(0,0,0,.04)')};
                        color:${hasGPS?'#059669':(d?'#9ca3af':'#6b7280')};
                        border:1.5px solid ${hasGPS?'rgba(5,150,105,.35)':(d?'rgba(255,255,255,.12)':'rgba(0,0,0,.08)')}">
                        <span style="width:7px;height:7px;border-radius:50%;background:${hasGPS?'#10b981':'#9ca3af'};${hasGPS?'animation:gpsPulseDot 2s ease-in-out infinite':''}"></span>
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                        ${hasGPS?(l==='bn'?'GPS সক্রিয়':'GPS Live'):(l==='bn'?'আমার লোকেশন':'My Location')}
                    </button>
                    ${typeof prayerBellButton==='function'?prayerBellButton(d,l):''}
                    <button data-action="changePage" data-param="prayer"
                        style="font-size:.68rem;font-weight:700;padding:5px 11px;border-radius:50px;cursor:pointer;
                        background:${d?'rgba(255,255,255,.07)':'rgba(0,0,0,.04)'};
                        color:${d?'#9ca3af':'#6b7280'};
                        border:1.5px solid ${d?'rgba(255,255,255,.1)':'rgba(0,0,0,.08)'}">
                        ${l==='bn'?'বিস্তারিত':'Details'}
                    </button>
                </div>
            </div>

            <!-- Prayer rows -->
            ${state.prayerTimesLoading
                ? `<div class="space-y-2">${[1,2,3,4,5].map(()=>`
                    <div class="flex justify-between items-center px-3 py-2.5 rounded-xl ${d?'bg-gray-900':'bg-gray-50'}">
                        <div class="${d?'skeleton-dark':'skeleton'}" style="width:80px;height:13px;border-radius:6px"></div>
                        <div class="${d?'skeleton-dark':'skeleton'}" style="width:60px;height:13px;border-radius:6px"></div>
                    </div>`).join('')}</div>`
                : state.prayerTimesError
                ? `<p class="text-center text-red-500 py-4 text-sm">${sanitize(state.prayerTimesError)}</p>`
                : `<div class="space-y-1.5">
                    ${Object.entries(state.prayerTimes).map(([k,v])=>{
                        const isActive = k===activePrayer;
                        const isNext   = k===nextPrayer;
                        return `
                        <div class="prayer-row flex justify-between items-center px-3 py-2.5 rounded-xl
                            ${d?'bg-gray-900/60':'bg-gray-50'}
                            ${isActive?'prayer-row-active':''}"
                            style="${isActive?'background:linear-gradient(135deg,rgba(5,150,105,.14),rgba(5,150,105,.06)) !important':''}">
                            <div class="flex items-center gap-3">
                                <span style="width:32px;height:32px;border-radius:10px;
                                    background:${isActive?prayerBg[k]:(d?'rgba(255,255,255,.06)':'rgba(0,0,0,.05)')};
                                    display:flex;align-items:center;justify-content:center;
                                    font-size:.9rem;flex-shrink:0;
                                    transition:color var(--t-base), background var(--t-base), border-color var(--t-base), box-shadow var(--t-base), transform var(--t-base), opacity var(--t-base)">
                                    ${prayerIcons[k]||'🕌'}
                                </span>
                                <div>
                                    <p class="font-semibold text-sm leading-tight
                                        ${isActive?(d?'text-emerald-300':'text-emerald-700'):''}">
                                        ${t(k)}
                                    </p>
                                    ${isNext?`<p class="prayer-countdown text-xs" id="pclock-${k}" style="color:#c9a227;font-weight:700">…</p>`:''}
                                </div>
                                ${isActive?`<span class="prayer-pulse" style="width:7px;height:7px;border-radius:50%;background:#10b981;margin-left:2px"></span>`:''}
                            </div>
                            <span class="font-bold text-sm tabular-nums
                                ${isActive?(d?'text-emerald-300':'text-emerald-600'):(d?'text-gray-300':'text-gray-700')}">
                                ${sanitize(v)}
                            </span>
                        </div>`;
                    }).join('')}
                </div>
                ${ptNote?`<p role="status" class="text-center mt-3" style="font-size:.75rem;font-weight:600;padding:8px 10px;border-radius:10px;color:${d?'#fde68a':'#92400e'};background:${d?'rgba(180,83,9,.22)':'rgba(254,243,199,.9)'};border:1px solid ${d?'rgba(251,191,36,.3)':'rgba(217,119,6,.35)'}">${sanitize(ptNote)}</p>`:''}
                <p class="text-center text-xs mt-3" style="color:${d?'rgba(255,255,255,.28)':'rgba(0,0,0,.35)'}">
                    ${hasGPS
                        ? `📍 ${state.userLocation.latitude.toFixed(2)}°, ${state.userLocation.longitude.toFixed(2)}° ${l==='bn'?'থেকে সঠিক সময়':'precise'}`
                        : (l==='bn'?'ঢাকার আনুমানিক সময় — সঠিক সময়ের জন্য GPS চালু করুন':'Approximate Dhaka time — enable GPS for precision')}
                </p>

                <!-- ── সেহরি ও ইফতারের সময় ── -->
                <div style="margin-top:12px;border-top:1px solid ${d?'rgba(255,255,255,.07)':'rgba(0,0,0,.07)'};padding-top:12px;display:grid;grid-template-columns:1fr 1fr;gap:10px">

                    <!-- সেহরি -->
                    <div style="border-radius:14px;padding:11px 13px;text-align:center;
                        background:${d?'linear-gradient(135deg,rgba(15,23,42,.8),rgba(30,64,175,.25))':'linear-gradient(135deg,rgba(239,246,255,.9),rgba(219,234,254,.7))'};
                        border:1px solid ${d?'rgba(96,165,250,.2)':'rgba(147,197,253,.5)'}">
                        <div style="display:flex;align-items:center;justify-content:center;gap:5px;margin-bottom:5px">
                            <span style="font-size:.9rem" aria-hidden="true">🌙</span>
                            <span style="font-size:10.5px;font-weight:700;color:${d?'#93c5fd':'#1d4ed8'}">
                                ${l==='bn'?'সেহরির শেষ সময়':'Sehri Ends'}
                            </span>
                        </div>
                        <p style="font-size:1.05rem;font-weight:800;letter-spacing:.3px;
                            color:${d?'#bfdbfe':'#1e3a8a'};margin:0;line-height:1.2">
                            ${ptApprox}${sanitize(state.prayerTimes.fajr||'--:--')}
                        </p>
                        <p style="font-size:9.5px;margin-top:3px;color:${d?'rgba(147,197,253,.55)':'rgba(30,58,138,.5)'}">
                            ${l==='bn'?'ফজরের আজানের আগে':'Before Fajr Adhan'}
                        </p>
                    </div>

                    <!-- ইফতার -->
                    <div style="border-radius:14px;padding:11px 13px;text-align:center;
                        background:${d?'linear-gradient(135deg,rgba(69,10,10,.7),rgba(180,83,9,.25))':'linear-gradient(135deg,rgba(255,247,237,.9),rgba(254,215,170,.6))'};
                        border:1px solid ${d?'rgba(252,165,165,.2)':'rgba(249,115,22,.35)'}">
                        <div style="display:flex;align-items:center;justify-content:center;gap:5px;margin-bottom:5px">
                            <span style="font-size:.9rem" aria-hidden="true">🌇</span>
                            <span style="font-size:10.5px;font-weight:700;color:${d?'#fca5a5':'#c2410c'}">
                                ${l==='bn'?'ইফতারের সময়':'Iftar Time'}
                            </span>
                        </div>
                        <p style="font-size:1.05rem;font-weight:800;letter-spacing:.3px;
                            color:${d?'#fed7aa':'#9a3412'};margin:0;line-height:1.2">
                            ${ptApprox}${sanitize(state.prayerTimes.maghrib||'--:--')}
                        </p>
                        <p style="font-size:9.5px;margin-top:3px;color:${d?'rgba(252,165,165,.55)':'rgba(154,52,18,.5)'}">
                            ${l==='bn'?'মাগরিবের আজানে':'At Maghrib Adhan'}
                        </p>
                    </div>

                </div>`}
        </div>
    </div>`;
}
// ============================================================================
// HOME PAGE — LATEST BLOG PREVIEW WIDGET
// ============================================================================
function renderLatestBlogWidget(d, l) {
    const allPosts = [...(state.customPosts||[]), ...(typeof blogPosts!=='undefined'?blogPosts:[])]
        .sort((a,b)=>new Date(b.date)-new Date(a.date));
    if (!allPosts.length) return '';
    const latest = allPosts.slice(0,3);

    const CAT_HOME = {
        'রমজান':    {color:'#1D9E75', bg:d?'rgba(29,158,117,.18)':'#E1F5EE', fg:d?'#5DCAA5':'#0F6E56'},
        'আহলে বাইত':{color:'#7F77DD', bg:d?'rgba(127,119,221,.18)':'#EEEDFE', fg:d?'#AFA9EC':'#3C3489'},
        'দোয়া':     {color:'#378ADD', bg:d?'rgba(55,138,221,.18)':'#E6F1FB', fg:d?'#85B7EB':'#0C447C'},
        'কুরআন':    {color:'#EF9F27', bg:d?'rgba(239,159,39,.18)':'#FAEEDA', fg:d?'#FAC775':'#854F0B'},
        'ইবাদত':    {color:'#1D9E75', bg:d?'rgba(29,158,117,.18)':'#E1F5EE', fg:d?'#5DCAA5':'#0F6E56'},
        'আখলাক':    {color:'#D4537E', bg:d?'rgba(212,83,126,.18)':'#FBEAF0', fg:d?'#ED93B1':'#72243E'},
        'ইতিহাস':   {color:'#B5651D', bg:d?'rgba(181,101,29,.18)':'#FBEEDD', fg:d?'#E3A96B':'#7A4212'},
        'ব্যক্তিত্ব':{color:'#0E8FA3', bg:d?'rgba(14,143,163,.18)':'#E0F4F7', fg:d?'#6CCBDB':'#0B5563'},
    };
    const catIconHome = {'রমজান':'🌙','আহলে বাইত':'👑','দোয়া':'🤲','কুরআন':'📗','ইবাদত':'🕌','আখলাক':'⚖️','ইতিহাস':'📜','ব্যক্তিত্ব':'🎓'};
    const defaultCatHome = {color:'#888780', bg:d?'rgba(136,135,128,.18)':'#F1EFE8', fg:d?'#B4B2A9':'#5F5E5A'};
    const getCatHome = c => CAT_HOME[c] || defaultCatHome;
    const fmtDateHome = (dateStr) => {
        if (!dateStr) return '';
        try {
            const dt = new Date(dateStr.length===10 ? dateStr+'T00:00:00' : dateStr);
            return l==='bn' ? dt.toLocaleDateString('bn-BD',{month:'short',day:'numeric'}) : dt.toLocaleDateString('en-GB',{month:'short',day:'numeric'});
        } catch(e) { return dateStr; }
    };

    return `
    <section aria-labelledby="home-blog-heading" style="margin-bottom:3rem">
        <div class="section-heading reveal">
            <span style="width:32px;height:32px;border-radius:10px;background:linear-gradient(135deg,#0f766e,#115e59);display:flex;align-items:center;justify-content:center;font-size:.9rem;flex-shrink:0;box-shadow:0 4px 12px rgba(15,118,110,.35)" aria-hidden="true">📝</span>
            <h2 id="home-blog-heading" class="section-title">${l==='bn'?'সাম্প্রতিক লেখা':'Latest Writings'}</h2>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 reveal">
            ${latest.map((post,pi)=>{
                const c = getCatHome(post.category);
                return `
                <button data-action="readPost" data-param="${post.id}"
                    class="text-left w-full reveal-delay-${pi%4+1}" style="cursor:pointer;background:${d?'#1f2937':'#ffffff'};border:1px solid ${d?'rgba(255,255,255,.07)':'rgba(0,0,0,.07)'};border-radius:16px;overflow:hidden;display:flex;flex-direction:column">
                    <div style="height:3px;background:${c.color};flex-shrink:0"></div>
                    <div style="padding:1rem 1.15rem;display:flex;flex-direction:column;gap:8px;flex:1">
                        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                            <span style="font-size:10.5px;font-weight:700;padding:2px 9px;border-radius:20px;background:${c.bg};color:${c.fg}">${catIconHome[post.category]||'📝'} ${sanitize(post.category||'')}</span>
                            <span style="margin-left:auto;font-size:11px;color:${d?'#9ca3af':'#6b7280'}">${fmtDateHome(post.date)}</span>
                        </div>
                        <h3 class="line-clamp-2" style="font-size:13.5px;font-weight:700;color:${d?'#f9fafb':'#111827'};line-height:1.45;margin:0">${sanitize(l==='bn'?post.titleBn:post.titleEn)}</h3>
                        <p class="line-clamp-2" style="font-size:12px;color:${d?'#9ca3af':'#6b7280'};line-height:1.6;margin:0">${sanitize(post.excerpt||'')}</p>
                        <span style="margin-top:auto;padding-top:6px;font-size:11.5px;font-weight:700;color:${c.fg}">${l==='bn'?'পড়ুন':'Read'} →</span>
                    </div>
                </button>`;
            }).join('')}
        </div>
    </section>`;
}

// ============================================================================
// HOME PAGE — "CONTINUE WHERE YOU LEFT OFF" STRIP (reading history)
// ============================================================================
function renderContinueReadingWidget(d, l) {
    const items = (state.readingHistory||[]).slice(0,3);
    if (!items.length) return '';
    const typeMeta = {
        post: {icon:'📝', action:'readPost'},
        dua:  {icon:'🤲', action:'readDua'},
        amal: {icon:'🌙', action:'readAmal'},
    };
    return `
    <section aria-labelledby="home-continue-heading" style="margin-bottom:3rem">
        <div class="section-heading reveal">
            <span style="width:32px;height:32px;border-radius:10px;background:linear-gradient(135deg,#c9a227,#b45309);display:flex;align-items:center;justify-content:center;font-size:.9rem;flex-shrink:0;box-shadow:0 4px 12px rgba(180,83,9,.35)" aria-hidden="true">🔖</span>
            <h2 id="home-continue-heading" class="section-title">${l==='bn'?'আপনি যা পড়ছিলেন':'Continue Where You Left Off'}</h2>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 reveal">
            ${items.map(h=>{
                const meta = typeMeta[h.type] || {icon:'📖', action:'readPost'};
                return `
                <button data-action="${meta.action}" data-param="${h.id}"
                    class="text-left w-full" style="display:flex;align-items:center;gap:10px;padding:.85rem 1rem;border-radius:14px;cursor:pointer;
                    background:${d?'rgba(5,150,105,.12)':'rgba(5,150,105,.07)'};border:1px solid ${d?'rgba(5,150,105,.28)':'rgba(5,150,105,.2)'}">
                    <span style="font-size:1.15rem;flex-shrink:0" aria-hidden="true">${meta.icon}</span>
                    <span class="line-clamp-2" style="font-size:12.5px;font-weight:600;color:${d?'#a7f3d0':'#065f46'};line-height:1.4">${sanitize(l==='bn'?h.titleBn:h.titleEn)}</span>
                </button>`;
            }).join('')}
        </div>
    </section>`;
}

// ============================================================================
// HOME PAGE — "QUIZ OF THE DAY" SIDEBAR WIDGET
// ============================================================================
function renderHomeQuizWidget(d, l) {
    const qi = getHomeQuizIndex();
    const q = quizQuestions[qi];
    if (!q) return '';
    const picked = state.homeQuizPick;
    return `
    <div class="card-luxury ${d?'bg-gray-800 border-gray-700':'bg-white border-gray-100'} border p-5 reveal" style="box-shadow:var(--app-shadow-sm)">
        <div class="flex items-center justify-between mb-3">
            <h3 class="text-sm font-bold flex items-center gap-2">
                <span style="width:28px;height:28px;border-radius:8px;background:linear-gradient(135deg,#c9a227,#b45309);display:flex;align-items:center;justify-content:center;font-size:.8rem" aria-hidden="true">🧠</span>
                ${l==='bn'?'আজকের প্রশ্ন':'Question of the Day'}
            </h3>
        </div>
        <p class="text-sm font-semibold mb-3" style="${d?'color:#f3f4f6':'color:#111827'}">${sanitize(l==='bn'?q.qBn:q.qEn)}</p>
        <div class="space-y-2">
            ${q.options.map((opt,i)=>{
                let cls = `quiz-option border ${d?'bg-gray-900 border-gray-700':'bg-gray-50 border-gray-200'} rounded-xl px-3.5 py-2.5 w-full text-left text-xs font-medium`;
                if (picked!==null) {
                    if (i===q.correct) cls += ' correct';
                    else if (i===picked) cls += ' wrong';
                }
                return `<button data-action="homeQuizAnswer" data-param="${i}" class="${cls}" ${picked!==null?'disabled="disabled"':''}>
                    <span style="${d?'color:#9ca3af':'color:#9ca3af'};margin-right:8px" aria-hidden="true">${['A','B','C','D'][i]}.</span>
                    ${sanitize(l==='bn'?opt.bn:opt.en)}
                </button>`;
            }).join('')}
        </div>
        ${picked!==null ? `
        <button data-action="changePage" data-param="quiz" class="w-full mt-3" style="font-size:.75rem;font-weight:700;padding:8px;border-radius:10px;cursor:pointer;background:${d?'rgba(220,38,38,.15)':'rgba(220,38,38,.08)'};color:${d?'#fca5a5':'#b91c1c'};border:1px solid ${d?'rgba(220,38,38,.3)':'rgba(220,38,38,.2)'}">
            ${l==='bn'?'পুরো কুইজ খেলুন →':'Play Full Quiz →'}
        </button>` : ''}
    </div>`;
}

// ============================================================================
// PAGE: HOME
// ============================================================================
function renderHomePage()
{
    const d=state.darkMode; const l=state.language;

    /* ── Feature cards data — grouped into two subsections ── */
    const featuresLearn=[
        {icon:'👑',title:l==='bn'?'ইমামগণ':'The Imams',       desc:l==='bn'?'১৪ মাসুমিনের জীবনী':'Lives of 14 Masumeen',    page:'imams',   color:'#059669',bg:'rgba(5,150,105,.1)', faint:'rgba(5,150,105,.25)'},
        {icon:'📝',title:t('blog'),                              desc:l==='bn'?'ইসলামিক প্রবন্ধ':'Islamic writings',            page:'blog',    color:'#0f766e',bg:'rgba(15,118,110,.1)', faint:'rgba(15,118,110,.25)'},
        {icon:'📚',title:l==='bn'?'জ্ঞান কেন্দ্র':'Knowledge Center', desc:l==='bn'?'হাদিস, মাসাইল, প্রশ্নোত্তর ও ফতোয়া':'Hadith, Masail, Q&A & Fatwa', page:'knowledgeCenter', color:'#b45309',bg:'rgba(180,83,9,.1)', faint:'rgba(180,83,9,.25)'},
        {icon:'🧠',title:l==='bn'?'কুইজ':'Quiz',               desc:l==='bn'?'জ্ঞান পরীক্ষা':'Test your knowledge',           page:'quiz',    color:'#9f1239',bg:'rgba(159,18,57,.1)', faint:'rgba(159,18,57,.25)'},
        {icon:'🔤',title:l==='bn'?'আরবি পড়া শেখা':'Learn Arabic', desc:l==='bn'?'হরফ, চিহ্ন ও অনুশীলন':'Letters, marks & practice', page:'arabic', color:'#4d7c0f',bg:'rgba(77,124,15,.1)', faint:'rgba(77,124,15,.25)'},
    ];
    const featuresWorship=[
        {icon:'🤲',title:l==='bn'?'দোয়া ও যিয়ারত':'Dua & Ziyarat',desc:l==='bn'?'দোয়া সংকলন':'Supplications',              page:'dua',     color:'#b45309',bg:'rgba(180,83,9,.1)', faint:'rgba(180,83,9,.25)'},
        {icon:'🗂️',title:l==='bn'?'আমার তালিকা':'My Lists',     desc:l==='bn'?'নিজের দোয়া-ক্রম':'Your own dua order', page:'playlists', color:'#0f766e',bg:'rgba(15,118,110,.1)', faint:'rgba(15,118,110,.25)'},
        {icon:'📿',title:l==='bn'?'তাসবিহ':'Tasbeeh',          desc:l==='bn'?'ডিজিটাল তাসবিহ':'Digital counter',             page:'tasbeeh', color:'#059669',bg:'rgba(5,150,105,.1)', faint:'rgba(5,150,105,.25)'},
        {icon:'☀️',title:l==='bn'?'৯৯ নাম':'99 Names',         desc:l==='bn'?'আসমাউল হুসনা':'Names of Allah',               page:'asmaul',  color:'#9f1239',bg:'rgba(159,18,57,.1)', faint:'rgba(159,18,57,.25)'},
        {icon:'🧭',title:l==='bn'?'কিবলা':'Qibla',             desc:l==='bn'?'কিবলার দিক':'Qibla direction',                 page:'qibla',   color:'#4d7c0f',bg:'rgba(77,124,15,.1)', faint:'rgba(77,124,15,.25)'},
        {icon:'🌙',title:l==='bn'?'রমজান':'Ramadan',          desc:l==='bn'?'রোজা, সাহরি ও ইফতার':'Fasting, Sehri & Iftar',  page:'ramadan', color:'#b45309',bg:'rgba(180,83,9,.1)', faint:'rgba(180,83,9,.25)'},
        {icon:'🧮',title:l==='bn'?'খুমুস ও যাকাত':'Khums & Zakat', desc:l==='bn'?'হিসাব ক্যালকুলেটর':'Calculator',              page:'khumsZakat', color:'#0f766e',bg:'rgba(15,118,110,.1)', faint:'rgba(15,118,110,.25)'},
        {icon:'🗺️',title:l==='bn'?'বিশ্ব মানচিত্র':'World Map', desc:l==='bn'?'পবিত্র স্থানসমূহ':'Holy sites',              page:'worldMap',color:'#059669',bg:'rgba(5,150,105,.1)', faint:'rgba(5,150,105,.25)'},
    ];
    const renderFeatureCard=(f,fi)=>`
        <button data-action="changePage" data-param="${f.page}"
            class="feature-card-luxury ${d?'bg-gray-800 border-gray-700':'bg-white border-gray-100'} border text-left w-full p-5 reveal reveal-delay-${fi%4+1}"
            style="box-shadow:var(--app-shadow-sm);--fc-accent:${f.color};--fc-accent-bg:${f.bg};--fc-accent-faint:${f.faint}">
            <span class="feature-card-badge">${f.title}</span>
            <div class="feature-card-content">
                <div class="feature-icon-wrap" style="background:${f.bg};border-color:${f.faint}" aria-hidden="true">${hmxIcon(f.page,f.icon)}</div>
                <h3 class="font-bold text-sm mb-1" style="color:${d?'#f9fafb':'#111827'}">${f.title}</h3>
                <p class="text-xs leading-relaxed" style="color:${d?'#9ca3af':'#6b7280'}">${f.desc}</p>
                <div class="feature-card-link">
                    ${l==='bn'?'দেখুন':'Explore'}
                    <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M2 6h8M6 2l4 4-4 4"/></svg>
                </div>
            </div>
        </button>`;

    /* ── Ashura countdown ── */
    const h=approxHijriNow();
    const ashuraYear=(h.month>1||(h.month===1&&h.day>10))?h.year+1:h.year;
    const ashuraGreg=hijriToGregorian(10,1,ashuraYear);
    const todayD=new Date(); todayD.setHours(0,0,0,0); ashuraGreg.setHours(0,0,0,0);
    const daysLeft=calDaysBetween(todayD,ashuraGreg); // v210: DST-safe
    const cdLabel=daysLeft===0
        ?(l==='bn'?'🔴 আজ আশুরা':'🔴 Ashura is today')
        :daysLeft<0
            ?(l==='bn'?'কারবালার ঘটনা জানুন':'Learn about Karbala')
            :(l==='bn'?`আশুরা ${toBengaliDigits(daysLeft)} দিন বাকি`:`${daysLeft} day${daysLeft===1?'':'s'} until Ashura`);

    const npInfo = (typeof getNextPrayerInfo==='function') ? getNextPrayerInfo() : null;
    const npNote = (typeof prayerFallbackNote==='function') ? prayerFallbackNote(l) : '';
    const npTilde = npNote ? '~' : '';
    const npName = npInfo ? (l==='bn'?npInfo.nameBn:npInfo.nameEn) : (l==='bn'?'সময় পাওয়া যায়নি':'Times unavailable');
    const npTime = npInfo ? npTilde + npInfo.timeStr : '—';
    return `
    <!-- v302: ①②③ merged into ONE hero panel (date + next prayer + bismillah/title) -->
    <div class="h3-hero">
    <!-- ① Hijri banner -->
    ${renderHijriBannerV2(d,l)}

    <!-- ② Next prayer countdown -->
    <div class="next-prayer-banner p-5 mb-8 reveal" id="next-prayer-home">
        <div class="flex items-center justify-between flex-wrap gap-4">
            <div class="flex items-center gap-3">
                <div style="width:48px;height:48px;border-radius:14px;background:linear-gradient(135deg,#059669,#065f46);display:flex;align-items:center;justify-content:center;box-shadow:0 4px 20px rgba(5,150,105,.45)">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M12 2v3"/>
                        <circle cx="12" cy="6.2" r="1.1" fill="white" stroke="none"/>
                        <path d="M9 11c0-2.2 1.3-4 3-4s3 1.8 3 4"/>
                        <path d="M5 21v-7c0-1.8 1.2-3.3 2.8-3.8L9 9.7V21"/>
                        <path d="M19 21v-7c0-1.8-1.2-3.3-2.8-3.8L15 9.7V21"/>
                        <path d="M9 17h6"/>
                        <path d="M3 21h18"/>
                    </svg>
                </div>
                <div>
                    <p class="text-xs font-semibold" style="color:rgba(52,211,153,.75)">${l==='bn'?'পরবর্তী নামাজ':'Next Prayer'}</p>
                    <p id="next-prayer-name-home" class="text-white font-bold text-base">${npName}</p>
                </div>
            </div>
            <div style="text-align:right">
                <div id="next-prayer-countdown-home" class="next-prayer-time">${npTime}</div>
                <p class="text-xs" style="color:rgba(52,211,153,.6);margin-top:2px">${l==='bn'?'বাকি সময়':'remaining'}</p>
            </div>
            ${npNote ? `<p id="next-prayer-note-home" class="np-note" role="status">${npNote}</p>` : ''}
        </div>
        ${hmxPrayerStrip(d,l)}
    </div>

    <!-- ③ HERO SECTION (v269 — Peacock Crest redesign: one deep-indigo panel, a single feather-eye motif, calm left-aligned type; old orbs/particles/ornaments/crescent badge removed) -->
    <section class="pkh ${d?'pkh-dark':'pkh-light'} hmx-hero page-enter" aria-labelledby="pkh-title">
        <div class="pkh-eye" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
        <div class="pkh-calli" aria-hidden="true">آل بيت</div>

        <div class="pkh-body">
            <p class="pkh-bismillah arabic-text" dir="rtl" lang="ar">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>

            <h1 id="pkh-title" class="pkh-title hmx-hero-title">${l==='bn'?'আহলে বাইত (আ.)':'Ahl al-Bayt (a.s)'}</h1>
            <p class="hero-arabic-sub pkh-sub" lang="ar">آلُ بَيْتِ النَّبِيِّ ﷺ</p>

            <p class="pkh-tag hmx-hero-tag">
                ${l==='bn'
                    ?'কুরআন, হাদিস ও পবিত্র ইমামদের শিক্ষায় আলোকিত হোন'
                    :"Enlighten yourself with Quran, Hadith & the Holy Imams' teachings"}
            </p>

            <!-- v241: the hero CTA buttons stay removed — the same pages are one tap away in the bottom nav and the Sections grid below. -->

        </div>

        <!-- Stats row (count-up on scroll into view — JS hooks: .hero-stat-num[data-count-target]) -->
            <dl class="hero-stats-row pkh-stats">
                ${[
                    [1,       l==='bn'?'আল্লাহ':'Allah'],
                    [124313,  l==='bn'?'নবী-রাসূল':'Prophets'],
                    [14,      l==='bn'?'মাসুমিন':'Masumeen'],
                    [72,      l==='bn'?'কারবালার শহীদ':'Karbala Martyrs'],
                    [99,      l==='bn'?'আসমাউল হুসনা':'Names of Allah'],
                ].map(([num,label])=>`
                <div class="hero-stat-item pkh-stat">
                    <dt class="hero-stat-label">${label}</dt>
                    <dd class="hero-stat-num" data-count-target="${num}">${l==='bn'?toBengaliDigits(num.toLocaleString('en-US')):num.toLocaleString('en-US')}</dd>
                </div>`).join('')}
        </dl>
    </section>

    </div><!-- /.h3-hero -->

    <!-- v263: quick-access row (phones only, CSS-gated) -->
    ${hmxQuickAccess(d,l)}
    ${hmxNamesStrip(d,l)}

    <!-- ④ MAIN CONTENT + SIDEBAR LAYOUT -->
    <div class="home-layout-grid">
        <div class="home-main-col">

            <!-- Today's Amal (v127) -->
            ${typeof todayAmalCard==='function'?todayAmalCard(d,l):''}

            <!-- Today in Islamic History -->
            <div style="margin-bottom:3rem">${renderTodayInHistoryWidget(l,d)}</div>

            <!-- FEATURE CARDS — grouped -->
            <section aria-labelledby="home-features-heading" style="margin-bottom:3.5rem">
                <div class="section-heading reveal">
                    <span style="width:32px;height:32px;border-radius:10px;background:linear-gradient(135deg,#059669,#047857);display:flex;align-items:center;justify-content:center;font-size:.9rem;flex-shrink:0;box-shadow:0 4px 12px rgba(5,150,105,.4)" aria-hidden="true">✨</span>
                    <h2 id="home-features-heading" class="section-title">${l==='bn'?'বিভাগসমূহ':'Sections'}</h2>
                </div>

                <div class="home-subgroup">
                    <p class="home-subgroup-label" style="color:${d?'#9ca3af':'#6b7280'}">📖 ${l==='bn'?'শিক্ষা ও ইতিহাস':'Learning & History'}</p>
                    <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
                        ${featuresLearn.map(renderFeatureCard).join('')}
                    </div>
                </div>

                <div class="home-subgroup">
                    <p class="home-subgroup-label" style="color:${d?'#9ca3af':'#6b7280'}">🕌 ${l==='bn'?'ইবাদত ও টুলস':'Worship & Tools'}</p>
                    <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
                        ${featuresWorship.map(renderFeatureCard).join('')}
                    </div>
                </div>
            </section>

            <!-- LATEST BLOG PREVIEW -->
            ${renderLatestBlogWidget(d,l)}

            <!-- CONTINUE WHERE YOU LEFT OFF (only if history exists) -->
            ${renderContinueReadingWidget(d,l)}

            <!-- ISLAMIC CALENDAR & SPECIAL DAYS -->
            <section aria-labelledby="home-calendar-heading">
                <div class="section-heading reveal">
                    <span style="width:32px;height:32px;border-radius:10px;background:linear-gradient(135deg,#c9a227,#b45309);display:flex;align-items:center;justify-content:center;font-size:.9rem;flex-shrink:0;box-shadow:0 4px 12px rgba(220,38,38,.35)" aria-hidden="true">🌙</span>
                    <h2 id="home-calendar-heading" class="section-title">${l==='bn'?'ইসলামিক ক্যালেন্ডার':'Islamic Calendar'}</h2>
                </div>
                <div class="hmx-cal-card reveal">
                    ${[
                        {page:'muharram', icon:'⚔️', grad:'linear-gradient(135deg,#451a03,#92400e)', title:l==='bn'?'মুহাররম ও আশুরা':'Muharram & Ashura', desc:cdLabel},
                        {page:'shia-days',icon:'✨', grad:'linear-gradient(135deg,#064e3b,#047857)',  title:l==='bn'?'বিশেষ দিনসমূহ':'Special Days',      desc:l==='bn'?'ঈদে গাদির · মুবাহিলা · নিমে শাবান':'Ghadeer · Mubahila · Mid-Shaban'},
                        {page:'calendar', icon:'📅', grad:'linear-gradient(135deg,#022c22,#065f46)',  title:l==='bn'?'হিজরি ক্যালেন্ডার':'Hijri Calendar',  desc:l==='bn'?'ইমামদের তারিখ হাইলাইট সহ':'With Imam dates highlighted'},
                    ].map(c=>`
                    <button data-action="changePage" data-param="${c.page}" class="hmx-cal-row text-left">
                        <span class="hmx-cal-chip" aria-hidden="true">${c.icon}</span>
                        <span class="hmx-cal-txt"><b>${c.title}</b><small>${c.desc}</small></span>
                        <svg class="hmx-cal-go" width="14" height="14" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 2l4 4-4 4"/></svg>
                    </button>`).join('')}
                </div>
            </section>
        </div>

        <!-- ⑤ SIDEBAR (sticky on desktop) -->
        <div class="home-sidebar-col">

            <!-- Prayer times -->
            <details class="hmx-pw" ${(typeof window.matchMedia==='function'&&window.matchMedia('(min-width:1024px)').matches)?'open':''}>
                <summary class="hmx-pw-sum"><span aria-hidden="true">🕌</span><span class="hmx-pw-t">${l==='bn'?'সব ওয়াক্ত, GPS ও রিমাইন্ডার':'All times, GPS & reminders'}</span><svg class="hmx-pw-chev" width="14" height="14" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M2 4l4 4 4-4"/></svg></summary>
                ${renderPrayerWidget()}
            </details>

            <!-- Quiz of the day -->
            ${renderHomeQuizWidget(d,l)}

            <!-- Hadith of the Day -->
            <div id="hadith-of-day-widget" class="card-luxury ab-hadith border p-5 reveal" style="box-shadow:var(--shadow-md)">
                <div class="flex items-center justify-between mb-4">
                    <h3 class="text-sm font-bold flex items-center gap-2">
                        <span style="width:28px;height:28px;border-radius:8px;background:linear-gradient(135deg,#059669,#047857);display:flex;align-items:center;justify-content:center;font-size:.8rem" aria-hidden="true">📜</span>
                        ${t('hadithOfDay')}
                    </h3>
                    ${state.isAdmin?`<button data-action="openHadithEditor" class="${d?'bg-purple-800 text-purple-200':'bg-purple-100 text-purple-700'} text-xs px-3 py-1 rounded-lg font-semibold hover:opacity-80">✏️ ${l==='bn'?'এডিট':'Edit'}</button>`:''}
                </div>
                <div class="${d?'bg-black/20':'bg-white/60'} rounded-2xl p-4 text-center">
                    <p class="text-sm leading-relaxed mb-3 italic">"${sanitize(l==='bn'?getDailyHadith().textBn:getDailyHadith().textEn)}"</p>
                    <p class="text-xs font-bold" style="${d?'color:#fbbf24':'color:#047857'}">— ${sanitize(l==='bn'?getDailyHadith().sourceBn:getDailyHadith().sourceEn)}</p>
                </div>
                <div class="flex items-center justify-between mt-3 gap-2">
                    <div class="flex gap-1">
                        <button data-action="hadithPrev" class="${d?'bg-purple-900 text-purple-200 hover:bg-purple-800':'bg-purple-100 text-purple-700 hover:bg-purple-200'} text-xs px-3 py-1.5 rounded-lg font-semibold transition-colors">‹ ${l==='bn'?'আগে':'Prev'}</button>
                        <button data-action="hadithNext" class="${d?'bg-purple-900 text-purple-200 hover:bg-purple-800':'bg-purple-100 text-purple-700 hover:bg-purple-200'} text-xs px-3 py-1.5 rounded-lg font-semibold transition-colors">${l==='bn'?'পরে':'Next'} ›</button>
                    </div>
                    <div class="flex gap-1"><button type="button" data-sc-act="hadith" class="${d?'bg-emerald-900/60 text-emerald-300 hover:bg-emerald-800':'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'} text-xs px-3 py-1.5 rounded-lg font-semibold transition-colors flex items-center gap-1.5" aria-label="${l==='bn'?'ছবি-কার্ড বানান':'Make a picture card'}"><span aria-hidden="true">🖼️</span> ${l==='bn'?'কার্ড':'Card'}</button><button data-action="shareHadith" class="${d?'bg-emerald-900/60 text-emerald-300 hover:bg-emerald-800':'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'} text-xs px-3 py-1.5 rounded-lg font-semibold transition-colors flex items-center gap-1">
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
                        ${l==='bn'?'শেয়ার':'Share'}
                    </button></div>
                </div>
            </div>

            <!-- Daily Ayah -->
            <div class="ayah-widget p-5 reveal" style="box-shadow:var(--shadow-md)">
                <div class="flex items-center justify-between mb-4">
                    <h3 class="text-sm font-bold flex items-center gap-2">
                        <span style="width:28px;height:28px;border-radius:8px;background:linear-gradient(135deg,#c9a227,#b45309);display:flex;align-items:center;justify-content:center;font-size:.8rem" aria-hidden="true">📖</span>
                        ${l==='bn'?'আজকের আয়াত':"Today's Verse"}
                    </h3>
                    ${state.isAdmin?`<button data-action="openAyahEditor" class="${d?'bg-amber-900 text-amber-200':'bg-amber-100 text-amber-700'} text-xs px-3 py-1 rounded-lg font-semibold hover:opacity-80">✏️ ${l==='bn'?'এডিট':'Edit'}</button>`:''}
                </div>
                ${renderDailyAyahInner(d,l)}
                <div class="flex items-center justify-between mt-3 gap-2">
                    <div class="flex gap-1">
                        <button data-action="ayahPrev" class="${d?'bg-amber-900 text-amber-200 hover:bg-amber-800':'bg-amber-100 text-amber-700 hover:bg-amber-200'} text-xs px-3 py-1.5 rounded-lg font-semibold transition-colors">‹ ${l==='bn'?'আগে':'Prev'}</button>
                        <button data-action="ayahNext" class="${d?'bg-amber-900 text-amber-200 hover:bg-amber-800':'bg-amber-100 text-amber-700 hover:bg-amber-200'} text-xs px-3 py-1.5 rounded-lg font-semibold transition-colors">${l==='bn'?'পরে':'Next'} ›</button>
                    </div>
                    <div class="flex gap-1"><button type="button" data-sc-act="ayah" class="${d?'bg-emerald-900/60 text-emerald-300 hover:bg-emerald-800':'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'} text-xs px-3 py-1.5 rounded-lg font-semibold transition-colors flex items-center gap-1.5" aria-label="${l==='bn'?'ছবি-কার্ড বানান':'Make a picture card'}"><span aria-hidden="true">🖼️</span> ${l==='bn'?'কার্ড':'Card'}</button><button data-action="shareAyah" class="${d?'bg-emerald-900/60 text-emerald-300 hover:bg-emerald-800':'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'} text-xs px-3 py-1.5 rounded-lg font-semibold transition-colors flex items-center gap-1">
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
                        ${l==='bn'?'শেয়ার':'Share'}
                    </button></div>
                </div>
            </div>

            <!-- Follow Us -->
            <div class="card-luxury ${d?'bg-gray-800 border-gray-700':'bg-white border-gray-100'} border p-5 reveal" style="box-shadow:var(--app-shadow-sm)">
                <h3 class="text-sm font-bold mb-4 flex items-center gap-2">
                    <span style="width:28px;height:28px;border-radius:8px;background:linear-gradient(135deg,#0f766e,#115e59);display:flex;align-items:center;justify-content:center;font-size:.8rem" aria-hidden="true">🌐</span>
                    ${l==='bn'?'আমাদের অনুসরণ করুন':'Follow Us'}
                </h3>
                <div class="space-y-2">
                    ${[
                        ['https://www.facebook.com/profile.php?id=100090495041094', l==='bn'?'ফেসবুক পেজ':'Facebook Page', '#1877f2','rgba(24,119,242,.12)',
                            '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>'],
                        ['https://www.instagram.com/ahl.al.bayt.a.s/', l==='bn'?'ইনস্টাগ্রাম':'Instagram', '#e1306c','rgba(225,48,108,.12)',
                            '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>'],
                        ['https://www.youtube.com/@Ahl_al-Bayt_a.s', l==='bn'?'ইউটিউব':'YouTube', '#ff0000','rgba(255,0,0,.12)',
                            '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23.495 6.205a3.007 3.007 0 00-2.088-2.088c-1.87-.501-9.396-.501-9.396-.501s-7.507-.01-9.396.501A3.007 3.007 0 00.527 6.205a31.247 31.247 0 00-.522 5.805 31.247 31.247 0 00.522 5.783 3.007 3.007 0 002.088 2.088c1.868.502 9.396.502 9.396.502s7.506 0 9.396-.502a3.007 3.007 0 002.088-2.088 31.247 31.247 0 00.5-5.783 31.247 31.247 0 00-.5-5.805zM9.609 15.601V8.408l6.264 3.602z"/></svg>'],
                        ['https://x.com/Ahl_al_Bayt_a_s', l==='bn'?'টুইটার (X)':'Twitter (X)', d?'#e7e9ea':'#0f172a','rgba(15,23,42,.08)',
                            '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.737-8.835L1.254 2.25H8.08l4.253 5.622 5.911-5.622zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>'],
                    ].map(([href,label,color,bg,icon])=>`
                    <a href="${href}" target="_blank" rel="noopener noreferrer"
                        aria-label="${label} (${l==='bn'?'নতুন ট্যাবে খুলবে':'opens in a new tab'})"
                        class="flex items-center gap-3 px-4 py-2.5 rounded-xl font-semibold text-sm transition-all hover:translate-x-1 hover:scale-[1.01]"
                        style="background:${bg};color:${color};border:1px solid ${color}28">
                        ${icon}
                        <span class="flex-1">${label}</span>
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>
                    </a>`).join('')}
                </div>
            </div>

        </div>
    </div>`;
}
// ============================================================================
// PAGE: BLOG
// ============================================================================
// ✓ renderBlogPage moved to blog.js

// ============================================================================
// DZX — PREMIUM READER LAYER (Dua / Ziyarat / Amal reader pages)
// Purely additive (2026-09-24). Shared by renderReadDuaPage (script-3-pages.js)
// and renderReadZiyaratPage / renderReadAmalPage (script-4-boot.js), which call
// the small render helpers below. Nothing here renames or alters any existing
// function; all styling lives in the `dzx-` block at the end of style.css.
//   • Reading preferences (Arabic size, show/hide transliteration & translation)
//     are stored in localStorage and applied as attributes on <html>
//     (data-reader-ar / data-reader-tr / data-reader-bn), so a tap on a toolbar
//     button never triggers render() — no scroll jump, no lost position.
//   • Own delegated click handler keyed on [data-dzx] — the big data-action
//     dispatcher (setupEventListeners) is untouched.
// ============================================================================
const DZX_AR_LEVELS = [82, 91, 100, 115, 132];   // % of the base Arabic size (index 2 = default)
const DZX_PREFS_KEY = 'ahlbayt_reader_prefs';
const dzxPrefs = { ar: 2, tr: true, bn: true };
(function dzxLoadPrefs() {
    try {
        const raw = JSON.parse(localStorage.getItem(DZX_PREFS_KEY) || 'null');
        if (raw && typeof raw === 'object') {
            if (Number.isInteger(raw.ar) && raw.ar >= 0 && raw.ar < DZX_AR_LEVELS.length) dzxPrefs.ar = raw.ar;
            if (typeof raw.tr === 'boolean') dzxPrefs.tr = raw.tr;
            if (typeof raw.bn === 'boolean') dzxPrefs.bn = raw.bn;
        }
    } catch (e) { /* storage blocked/corrupt — keep defaults */ }
})();
function dzxApplyPrefs() {
    const root = document.documentElement;
    root.setAttribute('data-reader-ar', String(dzxPrefs.ar));
    root.setAttribute('data-reader-tr', dzxPrefs.tr ? 'on' : 'off');
    root.setAttribute('data-reader-bn', dzxPrefs.bn ? 'on' : 'off');
}
function dzxSavePrefs() {
    try { localStorage.setItem(DZX_PREFS_KEY, JSON.stringify(dzxPrefs)); } catch (e) {}
}
dzxApplyPrefs();

const DZX_KIND = {
    dua:     { accent:'#059669', icon:'🤲' },
    ziyarat: { accent:'#b45309', icon:'☪️' },
    amal:    { accent:'#7c3aed', icon:'📿' },
};

// Decorative Bismillah line shown at the top of a reader's header card.
function dzxBismillah() {
    return `<div class="dzx-bismillah" aria-hidden="true"><span lang="ar">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</span></div>`;
}

// Extra reference chips (reference / compiler / reading time) — each shown only
// when the item actually has it, so entries without them render nothing.
function dzxReaderChips(item, d, l) {
    if (!item) return '';
    const chips = [];
    if (item.reference) chips.push(`<span class="dzx-chip">📖 ${sanitize(item.reference)}</span>`);
    if (item.compiler)  chips.push(`<span class="dzx-chip">✍️ ${sanitize(item.compiler)}</span>`);
    const mins = Number(item.readingTimeMin);
    if (mins > 0) {
        chips.push(`<span class="dzx-chip">⏱ ${l==='bn' ? toBengaliDigits(mins)+' মিনিট' : mins+' min read'}</span>`);
    }
    return chips.length ? `<div class="dzx-chips">${chips.join('')}</div>` : '';
}

// Sticky reading toolbar. kind: 'dua' | 'ziyarat' | 'amal'.
function dzxReaderToolbar(kind, d, l) {
    const k = DZX_KIND[kind] || DZX_KIND.dua;
    const pct = DZX_AR_LEVELS[dzxPrefs.ar];
    const pctLabel = l==='bn' ? toBengaliDigits(pct)+'%' : pct+'%';
    const t = (bn, en) => l==='bn' ? bn : en;
    const toggle = (key, on, bn, en) => `
        <button type="button" class="dzx-tb-btn dzx-tb-toggle" data-dzx="${key}" aria-pressed="${on}">
            <span class="dzx-tb-dot" aria-hidden="true"></span>${t(bn, en)}
        </button>`;
    return `
    <div class="dzx-toolbar" role="toolbar" aria-label="${t('পড়ার সেটিংস','Reading settings')}" style="--dzx-accent:${k.accent}">
        <div class="dzx-tb-group" role="group" aria-label="${t('আরবি লেখার আকার','Arabic text size')}">
            <button type="button" class="dzx-tb-btn dzx-tb-size" data-dzx="ar-dec" aria-label="${t('আরবি ছোট করুন','Smaller Arabic')}">A−</button>
            <span class="dzx-tb-level" aria-live="polite">${pctLabel}</span>
            <button type="button" class="dzx-tb-btn dzx-tb-size" data-dzx="ar-inc" aria-label="${t('আরবি বড় করুন','Larger Arabic')}">A+</button>
        </div>
        ${toggle('tr', dzxPrefs.tr, 'উচ্চারণ', 'Transliteration')}
        ${kind==='amal' ? '' : toggle('bn', dzxPrefs.bn, 'অনুবাদ', 'Translation')}
        ${kind==='dua' ? '' : `
        <button type="button" class="dzx-tb-btn tts-play-btn dzx-tb-listen" data-dzx="tts-all" title="${t('আরবি শুনুন','Play Arabic')}">
            <span class="tts-icon">▶</span> ${t('শুনুন','Listen')}
        </button>`}
    </div>`;
}

// Per-verse listen button (used only inside Ziyarat / Amal verse rows; the Dua
// reader already ships its own). Reads the verse text from state at click time
// via data-dzx-i, so no Arabic is ever embedded in an inline handler.
function dzxVerseTTS(i, l) {
    return `<button type="button" class="tts-play-btn dzx-verse-tts" data-dzx="tts-v" data-dzx-i="${i}"
        title="${l==='bn'?'আরবি শুনুন':'Play Arabic'}" aria-label="${l==='bn'?'এই অংশ শুনুন':'Listen to this verse'}"><span class="tts-icon">▶</span></button>`;
}

// Previous / Next within the same group (or category) as the open item.
function dzxNavPeers(kind, item) {
    let list = [];
    try {
        if (kind==='dua') {
            if (typeof duas==='undefined' || duas.indexOf(item) < 0) return null;   // custom dua → no nav
            list = duas.filter(x => x.category === item.category);
        } else if (kind==='ziyarat') {
            if (typeof ziyarats==='undefined' || ziyarats.indexOf(item) < 0) return null;
            list = item.group ? ziyarats.filter(x => x.group === item.group)
                              : ziyarats.filter(x => x.category === item.category);
        } else {
            if (typeof amals==='undefined' || amals.indexOf(item) < 0) return null;
            list = amals.filter(x => x.category === item.category);
        }
    } catch (e) { return null; }
    const pos = list.indexOf(item);
    if (pos < 0 || list.length < 2) return null;
    return { prev: pos > 0 ? list[pos-1] : null, next: pos < list.length-1 ? list[pos+1] : null, pos, total: list.length };
}
function dzxNavParam(kind, peer) {
    if (kind==='dua') return String(duas.indexOf(peer));
    return String(peer.id);
}
function dzxReaderNav(kind, item, d, l) {
    const peers = dzxNavPeers(kind, item);
    if (!peers || (!peers.prev && !peers.next)) return '';
    const k = DZX_KIND[kind] || DZX_KIND.dua;
    const title = p => sanitize(l==='bn' ? (p.titleBn||p.titleEn) : (p.titleEn||p.titleBn));
    const card = (peer, dir) => {
        if (!peer) return `<span class="dzx-nav-card dzx-nav-empty" aria-hidden="true"></span>`;
        const label = dir==='prev' ? (l==='bn'?'আগেরটি':'Previous') : (l==='bn'?'পরেরটি':'Next');
        return `<button type="button" class="dzx-nav-card dzx-nav-${dir}" data-dzx="nav" data-dzx-kind="${kind}" data-dzx-param="${sanitize(dzxNavParam(kind, peer))}">
            <span class="dzx-nav-label">${dir==='prev'?'←':''} ${label} ${dir==='next'?'→':''}</span>
            <span class="dzx-nav-title">${title(peer)}</span>
        </button>`;
    };
    const posLabel = l==='bn' ? `${toBengaliDigits(peers.pos+1)} / ${toBengaliDigits(peers.total)}` : `${peers.pos+1} / ${peers.total}`;
    return `
    <nav class="dzx-nav" aria-label="${l==='bn'?'একই বিভাগের অন্য কনটেন্ট':'More in this section'}" style="--dzx-accent:${k.accent}">
        ${card(peers.prev,'prev')}
        <span class="dzx-nav-pos" aria-hidden="true">${posLabel}</span>
        ${card(peers.next,'next')}
    </nav>`;
}

// One delegated listener for everything above. Does not use data-action, so the
// main dispatcher never sees these clicks.
document.addEventListener('click', function (e) {
    const el = e.target && e.target.closest ? e.target.closest('[data-dzx]') : null;
    if (!el) return;
    const act = el.getAttribute('data-dzx');
    const syncToolbar = () => {
        document.querySelectorAll('.dzx-tb-level').forEach(n => {
            const p = DZX_AR_LEVELS[dzxPrefs.ar];
            n.textContent = state.language==='bn' ? toBengaliDigits(p)+'%' : p+'%';
        });
        document.querySelectorAll('[data-dzx="tr"]').forEach(b => b.setAttribute('aria-pressed', String(dzxPrefs.tr)));
        document.querySelectorAll('[data-dzx="bn"]').forEach(b => b.setAttribute('aria-pressed', String(dzxPrefs.bn)));
    };
    if (act === 'ar-inc' || act === 'ar-dec') {
        dzxPrefs.ar = Math.max(0, Math.min(DZX_AR_LEVELS.length-1, dzxPrefs.ar + (act==='ar-inc' ? 1 : -1)));
        dzxApplyPrefs(); dzxSavePrefs(); syncToolbar(); return;
    }
    if (act === 'tr' || act === 'bn') {
        dzxPrefs[act] = !dzxPrefs[act];
        dzxApplyPrefs(); dzxSavePrefs(); syncToolbar(); return;
    }
    if (act === 'tts-v' || act === 'tts-all') {
        const item = state.currentPage==='readZiyarat' ? state.currentZiyarat
                   : state.currentPage==='readAmal'    ? state.currentAmal
                   : state.currentPage==='readDua'     ? state.currentDua : null;
        if (!item || !Array.isArray(item.verses)) return;
        let text = '';
        if (act === 'tts-v') {
            const v = item.verses[parseInt(el.getAttribute('data-dzx-i'), 10)];
            text = v && v.ar ? String(v.ar) : '';
        } else {
            text = item.verses.map(v => v && v.ar ? String(v.ar) : '').filter(Boolean).join(' ۝ ');
        }
        if (text && typeof tts !== 'undefined') tts.toggle(text);
        return;
    }
    if (act === 'nav') {
        const kind = el.getAttribute('data-dzx-kind');
        const param = el.getAttribute('data-dzx-param');
        // Keep "Back" pointing at the original list page instead of at the
        // reader we are leaving: pretend we are still on that list page when
        // the existing open-functions record state.previousPage.
        const orig = (state.previousPage && !/^read(Dua|Ziyarat|Amal)$/.test(state.previousPage)) ? state.previousPage : 'dua';
        if (typeof tts !== 'undefined' && tts._speaking) tts.stop();
        if (kind === 'dua') { state.currentPage = orig; readDua(param); }
        else if (kind === 'amal') { state.currentPage = orig; readAmal(param); }
        else if (kind === 'ziyarat') {
            const zitem = (typeof ziyarats!=='undefined' && ziyarats.find(x => String(x.id) === param))
                       || state.customZiyarat.find(x => String(x.id) === param);
            if (!zitem) return;
            state.currentZiyarat = zitem; state.previousPage = orig; state.currentPage = 'readZiyarat';
            window._ziyaratJustOpened = true;
            window.scrollTo(0, 0);
            if (typeof ensureZiyaratContent==='function' && !zitem.hasFullData) {
                render();
                ensureZiyaratContent(zitem).then(() => { if (state.currentZiyarat === zitem) render(); });
            } else { render(); }
        }
    }
});

// Keep the sticky toolbar flush under the real header height (it varies by
// breakpoint). --dzx-hdr has a 66px CSS fallback; this refines it. #main-header
// is re-created by render() but its height only changes with the viewport, so
// syncing on load, resize, and the first click/scroll is enough.
function dzxSyncHeaderHeight() {
    try {
        const h = document.getElementById('main-header');
        if (!h) return;
        const px = Math.round(h.getBoundingClientRect().height);
        if (px > 0) document.documentElement.style.setProperty('--dzx-hdr', (px - 1) + 'px');
    } catch (e) {}
}
window.addEventListener('resize', dzxSyncHeaderHeight, { passive: true });
window.addEventListener('load', function () { dzxSyncHeaderHeight(); setTimeout(dzxSyncHeaderHeight, 1200); });
document.addEventListener('click', dzxSyncHeaderHeight, { once: true, passive: true });
document.addEventListener('scroll', dzxSyncHeaderHeight, { once: true, passive: true });


// ============================================================================
// DZX — LIST VIEW MODE (Dua / Ziyarat / Amal list pages)   2026-09-27
// 'grid' (default, big visual cards) or 'list' (the original compact rows).
// Stored in localStorage and applied as <html data-dzx-view="…">; every grid
// rule in style.css is scoped to html[data-dzx-view="grid"], so 'list' is the
// untouched pre-existing look. Toggling never calls render().
// ============================================================================
const DZX_VIEW_KEY = 'ahlbayt_list_view';
let dzxListView = 'grid';
(function dzxLoadView() {
    try {
        const v = localStorage.getItem(DZX_VIEW_KEY);
        if (v === 'grid' || v === 'list') dzxListView = v;
    } catch (e) { /* storage blocked — keep default */ }
})();
function dzxApplyView() {
    document.documentElement.setAttribute('data-dzx-view', dzxListView);
}
dzxApplyView();
document.addEventListener('click', function (e) {
    const btn = e.target && e.target.closest ? e.target.closest('[data-dzx-view-btn]') : null;
    if (!btn) return;
    const v = btn.getAttribute('data-dzx-view-btn');
    if (v !== 'grid' && v !== 'list') return;
    dzxListView = v;
    try { localStorage.setItem(DZX_VIEW_KEY, v); } catch (err) {}
    dzxApplyView();
    document.querySelectorAll('[data-dzx-view-btn]').forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.getAttribute('data-dzx-view-btn') === v));
    });
});


// ============================================================================
// v263 — HOME (phones): quick-access row + 5-prayer strip inside the next-prayer banner
// ----------------------------------------------------------------------------
// Purely additive. Both blocks are CSS-gated (hmx- block at the end of style.css):
// the quick-access row shows only <=767px, the prayer strip only <1024px
// (the desktop sidebar already lists all five prayers). Nothing here renames or
// alters an existing function; the 1-second countdown (startNextPrayerCountdown)
// is untouched — the strip has its own light 15 s tick.
// ============================================================================
function hmxQuickAccess(d, l) {
    const bn = l === 'bn';
    const items = [
        ['dua',      '🤲', bn ? 'দোয়া'      : 'Dua',      '#059669'],
        ['tasbeeh',  '📿', bn ? 'তাসবিহ'    : 'Tasbeeh',  '#b45309'],
        ['qibla',    '🧭', bn ? 'কিবলা'     : 'Qibla',    '#9f1239'],
        ['calendar', '📅', bn ? 'ক্যালেন্ডার' : 'Calendar', '#4d7c0f'],
        ['imams',    '👑', bn ? 'ইমামগণ'    : 'Imams',    '#0f766e'],
        ['knowledgeCenter', '📚', bn ? 'জ্ঞান কেন্দ্র' : 'Knowledge', '#1d4ed8'],
        ['ramadan',  '🌙', bn ? 'রমজান'     : 'Ramadan',  '#7c3aed'],
        ['quiz',     '🧠', bn ? 'কুইজ'      : 'Quiz',     '#b45309'],
    ];
    return '<nav class="hmx-quick" aria-label="' + (bn ? 'দ্রুত অ্যাক্সেস' : 'Quick access') + '">'
        + items.map(function (it) {
            return '<button type="button" data-action="changePage" data-param="' + it[0] + '" class="hmx-q-item" style="--hq:' + it[3] + '">'
                + '<span class="hmx-q-ic" aria-hidden="true">' + hmxIcon(it[0], it[1]) + '</span>'
                + '<span class="hmx-q-lb">' + it[2] + '</span></button>';
        }).join('')
        + '</nav>';
}

// Today's five prayer times -> which one is next + how far we are between the previous and the next.
function hmxPrayerStripData() {
    const keys = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
    const now = new Date();
    const T = {};
    for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        try {
            const parts = String(state.prayerTimes[k]).split(' ');
            let hm = parts[0].split(':').map(Number);
            let h = hm[0], m = hm[1];
            if (isNaN(h) || isNaN(m)) return null;
            if (parts[1] === 'PM' && h !== 12) h += 12;
            if (parts[1] === 'AM' && h === 12) h = 0;
            const dt = new Date(now); dt.setHours(h, m, 0, 0);
            T[k] = { date: dt, h12: (hm[0] % 12) || 12, mm: String(m).padStart(2, '0') };
        } catch (e) { return null; }
    }
    let nextKey = null, prev = null, next = null;
    for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (T[k].date > now) { nextKey = k; next = T[k].date; break; }
        prev = T[k].date;
    }
    if (!nextKey) { nextKey = 'fajr'; next = new Date(T.fajr.date.getTime() + 86400000); prev = T.isha.date; }
    else if (!prev) { prev = new Date(T.isha.date.getTime() - 86400000); }
    let pct = (next - prev) > 0 ? ((now - prev) / (next - prev)) * 100 : 0;
    pct = Math.max(0, Math.min(100, Math.round(pct * 10) / 10));
    return { keys: keys, T: T, nextKey: nextKey, pct: pct };
}

function hmxPrayerStrip(d, l) {
    const s = hmxPrayerStripData();   // shows whenever the five times parse (the banner itself also counts down from default times when the fetch failed)
    if (!s) return '';
    const bn = l === 'bn';
    const cells = s.keys.map(function (k) {
        const tm = s.T[k].h12 + ':' + s.T[k].mm;
        return '<div class="hmx-ps-i' + (k === s.nextKey ? ' is-next' : '') + '" data-k="' + k + '"><span>' + t(k) + '</span><b>' + (bn ? toBengaliDigits(tm) : tm) + '</b></div>';
    }).join('');
    return '<div class="hmx-ps" id="hmx-ps"><div class="hmx-ps-bar" aria-hidden="true"><i id="hmx-ps-fill" style="width:' + s.pct + '%"></i></div><div class="hmx-ps-row">' + cells + '</div></div>';
}

function hmxPrayerStripTick() {
    try {
        const el = document.getElementById('hmx-ps');
        if (!el) return;
        const s = hmxPrayerStripData();
        if (!s) return;
        const f = document.getElementById('hmx-ps-fill');
        if (f) f.style.width = s.pct + '%';
        el.querySelectorAll('.hmx-ps-i').forEach(function (n) { n.classList.toggle('is-next', n.getAttribute('data-k') === s.nextKey); });
    } catch (e) { /* never let a cosmetic tick throw */ }
}
if (!window._hmxPsTimer) { window._hmxPsTimer = setInterval(hmxPrayerStripTick, 15000); }


// ============================================================================
// v266 — own SVG icon set (replaces emoji on the home feature cards + quick-access row)
// and the 14 Masumeen name strip. Additive: unknown keys fall back to the old emoji.
// ============================================================================
const HMX_ICONS = {
    imams:   '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 10H5z"/><path d="M5 21h14"/>',
    blog:    '<path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 013 3L8 19z"/><path d="M14 7l3 3"/>',
    knowledgeCenter: '<path d="M4 5.5A1.5 1.5 0 015.5 4H11v16H5.5A1.5 1.5 0 014 18.5z"/><path d="M20 5.5A1.5 1.5 0 0018.5 4H13v16h5.5a1.5 1.5 0 001.5-1.5z"/>',
    quiz:    '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.6a2.6 2.6 0 114.2 2.1c-.9.6-1.7 1.1-1.7 2.3"/><circle cx="12" cy="17" r=".7" fill="currentColor"/>',
    arabic:  '<path d="M5 7V5h14v2"/><path d="M12 5v14"/><path d="M9 19h6"/>',
    dua:     '<path d="M3 11c3.2 0 5.2 1.6 6.6 3.6L12 18l2.4-3.4C15.8 12.6 17.8 11 21 11"/><path d="M3 11c0 5 3.5 9 9 9s9-4 9-9"/><path d="M12 3v3M10.5 4.5h3"/>',
    playlists: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    tasbeeh: '<circle cx="12" cy="4.8" r="1.8"/><circle cx="18" cy="8" r="1.8"/><circle cx="19" cy="14.5" r="1.8"/><circle cx="14.5" cy="19.5" r="1.8"/><circle cx="8" cy="19" r="1.8"/><circle cx="4.6" cy="13.2" r="1.8"/><circle cx="6" cy="7.2" r="1.8"/>',
    asmaul:  '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
    qibla:   '<circle cx="12" cy="12" r="9"/><path d="M15.6 8.4l-2.1 5.1-5.1 2.1 2.1-5.1z"/>',
    ramadan: '<path d="M20 14.5A8.5 8.5 0 019.5 4 8.5 8.5 0 1020 14.5z"/><path d="M17 3.8l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7z"/>',
    khumsZakat: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8"/><path d="M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01" stroke-width="2.2"/>',
    worldMap: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9z"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    home:    '<path d="M3.5 11L12 4l8.5 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5.5h4V20"/>',
    bookmarks: '<path d="M6.5 3.5h11v17L12 16.5l-5.5 4z"/>',
    backup:  '<path d="M12 15V4M8 8l4-4 4 4"/><path d="M4 15v3.5A1.5 1.5 0 005.5 20h13a1.5 1.5 0 001.5-1.5V15"/>',
    about:   '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5"/><circle cx="12" cy="7.8" r=".8" fill="currentColor"/>',
    contact: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3.5 7l8.5 6 8.5-6"/>',
    familyTree: '<circle cx="12" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="19" r="2"/><path d="M12 7v5M12 12H6v5M12 12h6v5"/>',
    searchPage: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>',
    analytics: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>'
};
HMX_ICONS.ahlulBaytUnified = HMX_ICONS.imams;
function hmxIcon(key, fallback) {
    const g = HMX_ICONS[key];
    if (!g) return fallback || '';
    return '<svg class="hmx-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + g + '</svg>';
}

// 14 Masumeen name strip: the Arabic names are read from data/ahlul-bayt/masumeen.json (nothing typed here).
// If the file cannot be read the strip simply stays hidden.
window._hmxNames = window._hmxNames || null;
function hmxNamesMarkup(list) {
    const one = list.map(function (n) {
        return '<button type="button" class="hmx-nm" data-action="changePage" data-param="imams" lang="ar" dir="rtl">' + sanitize(n) + '</button>';
    }).join('<span class="hmx-nm-dot" aria-hidden="true">\u2726</span>');
    return '<div class="hmx-names-track">' + one + '<span class="hmx-nm-dot" aria-hidden="true">\u2726</span>' + one + '</div>';
}
function hmxNamesStrip(d, l) {
    const bn = l === 'bn';
    const label = bn ? '১৪ মাসুমের নাম' : 'The names of the Fourteen Infallibles';
    const inner = window._hmxNames ? hmxNamesMarkup(window._hmxNames) : '';
    if (!window._hmxNames && !window._hmxNamesLoading) {
        window._hmxNamesLoading = true;
        fetch('data/ahlul-bayt/masumeen.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
            if (!j) return;
            const all = [].concat(j.masumeen || [], j.imams || []).map(function (x) { return x && x.arabicName; }).filter(Boolean);
            if (all.length < 2) return;
            window._hmxNames = all;
            const el = document.getElementById('hmx-names');
            if (el) { el.innerHTML = hmxNamesMarkup(all); el.hidden = false; }
        }).catch(function () {}).then(function () { window._hmxNamesLoading = false; });
    }
    return '<div class="hmx-names" id="hmx-names" role="region" aria-label="' + label + '"' + (inner ? '' : ' hidden') + '>' + inner + '</div>';
}
