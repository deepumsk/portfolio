/**
 * "Ask me" prompt navigation for the hero section.
 *
 * Visitors type a request ("show me your AI projects", "how can I contact
 * you?") and are taken to the matching section, portfolio filter or project
 * page. Matching runs entirely in the browser: the request is normalised,
 * compared against keyword lists (with small typo tolerance) and the
 * best-scoring destination wins.
 */
(function($) {
  "use strict";

  // Read the About highlights row (10+, 0→1, HFI, AI) in "tell me more"
  // (off at the owner's request)
  var READ_ABOUT_HIGHLIGHTS = false;

  // On the home page sections can be scrolled to directly; on project
  // detail pages the same requests link back to index.html#section.
  // Page names the island pill cycles through: “Hey Sandeep” open About…
  var FACE_PAGES = ['About', 'Experience', 'Portfolio', 'Skills', 'Certificates', 'Contact'];
  var facePage = 0;

  var IS_HOME = !!document.getElementById('hero') && !!document.getElementById('portfolio');

  // Words that signal the visitor is asking about projects / work samples.
  // Filters and some projects only count when one of these is present, so
  // "Responsible AI" goes to About while "AI projects" goes to the portfolio.
  var PORTFOLIO_CONTEXT = ['work', 'works', 'project', 'projects', 'portfolio', 'case', 'cases',
    'case study', 'case studies', 'sample', 'samples', 'designs', 'show', 'see', 'example',
    'examples', 'app', 'apps', 'screens'];

  // Destinations. `kw` always counts; `ctx` only counts with PORTFOLIO_CONTEXT.
  var DESTINATIONS = [
    { type: 'section', target: 'hero', label: 'Home',
      kw: ['home', 'top', 'start', 'beginning', 'main page'] },
    { type: 'section', target: 'about', label: 'About',
      exact: ['about', 'about me', 'about you'],
      kw: ['about you', 'about yourself', 'about sandeep', 'about him', 'who are you', 'who is', 'yourself', 'bio', 'background', 'summary', 'introduce',
        'introduction', 'profile', 'what you bring', 'what do you bring', 'strengths', 'strength',
        'responsible ai', 'human in the loop', 'approach', 'philosophy', 'what do you do', 'overview'] },
    { type: 'section', target: 'facts', label: 'Certificates',
      kw: ['certificate', 'certificates', 'certification', 'certifications', 'certified', 'credential',
        'credentials', 'cua', 'hfi', 'usability analyst', 'usability architect', 'ccba', 'business analysis', 'rai', 'garp',
        'risk and ai', 'product management certification', 'interaction designer', 'qualifications',
        'simplilearn', 'ux labs'] },
    { type: 'section', target: 'skills', label: 'Skills',
      kw: ['skill', 'skills', 'tool', 'tools', 'figma', 'figma make', 'builder', 'builder io',
        'palantir', 'foundry', 'adobe', 'xd', 'invision', 'photoshop', 'illustrator', 'after effects',
        'wireframing', 'prototyping', 'design systems', 'expertise', 'capabilities', 'software',
        'usability testing', 'research methods', 'data visualization'] },
    { type: 'section', target: 'experience', label: 'Professional Experience',
      kw: ['experience', 'work history', 'career', 'job', 'jobs', 'employment', 'employer', 'employers',
        'companies', 'company', 'roles', 'role', 'cbre', 'agility', 'kofax', 'tungsten', 'kony', 'temenos',
        'alten', 'calsoft', 'vsplash', 'lart', 'worked', 'where have you worked', 'years', 'current job',
        'work at', 'worked at', 'work for', 'worked for', 'job at', 'role at', 'do at', 'did at'] },
    { type: 'section', target: 'education', label: 'Education',
      kw: ['education', 'degree', 'university', 'college', 'diploma', 'study', 'studied', 'bcom',
        'b com', 'commerce', 'swinburne', 'sae', 'arena', 'alagappa', 'school'] },
    { type: 'section', target: 'portfolio', label: 'Portfolio',
      kw: ['portfolio', 'projects', 'case study', 'case studies', 'work samples',
        'showcase', 'your work', 'show me your work', 'designs',
        // the welcome popup tells visitors to say "open gallery"
        'gallery', 'galleries', 'work gallery', 'project gallery', 'design gallery'] },
    { type: 'section', target: 'Testimonials', label: 'Kudos & Honors',
      kw: ['award', 'awards', 'honor', 'honors', 'honours', 'kudos', 'recognition', 'testimonial',
        'testimonials', 'recommendation', 'recommendations', 'feedback', 'reviews', 'praise',
        'circle of excellence', 'performance excellence', 'achievement', 'achievements', 'references'] },
    { type: 'section', target: 'contact', label: 'Contact',
      kw: ['contact', 'hire', 'hiring', 'email', 'mail', 'phone', 'call', 'reach', 'reach out',
        'connect', 'get in touch', 'linkedin', 'message', 'talk', 'location', 'where are you',
        'hyderabad', 'available', 'availability', 'number'] },
    { type: 'resume', target: 'contact', label: 'Download Resume',
      kw: ['resume', 'cv', 'download', 'curriculum vitae', 'pdf'] },

    // Portfolio filters
    { type: 'filter', target: '.filter-ai', label: 'AI Product Design projects',
      kw: ['ai product design', 'ai product designs', 'ai product', 'ai products', 'ai design', 'ai designs',
        'ai projects', 'ai project', 'ai work', 'ai design work', 'ai case study', 'ai case studies', 'ai portfolio'],
      ctx: ['ai', 'artificial intelligence', 'machine learning', 'genai', 'llm'] },
    { type: 'filter', target: '.filter-app', label: 'Product Designs',
      kw: ['product design', 'ux projects', 'ux work', 'ux case study', 'ux case studies', 'product design projects', 'product designs'],
      ctx: ['ux', 'user experience', 'product design', 'interaction'] },
    { type: 'filter', target: '.filter-card', label: 'User Interface projects',
      kw: ['user interface', 'user interfaces', 'ui projects', 'ui work', 'ui designs', 'visual design'],
      ctx: ['ui', 'user interface', 'interface', 'visual'] },
    { type: 'filter', target: '.filter-web', label: 'Web & Graphic projects',
      kw: ['web and graphic', 'web and graphics', 'web graphic', 'web and graphic design', 'web and graphic projects',
        'graphic design', 'graphics', 'web design', 'branding'],
      ctx: ['web', 'graphic', 'graphics', 'website', 'banner', 'print'] },

    // Individual projects (open their detail page)
    { type: 'page', target: 'Westerdigital.html', label: 'Western Digital – Signed Simply',
      kw: ['western digital', 'signed simply'] },
    { type: 'page', target: 'DataPortal.html', label: 'Data Portal',
      kw: ['data portal', 'dataportal', 'data onboarding'], ctx: ['ai', 'data', 'onboarding'] },
    // AI project page: copy, fill in and uncomment so the voice and the
    // prompt can open it ("open the AI assistant")
    // { type: 'page', target: '[Your-AI-Project].html', label: '[AI Product Name]',
    //   kw: ['[ai product name]', '[short name]'], ctx: ['ai', 'artificial intelligence'] },
    { type: 'page', target: 'KMC.html', label: 'Kofax Mobile Capture',
      kw: ['kofax mobile capture', 'mobile capture', 'kmc'], ctx: ['kofax', 'capture'] },
    { type: 'page', target: 'Janasena.html', label: 'JanaSena Party',
      kw: ['janasena', 'jana sena'] },
    { type: 'page', target: 'Mircofx.html', label: 'Micro FX',
      kw: ['micro fx', 'microfx'] },
    { type: 'page', target: 'Parking.html', label: 'Parking Management',
      kw: ['parking', 'parking management'] },
    { type: 'page', target: 'Vintage.html', label: 'Vintage Resorts',
      kw: ['vintage', 'vintage resorts', 'resort', 'resorts'] },
    { type: 'page', target: 'Fitness.html', label: 'Fitness Pro',
      kw: ['fitness', 'fitness pro', 'gym'] },
    { type: 'page', target: 'Deutsche.html', label: 'Deutsche Bank',
      kw: ['deutsche', 'deutsche bank', 'banking app'] },
    { type: 'page', target: 'bejeweledblitz.html', label: 'Bejeweled Blitz',
      kw: ['bejeweled', 'bejeweled blitz'] },
    { type: 'page', target: 'WashingtonCertification.html', label: 'Washington Certification Services',
      kw: ['washington', 'washington certification'] },
    { type: 'page', target: 'COP.html', label: 'Customer Operating Procedure',
      kw: ['customer operating procedure', 'cop'] },
    { type: 'page', target: 'Deerhunter.html', label: 'Deer Hunter',
      kw: ['deer hunter', 'deerhunter', 'deer'] },
    { type: 'page', target: 'Nonstopballs.html', label: 'Nonstop Balls',
      kw: ['nonstop balls', 'non stop balls', 'nonstop'] },
    { type: 'page', target: 'WD.html', label: 'Graphics (Aguva)',
      kw: ['aguva'] }
  ];

  // Requests that match several projects get a list of choices instead.
  var GROUPS = [
    { kw: ['game', 'games', 'gaming', 'game ux', 'game design'], label: 'Here are the game projects:',
      items: ['bejeweledblitz.html', 'Deerhunter.html', 'Nonstopballs.html'] },
    { kw: ['mobile', 'mobile apps', 'mobile app', 'ios', 'android'], label: 'Here are some mobile app projects:',
      items: ['Westerdigital.html', 'KMC.html', 'Janasena.html', 'Fitness.html', 'Deutsche.html'] }
  ];

  var STOP_WORDS = ['i', 'me', 'my', 'you', 'your', 'yours', 'the', 'a', 'an', 'to', 'of', 'and', 'or',
    'for', 'in', 'on', 'at', 'is', 'are', 'can', 'could', 'would', 'please', 'want', 'like', 'take',
    'go', 'open', 'tell', 'about', 'show', 'see', 'view', 'find', 'what', 'how', 'do', 'does', 'have',
    'with', 'sandeep', 'some', 'any', 'all', 'more', 'let', 'lets', 'us', 'it', 'this', 'that', 'there'];

  function normalise(text) {
    return ' ' + text.toLowerCase()
      .replace(/[’']/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim() + ' ';
  }

  // Levenshtein distance, capped for speed (only used on single words).
  function distance(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 3;
    var prev = [], cur, i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur = [i];
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[b.length];
  }

  // Does the (normalised) query contain this keyword? Single long words also
  // match with a small typo ("certficates", "experiance").
  function has(query, words, keyword) {
    var k = normalise(keyword);
    if (query.indexOf(k) !== -1) return true;
    var bare = k.trim();
    if (bare.indexOf(' ') !== -1 || bare.length < 6) return false;
    var allowed = bare.length >= 9 ? 2 : 1;
    for (var i = 0; i < words.length; i++) {
      if (words[i].length >= 5 && distance(words[i], bare) <= allowed) return true;
    }
    return false;
  }

  function score(query, words, list) {
    var total = 0;
    (list || []).forEach(function(k) {
      // Longer phrases are stronger signals than single words
      if (has(query, words, k)) total += k.split(' ').length + 1;
    });
    return total;
  }

  function findPage(file) {
    for (var i = 0; i < DESTINATIONS.length; i++) {
      if (DESTINATIONS[i].target === file) return DESTINATIONS[i];
    }
    return null;
  }

  function interpret(text) {
    var query = normalise(text);
    var words = query.trim().split(' ').filter(function(w) {
      return w && STOP_WORDS.indexOf(w) === -1;
    });
    var portfolioContext = score(query, words, PORTFOLIO_CONTEXT) > 0;

    // A bare section name ("about", "about me") goes straight there
    for (var i = 0; i < DESTINATIONS.length; i++) {
      var exact = DESTINATIONS[i].exact || [];
      for (var j = 0; j < exact.length; j++) {
        if (query === normalise(exact[j])) return { dest: DESTINATIONS[i], score: 99, exact: true };
      }
    }

    var best = null, bestScore = 0;
    DESTINATIONS.forEach(function(dest) {
      var s = score(query, words, dest.kw);
      if (portfolioContext) s += score(query, words, dest.ctx);
      // Prefer the most specific destination when scores tie
      if (dest.type === 'filter' || dest.type === 'page') s += s > 0 ? 0.5 : 0;
      if (s > bestScore) { best = dest; bestScore = s; }
    });

    var group = null, groupScore = 0;
    GROUPS.forEach(function(g) {
      // Groups are more specific than a broad filter, so they get a small edge
      var s = score(query, words, g.kw);
      if (s > 0) s += 1;
      if (s > groupScore) { group = g; groupScore = s; }
    });
    if (group && groupScore >= bestScore) return { group: group, score: groupScore };

    return best ? { dest: best, score: bestScore } : null;
  }

  // ---------- Actions ----------

  // Page position from layout, ignoring CSS transforms (fade-in animations
  // shift elements until they have played, which would throw the scroll off)
  function layoutTop(el) {
    var top = 0;
    while (el) {
      top += el.offsetTop;
      el = el.offsetParent;
    }
    return top;
  }

  function scrollTo(id, done) {
    var el = $('#' + id);
    if (!el.length) return;
    var gap = el.is('section') ? 0 : 24;
    var finished = false;
    $('html, body').stop().animate({ scrollTop: Math.max(0, layoutTop(el[0]) - gap) }, 1200, 'easeInOutExpo', function() {
      // Runs once per animated element (html and body): act only once
      if (finished) return;
      finished = true;
      flash(el);
      if (done) done();
    });
  }

  function flash(el) {
    el.removeClass('prompt-flash');
    void el[0].offsetWidth; // restart the animation
    el.addClass('prompt-flash');
    setTimeout(function() { el.removeClass('prompt-flash'); }, 1800);
  }

  function escapeHtml(text) {
    return String(text).replace(/[&<>"]/g, function(c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  var ARROW = '<i class="bx bx-right-arrow-alt"></i> ';

  // ---------- Voice: an always-on mic ----------
  //
  // One tap turns the mic on and it stays on: every request the visitor says
  // is acted on, and the answer is read aloud. It only turns off when they say
  // "stop" or press the red mic button again. While an answer is being read,
  // listening pauses so the page doesn't hear its own voice.
  //
  // Inside the claude.ai artifact viewer the page uses the platform's
  // `dictation` (speech to text) and `tts` (reading aloud) capabilities; on
  // the live site it uses the browser's Web Speech API (Chrome, Edge, Safari).
  // Where neither exists (e.g. Firefox) the mic stays hidden.
  var Voice = (function() {
    var NativeRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    var chats = [];
    var dictation = null; // platform dictation namespace, when offered
    var tts = null;       // platform reading-aloud namespace, when offered
    var ttsAllowed = true;

    var session = null;   // { chat } while the mic is on
    var recognition = null;
    var pausedForSpeech = false;
    var restartTries = 0;
    var heard = '';
    var phraseTimer = null;
    var speakingChat = null;
    var activeUtterance = null;
    var ttsLine = null;

    // "Hey Sandeep" wake word: an opt-in quiet listening mode. Nothing heard is
    // acted on until the wake phrase; then the full voice assistant switches on.
    var wakeOn = false;
    // On by default; a visitor who switches it off in the menu stays off
    try { wakeOn = window.localStorage.getItem('promptNavWake') !== 'off'; } catch (e) { wakeOn = true; }
    var wakeBlocked = false;     // the browser refused the mic for quiet listening: don't nag
    var wakeListening = false;   // the mic is actually waiting for the phrase
    var wakeBuffer = '';         // last words heard while waiting (the phrase can arrive in pieces)
    var wakeResult = -1;         // the recognition piece that woke the mic (Chrome)
    var WAKE = /(^| )(hey|hi|hello|ok|okay|hay|hai|he|a|8)( there)? (sandeep|sandeeps|sandip|sundeep|sundip|sandeepa|sandheep|sendeep|sandeep's|san deep|sun deep|son deep|sand deep|sun dip|san dip|sandy|sandy p|sundae)( |$)/;   // maps the platform voice's line events to pieces
    var cancelled = false;
    var ignoreMic = false; // just after a reading, the mic may still hear its tail
    var speechGen = 0;     // each reading's id: a newer one silences older ones
    var lastSpoken = '';   // what was read last, to recognise its echo
    var lastSpokenEnd = 0;
    var recentPieces = [];  // the sentence being read now and the one before
    var bestVoice = null;

    // While an answer is being read the mic keeps listening, but only for
    // "stop": anything else it hears then is most likely the answer itself.
    var STOP_WHILE_READING = /(^| )(stop|stop it|stop reading|stop talking|be quiet|quiet please|thats enough|enough)( please| now)? $/;

    // Heard something while reading: is it the visitor, or the answer's echo?
    // Short phrases that are a request ("experience", "open LinkedIn") count
    // as the visitor; longer ones count unless they mostly repeat what is
    // being read.
    function visitorSpoke(transcript) {
      var words = normalise(transcript || '').trim().split(' ').filter(Boolean);
      if (!words.length) return false;
      if (words.length <= 4) {
        // The echo of the sentence playing right now is not the visitor
        var recent = ' ' + normalise(recentPieces.join(' ')).trim() + ' ';
        if (recent.indexOf(' ' + words.join(' ') + ' ') !== -1) return false;
        var chat = current();
        return ENDINGS.test(normalise(transcript)) || CLOSE.test(normalise(transcript)) ||
          !!scrollCommand(transcript) || !!interpret(transcript) || MORE.test(normalise(transcript)) ||
          !!matchLink(transcript, (chat && chat.currentLinks) || []);
      }
      var spoken = ' ' + normalise(lastSpoken).trim() + ' ';
      var echoed = words.filter(function(w) { return spoken.indexOf(' ' + w + ' ') !== -1; }).length;
      return echoed / words.length < 0.6;
    }

    // The visitor asked for something mid-reading: stop and do it
    function interruptWith(transcript) {
      stopSpeaking();
      heard = '';
      clearTimeout(phraseTimer);
      command(transcript);
    }

    function saysStop(transcript) {
      return STOP_WHILE_READING.test(normalise(transcript || ''));
    }

    // Reading stopped by voice: keep the mic on for the next request
    function bargeIn() {
      stopSpeaking();
      heard = '';
      clearTimeout(phraseTimer);
      var chat = current();
      if (!chat) return;
      chat.input.value = '';
      var hint = chat.reply.querySelector('.convo-hint');
      var msg = 'Stopped reading. The mic is still on: say your next request, or say “stop” again to turn it off.';
      if (hint && !chat.reply.hidden) hint.innerHTML = '<i class="bx bx-microphone"></i> ' + escapeHtml(msg);
      else chat.say('<i class="bx bx-microphone"></i> ' + escapeHtml(msg), true);
    }

    // Only a male voice reads (it is Sandeep talking). Browsers don't say a
    // voice's gender, so it is known from the voice's name.
    var MALE_VOICE = /\bmale\b|\b(guy|andrew|brian|christopher|eric|roger|steffan|davis|tony|jason|ryan|thomas|oliver|prabhat|william|liam|mitchell|connor|luke|wayne|sam|abeo|chilemba|elimu|asad|kofi|david|mark|george|ravi|james|richard|sean|alex|daniel|fred|tom|aaron|arthur|gordon|lee|rishi|reed|rocko|eddy|grandpa|ralph|albert|junior|bruce|evan|nathan|noah|aditya|arjun|madhur|prakash)\b|en-us-x-(iol|iom|tpd)|en-gb-x-(gbb|gbd|rjs)|en-in-x-end|en-au-x-(aub|aud)/i;
    var FEMALE_VOICE = /female|woman|\b(samantha|aria|jenny|ava|allison|serena|karen|moira|libby|sonia|zira|susan|hazel|heera|neerja|natasha|clara|emma|michelle|ana|jane|nancy|sara|amber|ashley|cora|elizabeth|monica|tessa|fiona|victoria|veena|kate|serena|martha|nicky|zoe|joanna|salli|kimberly|kendra|ivy|amy|olivia|swara|kalpana|lekha)\b|google us english$|google uk english female/i;
    function isMaleVoice(v) {
      // Android names its voices by language only ("English United States");
      // the voice id (en-us-x-iom-local) tells which one is male
      var id = v.name + ' ' + (v.voiceURI || '');
      return MALE_VOICE.test(id) && !FEMALE_VOICE.test(id);
    }

    // Choose the clearest English male voice the browser offers
    function pickVoice() {
      if (!window.speechSynthesis) return;
      var best = null, bestScore = -1;
      window.speechSynthesis.getVoices().forEach(function(v) {
        if (!/^en(-|_|$)/i.test(v.lang) || !isMaleVoice(v)) return;
        var s = 10;
        if (/^en[-_](US|GB|IN|AU)/i.test(v.lang)) s += 3;
        if (/^en[-_]IN/i.test(v.lang)) s += 2;
        // Neural voices sound like a person: Edge "Online (Natural)", Chrome's
        // Google voices, Apple's Enhanced, Premium and Siri voices
        if (/natural|neural|online/i.test(v.name)) s += 12;
        if (/premium|enhanced|siri/i.test(v.name)) s += 10;
        if (/google/i.test(v.name)) s += 6;
        // Older desktop and novelty voices sound robotic
        if (/desktop|espeak|\b(fred|ralph|albert|bruce|junior|grandpa|rocko|eddy|reed|zarvox|trinoids|bahh|boing|bubbles|whisper|cellos|organ|jester|wobble)\b/i.test(v.name)) s -= 8;
        if (v.localService === false) s += 1;
        if (v.default) s += 1;
        if (s > bestScore) { best = v; bestScore = s; }
      });
      bestVoice = best;
    }
    function hasMaleVoice() {
      if (!bestVoice) pickVoice();
      return !!bestVoice;
    }
    if (window.speechSynthesis) {
      pickVoice();
      if ('onvoiceschanged' in window.speechSynthesis) {
        window.speechSynthesis.addEventListener('voiceschanged', pickVoice);
      }
    }

    function available() {
      return !!(dictation || NativeRecognition);
    }

    // The chat on screen: the hero hands over to the dock once it scrolls away
    function current() {
      if (!session) return null;
      return session.chat.handoff ? session.chat.handoff() : session.chat;
    }

    function refresh() {
      chats.forEach(function(chat) {
        chat.mic.hidden = !available();
        var on = !!session;
        chat.mic.classList.toggle('is-listening', on && !speakingChat);
        chat.mic.classList.toggle('is-on', on);
        // Reading aloud drives every voice animation, with the mic on or off
        chat.mic.classList.toggle('is-speaking', !!speakingChat);
        chat.mic.setAttribute('aria-pressed', on ? 'true' : 'false');
        chat.mic.setAttribute('aria-label', on ? 'Turn the microphone off' : 'Turn the microphone on');
        chat.mic.querySelector('i').className = 'bx ' + (on ? 'bx-stop' : 'bx-microphone');
        if (!chat.input.getAttribute('data-idle-placeholder')) {
          chat.input.setAttribute('data-idle-placeholder', chat.input.placeholder);
        }
        var waiting = !on && wakeOn && wakeListening;
        chat.mic.classList.toggle('is-waiting', waiting);
        chat.input.placeholder = on ? (speakingChat ? 'Reading… say “stop” to stop' :
          'Listening… say a request, or “stop”') :
          waiting ? 'Hey Sandeep open + page name…' : chat.input.getAttribute('data-idle-placeholder');
        var face = chat.form.querySelector('.island-face span');
        // Wake word on: the pill hints the wake word plus "open <page>", with the
        // page name changing every few seconds. Otherwise it reads "Ask Sandeep anything".
        var mode = wakeOn && available() && !on ? 'wake' : 'ask';
        if (face && face.getAttribute('data-mode') !== mode) {
          face.setAttribute('data-mode', mode);
          face.innerHTML = mode === 'wake' ?
            '<b class="face-wake">“Hey Sandeep”</b> open <em class="face-page">' + FACE_PAGES[facePage] + '</em>' :
            'Ask Sandeep anything';
        }
      });
      $('.chat-wake').attr('aria-checked', wakeOn ? 'true' : 'false').toggleClass('is-on', wakeOn)
        .prop('hidden', !available());
    }

    function notice(chat, message) {
      if (chat) chat.toast('<i class="bx bx-microphone-off"></i> ' + message);
    }

    // The chat on screen: the docked island, or the hero prompt while it shows
    function onScreenChat() {
      for (var i = 0; i < chats.length; i++) {
        var dockEl = chats[i].form.closest('.chat-dock');
        if (dockEl && !dockEl.classList.contains('is-hidden')) return chats[i];
      }
      for (var k = 0; k < chats.length; k++) {
        if (!chats[k].form.closest('.chat-dock')) return chats[k];
      }
      return chats[0];
    }

    // Heard while waiting: is it "Hey Sandeep …"? Then wake up and act on the rest
    // `interim`: words still being heard. Then the mic turns on at once and
    // the finished words arrive as an ordinary request ("Hey Sandeep, open
    // portfolio"; just "Hey Sandeep" gets "Yes? What would you like to see?").
    function wakeCheck(text, interim) {
      if (interim) {
        var now = normalise(wakeBuffer + ' ' + text);
        if (!WAKE.test(now)) return false;
        wakeBuffer = '';
        if (speakingChat) stopSpeaking();
        ignoreMic = false;
        begin(onScreenChat());
        return true;
      }
      wakeBuffer = (wakeBuffer + ' ' + text).trim().split(/\s+/).slice(-12).join(' ');
      var heardText = normalise(wakeBuffer);
      var m = heardText.match(WAKE);
      if (!m) return false;
      wakeBuffer = '';
      var rest = heardText.slice(m.index + m[0].length).trim();
      var chat = onScreenChat();
      if (speakingChat) stopSpeaking(); // cut a goodbye short
      ignoreMic = false;
      begin(chat);
      if (rest) {
        command(rest);
      } else {
        chat.toast('<i class="bx bx-microphone"></i> Hi! What would you like to see?');
        speak(chat, 'Hi! What would you like to see?');
      }
      return true;
    }

    // A whole request was heard: act on it
    function command(text) {
      text = (text || '').trim();
      var chat = current();
      if (!text || !chat) return;
      // "Hey Sandeep …" while already talking: drop the greeting, keep the request
      var woke = normalise(text).match(WAKE);
      if (woke && woke.index === 0) {
        text = normalise(text).slice(woke[0].length).trim();
        if (!text) {
          chat.toast('<i class="bx bx-microphone"></i> Yes? What would you like to see?');
          speak(chat, 'Yes? What would you like to see?');
          return;
        }
      }
      // "stop stop", "open open portfolio": a repeated word counts once
      text = text.replace(/\b(\w+)(\s+\1\b)+/gi, '$1');
      // A late echo of the answer just read is not a request. Only longer
      // phrases count as echoes: short commands the answer suggested ("open
      // the first link", "experience") are what the visitor is meant to say.
      if (Date.now() - lastSpokenEnd < 3000 && text.split(/\s+/).length >= 5 &&
          normalise(lastSpoken).indexOf(normalise(text)) !== -1) return;
      chat.input.value = text;
      chat.handle(text, true);
    }

    function showInterim(text) {
      var chat = current();
      if (chat) chat.input.value = text.trim();
    }

    // ---- browser recognition (live site) ----
    function startRecognition() {
      if ((!session && !wakeOn) || pausedForSpeech) return;
      try {
        recognition.start();
      } catch (e) { /* already running */ }
    }

    function makeRecognition() {
      var r = new NativeRecognition();
      // The site is in English: listen in English (the visitor's own English
      // variant when the browser has one, so accents are understood)
      r.lang = /^en\b/i.test(navigator.language || '') ? navigator.language : 'en-US';
      // Chrome on Android repeats earlier words in continuous mode ("open open
      // portfolio"), so there it listens one phrase at a time; onend starts
      // it again straight away
      r.continuous = !/Android/i.test(navigator.userAgent);
      r.interimResults = true;
      r.maxAlternatives = 1;
      r.onresult = function(e) {
        var last = e.results[e.results.length - 1];
        var latest = last[0].transcript;
        if (!session) {
          // Waiting for "Hey Sandeep": ignore everything else. The page never
          // says the phrase itself, so hearing it is always the visitor, even
          // while a goodbye is still being read. Chrome can finish one piece
          // and start the next in the same update, so every piece is checked;
          // the phrase wakes the mic as soon as it is heard, finished or not.
          if (!wakeOn) return;
          var done = '', going = '';
          for (var w = e.resultIndex; w < e.results.length; w++) {
            if (e.results[w].isFinal) done += ' ' + e.results[w][0].transcript;
            else going += ' ' + e.results[w][0].transcript;
          }
          if (going.trim() && wakeCheck(done + ' ' + going, true)) {
            // The finished words of this same piece come next, as a request
            wakeResult = e.resultIndex;
            return;
          }
          if (done.trim()) wakeCheck(done);
          return;
        }
        if (speakingChat || ignoreMic) {
          if (!speakingChat) return;
          if (saysStop(latest)) bargeIn();
          else if (last.isFinal && visitorSpoke(latest)) interruptWith(latest);
          return;
        }
        var interim = '';
        var from = wakeResult >= 0 ? Math.min(wakeResult, e.resultIndex) : e.resultIndex;
        wakeResult = -1;
        for (var i = from; i < e.results.length; i++) {
          if (e.results[i].isFinal) {
            heard += ' ' + e.results[i][0].transcript;
          } else {
            interim += e.results[i][0].transcript;
          }
        }
        showInterim(heard + ' ' + interim);
        clearTimeout(phraseTimer);
        if (heard.trim() && !interim) {
          // A short pause after the last words ends the request
          phraseTimer = setTimeout(function() {
            var said = heard;
            heard = '';
            command(said);
          }, 700);
        }
      };
      r.onerror = function(e) {
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
          if (!session) {
            // Quiet listening for "Hey Sandeep" was refused (no permission yet,
            // or the visitor said no): try again only after a tap or keypress
            wakeListening = false;
            wakeBlocked = true;
            refresh();
            armFirstInteraction();
            return;
          }
          var chat = current() || onScreenChat();
          end();
          notice(chat, 'Microphone access is blocked. Allow it in your browser, or type your request.');
        }
        // no-speech, aborted, network: the mic just carries on (onend restarts it)
      };
      r.onstart = function() {
        restartTries = 0;
        if (wakeOn && !wakeListening) {
          wakeListening = true;
          refresh();
        }
      };
      r.onend = function() {
        if ((!session && !wakeOn) || pausedForSpeech) return;
        // Browsers end recognition after a silence: start again while the mic is on
        if (++restartTries > 5) {
          var chat = current();
          end();
          notice(chat, 'The microphone stopped. Tap it to turn it back on.');
          return;
        }
        setTimeout(startRecognition, 250);
      };
      return r;
    }

    // ---- platform dictation (claude.ai viewer) ----
    function wireDictation(d) {
      dictation = d;
      d.onPartial(function(e) {
        if (!e.text) return;
        // Waiting for "Hey Sandeep": wake as soon as it is heard
        if (!session) {
          if (wakeOn && wakeListening) wakeCheck(e.text, true);
          return;
        }
        if (speakingChat || ignoreMic) {
          if (speakingChat && saysStop(e.text)) bargeIn();
          return;
        }
        showInterim(heard + ' ' + e.text);
      });
      d.onFinal(function(e) {
        if (!session) {
          if (wakeOn && wakeListening) wakeCheck(e.text);
          return;
        }
        if (speakingChat || ignoreMic) {
          if (!speakingChat) return;
          if (saysStop(e.text)) bargeIn();
          else if (visitorSpoke(e.text)) interruptWith(e.text);
          return;
        }
        heard += e.text;
        showInterim(heard);
        clearTimeout(phraseTimer);
        phraseTimer = setTimeout(function() {
          var said = heard;
          heard = '';
          command(said);
        }, 1200);
      });
      d.onState(function(e) {
        if (e.state === 'listening' && wakeOn && !session && !wakeListening) {
          wakeListening = true;
          refresh();
        }
        if (e.state === 'listening') dictationRestarts = 0;
        if (e.state === 'idle' && !session) {
          // The platform stopped the quiet listening (a silence, an error, the
          // tab hidden): start it again, or on the next tap if it needs one
          wakeListening = false;
          refresh();
          rewakeDictation(e.reason);
          return;
        }
        if (e.state !== 'idle' || !session) return;
        wakeListening = false;
        // The platform ended it (its Stop button, the tab hidden, an error)
        var chat = current();
        session = null;
        refresh();
        var why = {
          not_granted: 'Microphone access is off. You can still type your request.',
          unavailable: 'Voice input isn’t available here. You can still type your request.',
          rate_limited: 'Voice input is busy right now. Try again in a moment.',
          upstream_error: 'The microphone stopped. Tap it to turn it back on.',
          hidden: 'The mic turned off while the page was hidden. Tap it to turn it back on.',
          time_limit: 'The mic turned off after an hour. Tap it to turn it back on.'
        }[e.reason];
        if (e.reason === 'unavailable') {
          dictation = null;
          refresh();
        }
        if (why) notice(chat, why);
        rewakeDictation(e.reason); // the wake word carries on listening
      });
      refresh();
    }

    // Quiet listening for "Hey Sandeep" through the viewer's dictation
    // stopped: try again straight away (a few times in a row at most), and
    // otherwise on the visitor's next tap or key press
    var dictationRestarts = 0;
    function rewakeDictation(reason) {
      if (!wakeOn || session || !dictation) return;
      if (reason === 'not_granted' || reason === 'unavailable') return;
      if (reason === 'hidden') return armFirstInteraction();
      if (++dictationRestarts > 3) return armFirstInteraction();
      setTimeout(function() {
        if (!wakeOn || session || wakeListening || !dictation) return;
        dictation.start().then(function() {
          wakeListening = true;
          refresh();
        }, function() {
          armFirstInteraction();
        });
      }, 400);
    }

    // ---- on / off ----
    function begin(chat) {
      session = { chat: chat };
      heard = '';
      restartTries = 0;
      pausedForSpeech = false;
      if (chat.reply && !chat.reply.classList.contains('is-conversation')) chat.reply.hidden = true;
      chat.input.value = '';
      refresh();
    }

    function end() {
      if (!session) return;
      session = null;
      // Clear what was heard, so the island can shrink back once idle
      chats.forEach(function(c) {
        c.input.value = '';
        c.input.dispatchEvent(new Event('input'));
      });
      clearTimeout(phraseTimer);
      heard = '';
      wakeBuffer = '';
      if (wakeOn && (dictation || recognition)) {
        // The wake word is on: keep the mic open and listen quietly for
        // "Hey Sandeep" (the viewer's dictation keeps running; the browser's
        // recognition restarts if it stopped)
        if (dictation) wakeListening = true;
        else setTimeout(startRecognition, 300);
        refresh();
        return;
      }
      if (dictation) dictation.stop().catch(function() {});
      if (recognition) {
        try { recognition.abort(); } catch (e) { /* not running */ }
      }
      refresh();
    }

    // Start listening quietly for "Hey Sandeep". Browsers need the mic allowed
    // once: if it already is, this starts with no click at all; otherwise it
    // starts on the visitor's first tap or keypress anywhere on the page.
    function startWakeListening() {
      if (!wakeOn || session || wakeListening) return;
      if (dictation) {
        dictation.start().then(function() {
          wakeListening = true;
          refresh();
        }, function() {
          wakeListening = false;
          refresh();
          armFirstInteraction(); // try again on the next tap
        });
      } else if (NativeRecognition) {
        wakeBlocked = false;
        recognition = recognition || makeRecognition();
        startRecognition();
      }
    }

    var armed = false;
    function armFirstInteraction() {
      if (armed) return;
      armed = true;
      // Phones count a finger's touchend / click as the tap, not its pointerdown
      var EVENTS = ['pointerdown', 'touchend', 'click', 'keydown'];
      var onFirst = function(e) {
        if (e.type === 'pointerdown' && e.pointerType && e.pointerType !== 'mouse') return;
        // The mic button and the wake switch handle their own taps
        if (e.target && e.target.closest && e.target.closest('.chat-mic, .chat-wake')) return;
        EVENTS.forEach(function(t) { document.removeEventListener(t, onFirst, true); });
        armed = false;
        startWakeListening(); // straight from the visitor's gesture
      };
      EVENTS.forEach(function(t) { document.addEventListener(t, onFirst, true); });
    }

    function resumeWake() {
      if (!wakeOn || session || wakeListening || !available()) return;
      if (dictation) return armFirstInteraction(); // the viewer's mic needs a gesture
      if (!NativeRecognition) return;
      var perms = navigator.permissions && navigator.permissions.query;
      if (!perms) return armFirstInteraction();
      navigator.permissions.query({ name: 'microphone' }).then(function(status) {
        if (status.state === 'granted') startWakeListening(); // no click needed
        else if (status.state === 'prompt') armFirstInteraction();
        // 'denied': the visitor said no to the mic; leave it be
      }, function() {
        armFirstInteraction();
      });
    }

    function setWakeState(on) {
      wakeOn = on;
      if (!on) wakeListening = false;
      try { window.localStorage.setItem('promptNavWake', on ? 'on' : 'off'); } catch (e) { /* storage blocked */ }
    }

    // Turn the wake word on or off (call straight from the visitor's tap)
    function setWake(on) {
      var chat = onScreenChat();
      if (on) {
        setWakeState(true);
        if (dictation) {
          if (!session) {
            var started = dictation.start(); // must be called straight from the tap
            started.then(function() {
              wakeListening = true;
              refresh();
            }, function(err) {
              setWakeState(false);
              refresh();
              notice(chat, err && err.code === 'not_granted' ?
                'Microphone access is off, so “Hey Sandeep” can’t listen.' : 'The wake word couldn’t start. Try again.');
            });
          }
        } else if (NativeRecognition) {
          recognition = recognition || makeRecognition();
          if (!session) startRecognition();
          else wakeListening = true;
        }
        refresh();
        if (chat) chat.toast('<i class="bx bx-microphone"></i> Wake word on: say “Hey Sandeep” anytime.');
      } else {
        setWakeState(false);
        if (!session) {
          if (dictation) dictation.stop().catch(function() {});
          if (recognition) {
            try { recognition.abort(); } catch (e) { /* not running */ }
          }
        }
        refresh();
        if (chat) chat.toast('<i class="bx bx-microphone-off"></i> Wake word off.');
      }
    }

    function toggle(chat) {
      if (session) {
        // The red button: everything off
        stopSpeaking();
        var onScreen = current();
        end();
        notice(onScreen, wakeOn ? 'Okay. Say “Hey Sandeep” whenever you need me.' :
          'The mic is off. Tap it whenever you need me.');
        return;
      }
      if (dictation) {
        // start() must be called straight from the click, before any await
        var started = dictation.start();
        begin(chat);
        started.catch(function(err) {
          if (!session || session.chat !== chat) return;
          session = null;
          refresh();
          var code = err && err.code;
          if (code === 'not_granted') notice(chat, 'Microphone access is off. You can still type your request.');
          else if (code === 'unavailable') {
            dictation = null;
            refresh();
            notice(chat, 'Voice input isn’t available here. You can still type your request.');
          } else if (code !== 'stopped' && code !== 'dismissed') {
            notice(chat, 'The microphone didn’t start. Tap it to try again, or type your request.');
          }
        });
      } else if (NativeRecognition) {
        recognition = recognition || makeRecognition();
        begin(chat);
        startRecognition();
      }
    }

    // Turn the browser mic back on after a page change, if the visitor had it on
    function resume(chat) {
      if (session || dictation || !NativeRecognition) return false;
      recognition = recognition || makeRecognition();
      begin(chat);
      startRecognition();
      return true;
    }

    // ---- reading answers aloud ----
    function setSpeaking(chat) {
      speakingChat = chat;
      if (!chat) active = null;
      refresh();
      voiceState();
    }

    // Pause and carry on (the card's pause button). `active` knows how to
    // pause the reading under way and hands back a function that resumes it.
    var active = null, resumeFn = null, lastRequest = null;
    function setPaused(fn) {
      resumeFn = fn;
      document.documentElement.classList.toggle('voice-paused', !!fn);
      voiceState();
    }
    function voiceState() {
      $(document).trigger('promptnav:voicestate', [resumeFn ? 'paused' : speakingChat ? 'speaking' : 'idle']);
    }
    function pause() {
      if (resumeFn || !speakingChat) return;
      if (active) return setPaused(active.pause());
      // A voice that can't pause halfway: stop, and start this reading again
      var again = lastRequest;
      stopSpeaking();
      if (again) setPaused(function() { speak(again.chat, again.what, again.done, again.opts); });
    }
    function resume() {
      var fn = resumeFn;
      if (!fn) return;
      setPaused(null);
      fn();
    }
    function replay() {
      if (lastRequest) speak(lastRequest.chat, lastRequest.what, lastRequest.done, lastRequest.opts);
    }

    function afterSpeech() {
      if (!speakingChat) return;
      setSpeaking(null);
      lastSpokenEnd = Date.now();
      // Let the tail of the answer clear the mic before listening again
      ignoreMic = true;
      heard = '';
      clearTimeout(phraseTimer);
      setTimeout(function() { ignoreMic = false; }, 450);
    }

    function stopSpeaking() {
      cancelled = true;
      speechGen++;
      active = null;
      if (resumeFn) setPaused(null);
      if (tts) tts.stop().catch(function() {});
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      stopRecording();
      afterSpeech();
    }

    // Browsers cut very long utterances short: speak sentence-sized pieces
    function chunks(lines) {
      var out = [];
      lines.forEach(function(line) {
        var sentences = line.match(/[^.!?…]+[.!?…]+["”’)]*\s*|[^.!?…]+$/g) || [line];
        var piece = '';
        sentences.forEach(function(s) {
          if ((piece + s).length > 180 && piece) {
            out.push(piece.trim());
            piece = '';
          }
          piece += s;
        });
        if (piece.trim()) out.push(piece.trim());
      });
      return out;
    }

    // Pauses between spoken sentences, in ms (tests with an instant mock voice set them to 0)
    var PAUSES = { sentence: 170, paragraph: 380 };

    // The mood a section is read in, like a person who feels what they say.
    // pitch and rate are offsets (0.05 = 5% higher or faster), pause scales the
    // breaks between sentences, exclaim turns statements into exclamations
    // (natural voices then deliver them with livelier intonation): "lead" for
    // the opening line only, "celebrate" also for sentences about awards,
    // praise and wins.
    var MOODS = {
      joyful:    { pitch: 0.09,  rate: 0.07,  pause: 0.65, exclaim: 'celebrate' }, // Kudos & Honors
      upbeat:    { pitch: 0.045, rate: 0.04,  pause: 0.85, exclaim: 'lead' },      // the portfolio, projects
      proud:     { pitch: 0.03,  rate: 0.02,  pause: 0.9,  exclaim: 'lead' },      // certificates, education
      warm:      { pitch: 0.02,  rate: -0.01, pause: 1 },                          // about, contact, welcome
      confident: { pitch: -0.01, rate: 0.015, pause: 0.9 },                        // experience, skills
      neutral:   { pitch: 0,     rate: 0,     pause: 1 }
    };
    var CELEBRATE = /\b(awards?|honou?rs?|recogni[sz]ed|recognition|kudos|won|winner|winning|received|excellence|congratulat\w*|proud|thrilled|delighted|praised?|appreciat\w*|celebrat\w*|best|top|brilliant|fantastic|exciting|excited|delight\w*|exemplary|acclaim|outstanding|amazing|wonderful|pleasure)\b/i;
    function moodOf(name) { return MOODS[name] || MOODS.neutral; }

    // Say a statement as an exclamation
    function exclaim(sentence) {
      return /[.…]["”’)]*$/.test(sentence) ? sentence.replace(/[.…]+(["”’)]*)$/, '!$1') : sentence;
    }

    // Read text the way a person would say it: no symbols, no abbreviations
    function spokenForm(text) {
      return String(text)
        .replace(/\s*[→←↗↘•·▸►✓✔|]\s*/g, ', ')
        .replace(/\s*&\s*/g, ' and ')
        .replace(/\be\.g\.,?/gi, 'for example')
        .replace(/\bi\.e\.,?/gi, 'that is')
        .replace(/\betc\./gi, 'and so on')
        .replace(/\bvs\.?(?=\s)/gi, 'versus')
        .replace(/\bw\/(?=\s)/gi, 'with')
        .replace(/\b((?:19|20)\d\d)\s*[–—-]\s*((?:19|20)\d\d|present|now|today)\b/gi, '$1 to $2')
        .replace(/(\d)\+(?=\s|$|[.,;])/g, '$1 plus')
        .replace(/\b([A-Za-z]{2,})\s*\/\s*([A-Za-z]{2,})\b/g, '$1 and $2')
        .replace(/\s+[–—]\s+/g, ', ')
        .replace(/\s{2,}/g, ' ')
        .replace(/(,\s*)+(?=[,.!?;:]|$)/g, '')
        .replace(/^[,\s]+/, '')
        .replace(/,\s*,/g, ',')
        .trim();
    }

    // Voice modulation: a person's pitch and pace move with what they say. A
    // question lifts, an exclamation brightens, a greeting is warm and quick,
    // a long factual sentence slows a little, and the end of a thought settles
    // lower. Neural voices already shape each sentence, so they get a lighter
    // touch; older voices need more help to stop sounding flat.
    function prosody(text, last, natural, mood, strength) {
      var t = text.trim();
      var amt = natural ? 1 : 1.8;
      mood = mood || MOODS.neutral;
      strength = strength === undefined ? 1 : strength;
      var pitch = mood.pitch * strength, rate = mood.rate * strength;
      if (/\?["”’)]*$/.test(t)) { pitch += 0.05; rate -= 0.02; }
      else if (/!["”’)]*$/.test(t)) { pitch += 0.04; rate += 0.03; }
      if (/^(hi|hello|hey|welcome|okay|ok|sure|great|thanks|thank you|here)\b/i.test(t)) { pitch += 0.03; rate += 0.02; }
      if (t.length > 140 || (t.match(/,/g) || []).length >= 3) rate -= 0.04;
      else if (t.length < 40) rate += 0.02;
      // A happy speaker stays bright at the end of a thought
      if (last && !/\?["”’)]*$/.test(t)) { pitch -= mood.pitch > 0.05 ? 0.01 : 0.03; rate -= 0.01; }
      // A small, steady variation from the sentence itself keeps it from
      // sounding mechanical without being random from one visit to the next
      var h = 0;
      for (var k = 0; k < t.length; k++) h = (h * 31 + t.charCodeAt(k)) | 0;
      pitch += ((Math.abs(h) % 5) - 2) * 0.01;
      rate += ((Math.abs(h >> 3) % 5) - 2) * 0.008;
      return {
        // Natural voices sound strained beyond these; older voices need more range
        pitch: Math.max(0.8, Math.min(natural ? 1.14 : 1.25, 1 + pitch * amt)),
        rate: Math.max(0.88, Math.min(natural ? 1.12 : 1.18, 1.01 + rate * amt))
      };
    }

    // A line as said in a mood: the opening line, and in a joyful mood the
    // sentences about awards and praise, become exclamations
    function moodText(text, mood, inMood, isLead) {
      if (!inMood || !mood.exclaim) return text;
      if (isLead) return exclaim(text);
      if (mood.exclaim !== 'celebrate') return text;
      return (text.match(/.+?[.!?…]+["”’)]*(?=\s|$)|.+$/g) || [text]).map(function(x) {
        return CELEBRATE.test(x) ? exclaim(x.trim()) : x.trim();
      }).join(' ');
    }

    // What a reading will say: the pieces on screen (highlighted as read), and
    // the sentences spoken one at a time so each gets its own tone, knowing
    // which sentence ends a paragraph (a longer pause). The mood colours what
    // the section says; the closing lines (the links and "what next?") are
    // said in a calmer version of it.
    function plan(lines, opts) {
      opts = opts || {};
      var mood = moodOf(opts.mood);
      var moodLines = opts.moodLines === undefined ? lines.length : opts.moodLines;
      var pieces = [], units = [];
      lines.forEach(function(l, li) {
        var c = chunks([l]);
        var inMood = li < moodLines;
        c.forEach(function(p, n) {
          var said = moodText(spokenForm(p), mood, inMood, li === 0 && opts.lead);
          var sentences = (said.match(/.+?[.!?…]+["”’)]*(?=\s|$)|.+$/g) || [said])
            .map(function(x) { return x.trim(); }).filter(Boolean);
          if (!sentences.length) sentences = [' '];
          sentences.forEach(function(x, k) {
            units.push({
              text: x,
              piece: pieces.length,
              end: n === c.length - 1 && k === sentences.length - 1,
              strength: inMood ? 1 : 0.4,
              // The recorded voice's pace: the mood's for what the section
              // says, an easy 1 for the closing lines
              speed: inMood ? Math.round((1 + mood.rate) * 100) / 100 : 1
            });
          });
          pieces.push(p);
        });
      });
      return { lines: lines, pieces: pieces, units: units, mood: mood };
    }

    // ---- Sandeep's recorded voice (assets/voice) ----
    // Every reading the site gives is recorded once with a natural voice, as
    // one MP3 per reading plus the time each sentence starts (see
    // dev/voice/README.md to re-record after changing the text). A reading
    // with a recording plays it; anything else is read by the browser voice.
    // Automated browsers (the tests) use the browser voice unless the page
    // address has ?recorded.
    var RECORDED_VERSION = 'v2';
    var RECORDED_DIR = 'assets/voice/';
    var useRecordings = !navigator.webdriver || /[?&]recorded\b/.test(location.search);
    var recordings = null;      // the manifest's readings: key -> { file, starts, duration }
    var recordingMisses = [];   // readings with no recording (collected by the recording script)
    var player = null;          // one audio element, reused, so phones let it play
    if (useRecordings && window.fetch) {
      fetch(RECORDED_DIR + 'manifest.json', { cache: 'no-cache' })
        .then(function(r) { return r.ok ? r.json() : null; })
        .then(function(m) { if (m && m.readings) recordings = m.readings; })
        .catch(function() { /* no recordings: the browser voice reads */ });
    }

    function hash32(s, h) {
      for (var i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 0x01000193);
      }
      return ('0000000' + (h >>> 0).toString(16)).slice(-8);
    }

    // A reading's name: from exactly what is said, at what pace, with what pauses
    function readingKey(planned) {
      var s = RECORDED_VERSION + '|' + planned.mood.pause;
      planned.units.forEach(function(u) { s += '\n' + u.speed + (u.end ? ' P ' : ' S ') + u.text; });
      return hash32(s, 0x811c9dc5) + hash32(s, 0x9e3779b9);
    }

    // What the recording script needs to record a reading
    function recordingJob(planned) {
      return {
        key: readingKey(planned),
        pause: planned.mood.pause,
        units: planned.units.map(function(u) { return { text: u.text, speed: u.speed, end: u.end }; })
      };
    }

    function noteMiss(planned) {
      var job = recordingJob(planned);
      if (recordingMisses.length > 600) return;
      for (var i = 0; i < recordingMisses.length; i++) if (recordingMisses[i].key === job.key) return;
      recordingMisses.push(job);
    }

    // Phones only let a page play sound it started from a tap: on the first
    // tap or key press, play a moment of silence on the shared audio element.
    // A finger's pointerdown is not a tap yet (only its touchend / click is),
    // so on phones it waits for those; it keeps trying until a play works.
    var UNLOCK_EVENTS = ['pointerdown', 'touchend', 'click', 'keydown'];
    var audioUnlocked = false;
    function unlockAudio(e) {
      if (audioUnlocked || !window.Audio) return;
      if (e && e.type === 'pointerdown' && e.pointerType && e.pointerType !== 'mouse') return;
      if (!player) {
        player = new Audio();
        player.preload = 'auto';
      }
      // A reading already playing on it counts: it unlocked the element
      if (!player.paused) return unlocked();
      try {
        var n = 800, buf = new ArrayBuffer(44 + n), v = new DataView(buf);
        var text = function(at, s) { for (var k = 0; k < s.length; k++) v.setUint8(at + k, s.charCodeAt(k)); };
        text(0, 'RIFF'); v.setUint32(4, 36 + n, true); text(8, 'WAVEfmt ');
        v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
        v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
        text(36, 'data'); v.setUint32(40, n, true);
        for (var k = 0; k < n; k++) v.setUint8(44 + k, 128);
        player.src = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
        var p = player.play();
        if (p && p.then) p.then(unlocked, function() { /* try again on the next tap */ });
        else unlocked();
      } catch (err) { /* the next tap tries again */ }
      // iOS also wants its speech voice started from a tap once
      if (window.speechSynthesis && window.SpeechSynthesisUtterance && !speechPrimed) {
        speechPrimed = true;
        try {
          var hush = new SpeechSynthesisUtterance(' ');
          hush.volume = 0;
          window.speechSynthesis.speak(hush);
        } catch (err) { /* no voice */ }
      }
    }
    var speechPrimed = false;
    function unlocked() {
      audioUnlocked = true;
      UNLOCK_EVENTS.forEach(function(t) { document.removeEventListener(t, unlockAudio, true); });
    }
    if (useRecordings) {
      UNLOCK_EVENTS.forEach(function(t) { document.addEventListener(t, unlockAudio, true); });
    }

    function stopRecording() {
      if (!player) return;
      player.onended = player.onerror = null;
      try { player.pause(); } catch (e) { /* nothing playing */ }
    }

    // Play a reading's recording, highlighting each sentence as it is heard
    function recordedVoice(chat, planned, rec, done, opts) {
      opts = opts || {};
      var units = planned.units, pieces = planned.pieces;
      var gen = ++speechGen;
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      if (tts) tts.stop().catch(function() {});
      if (!player) player = new Audio();
      var audio = player;
      var current = -1, over = false, raf = 0, beat = 0, watchdog = 0;
      lastSpoken = planned.lines.join(' ') + ' ' + units.map(function(u) { return u.text; }).join(' ');
      setSpeaking(chat);

      function show(i) {
        if (i === current || !units[i]) return;
        current = i;
        var unit = units[i];
        recentPieces = recentPieces.slice(-1).concat(pieces[unit.piece] + ' ' + unit.text);
        if (opts.onPiece) opts.onPiece(unit.piece);
      }
      function track() {
        if (gen !== speechGen || over) return;
        var t = audio.currentTime, i = 0;
        while (i + 1 < rec.starts.length && t >= rec.starts[i + 1] - 0.05) i++;
        show(i);
        raf = requestAnimationFrame(track);
      }
      function stopTimers() {
        over = true;
        cancelAnimationFrame(raf);
        clearInterval(beat);
        clearTimeout(watchdog);
        audio.onended = audio.onerror = null;
      }
      function finish() {
        if (over || gen !== speechGen) return;
        stopTimers();
        afterSpeech();
        done(!cancelled);
      }
      // Can't play it (no tap on the page yet, or the file didn't load): the
      // browser voice reads from the sentence it had reached
      function fallback() {
        if (over || gen !== speechGen) return;
        stopTimers();
        try { audio.pause(); } catch (e) { /* not playing */ }
        // Only a male voice stands in for Sandeep's: none on this device, so
        // the answer stays on screen unread (never a female voice)
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance || !hasMaleVoice()) {
          afterSpeech();
          return done(false);
        }
        browserVoice(chat, planned, done, opts, Math.max(0, current));
      }

      audio.onended = finish;
      audio.onerror = fallback;
      active = {
        pause: function() {
          clearTimeout(watchdog);
          cancelAnimationFrame(raf);
          try { audio.pause(); } catch (e) { /* not playing */ }
          return function() {
            if (gen !== speechGen || over) return;
            var again = audio.play();
            if (again && again.catch) again.catch(fallback);
            raf = requestAnimationFrame(track);
            watchdog = setTimeout(finish, (Math.max(0, (rec.duration || 30) - audio.currentTime) + 5) * 1000);
          };
        }
      };
      audio.src = RECORDED_DIR + rec.file;
      show(0);
      var started = audio.play();
      var playing = function() {
        if (gen !== speechGen || over) return audio.pause();
        Waves.pulse(0.6);
        raf = requestAnimationFrame(track);
        // The waves move with the voice while it plays (until a newer reading takes over)
        beat = setInterval(function() {
          if (gen !== speechGen) return clearInterval(beat);
          if (!audio.paused) Waves.pulse(1);
        }, 240);
        // If the recording stops without saying so, finish anyway
        watchdog = setTimeout(finish, ((rec.duration || 30) + 5) * 1000);
      };
      if (started && started.then) started.then(playing, fallback);
      else playing();
    }

    function browserVoice(chat, planned, done, opts, startAt) {
      opts = opts || {};
      var lines = planned.lines, pieces = planned.pieces, units = planned.units, mood = planned.mood;
      lastSpoken = lines.join(' ') + ' ' + units.map(function(x) { return x.text; }).join(' ');
      var i = startAt || 0;
      var gen = ++speechGen;
      window.speechSynthesis.cancel();
      setSpeaking(chat);
      active = {
        pause: function() {
          var at = Math.max(0, i - 1);
          speechGen++; // this reading's loop stops here
          window.speechSynthesis.cancel();
          return function() { browserVoice(chat, planned, done, opts, at); };
        }
      };
      if (!bestVoice) pickVoice();
      (function next() {
        if (gen !== speechGen) return; // a newer reading took over
        if (cancelled || i >= units.length) {
          afterSpeech();
          return done(!cancelled && i >= units.length);
        }
        var unit = units[i++];
        recentPieces = recentPieces.slice(-1).concat(pieces[unit.piece] + ' ' + unit.text);
        if (opts.onPiece) opts.onPiece(unit.piece); // highlight what is being read
        var endsParagraph = unit.end;
        var u = new SpeechSynthesisUtterance(unit.text);
        activeUtterance = u; // keep a reference: Chrome may otherwise drop its end event
        // Each spoken word nudges the waves, so they follow the voice's pace
        u.onboundary = function(ev) {
          if (gen === speechGen && (!ev.name || ev.name === 'word')) Waves.pulse(1);
        };
        u.onstart = function() { Waves.pulse(0.6); };
        u.lang = 'en-US';
        if (bestVoice) {
          try {
            u.voice = bestVoice;
            u.lang = bestVoice.lang;
          } catch (e) { /* keep the browser's default voice */ }
        }
        var natural = !!bestVoice && /natural|neural|online|premium|enhanced|siri|google/i.test(bestVoice.name);
        var tone = prosody(u.text, endsParagraph, natural, mood, unit.strength);
        u.rate = tone.rate;
        // No male voice on this device: deepen the default one
        u.pitch = bestVoice ? tone.pitch : tone.pitch * 0.75;
        var ended = false;
        var finish = function() {
          if (ended) return;
          ended = true;
          clearInterval(watchdog);
          // A breath between sentences, a longer one between paragraphs
          if (i >= units.length) return next();
          setTimeout(next, Math.round((endsParagraph ? PAUSES.paragraph : PAUSES.sentence) * mood.pause));
        };
        u.onend = finish;
        // Watchdog: if the browser stops speaking without saying so, move on
        var started = Date.now();
        var expected = 2500 + u.text.length * 110;
        var watchdog = setInterval(function() {
          if (gen !== speechGen) return clearInterval(watchdog);
          var idle = !window.speechSynthesis.speaking && !window.speechSynthesis.pending;
          if ((idle && Date.now() - started > 600) || Date.now() - started > expected) finish();
        }, 400);
        u.onerror = function(e) {
          clearInterval(watchdog);
          if (gen !== speechGen) return;
          if (e && (e.error === 'interrupted' || e.error === 'canceled')) return;
          afterSpeech();
          done(false);
        };
        window.speechSynthesis.speak(u);
      })();
    }

    // Speak `what` (a text or a list of paragraphs), pausing the mic meanwhile;
    // `done(finished)` runs afterwards
    // The visitor's speaker button: off means nothing is read aloud (the mic
    // and the answers on screen still work). Remembered in this browser.
    // Starts on with every page load: a remembered "off" looked like the voice
    // and its animations were broken
    var muted = false;
    try { localStorage.removeItem('promptNavMuted'); } catch (e) { /* no storage */ }
    function setMuted(on) {
      muted = !!on;
      if (muted) stopSpeaking();
      $(document).trigger('promptnav:muted', [muted]);
    }

    function speak(chat, what, done, opts) {
      done = done || function() {};
      opts = opts || {};
      if (muted) {
        afterSpeech();
        return done(false);
      }
      lastRequest = { chat: chat, what: what, done: done, opts: opts };
      if (resumeFn) setPaused(null);
      active = null;
      var lines = [].concat(what || []).map(function(l) { return String(l).trim(); }).filter(Boolean);
      if (!lines.length) return done(false);
      cancelled = false;
      var hasBrowserVoice = !!(window.speechSynthesis && window.SpeechSynthesisUtterance);

      // The mic stays on while reading and listens for the visitor
      lastSpoken = lines.join(' ');
      clearTimeout(phraseTimer);
      // Something said just before this answer started is a real request
      // (it can't be an echo yet): act on it right after starting
      var pending = heard.trim();
      heard = '';
      if (pending && session) setTimeout(function() { interruptWith(pending); }, 0);

      // Sandeep's recorded voice, when this reading has a recording (unless
      // the visitor turned reading aloud off in the claude.ai viewer)
      var planned = plan(lines, opts);
      if (useRecordings && !(tts && !ttsAllowed)) {
        var rec = recordings && recordings[readingKey(planned)];
        if (rec) return recordedVoice(chat, planned, rec, done, opts);
        noteMiss(planned);
      }

      // No recording: only a male voice may read it. Phones often have only
      // female voices (and the viewer's own voice is female), so then the
      // answer stays on screen unread.
      if (!hasBrowserVoice || !hasMaleVoice()) {
        afterSpeech();
        return done(false);
      }

      if (tts && session && dictation) {
        // In the claude.ai viewer its own voice can't speak while its mic is
        // on, so the browser's voice reads instead, and what the mic picks up
        // meanwhile (the answer itself) is ignored. Not if the visitor turned
        // reading aloud off.
        if (!ttsAllowed || !hasBrowserVoice) return done(false);
        return browserVoice(chat, planned, done, opts);
      }

      // A male browser voice reads whenever the device has one (the platform
      // voices don't say which are male), unless the visitor turned reading off
      if (tts && hasBrowserVoice && hasMaleVoice()) {
        if (!ttsAllowed) {
          afterSpeech();
          return done(false);
        }
        return browserVoice(chat, planned, done, opts);
      }

      if (tts) {
        if (!ttsAllowed) {
          afterSpeech();
          return done(false);
        }
        var gen = ++speechGen;
        recentPieces = lines.slice();
        // The platform voice reads whole lines: map each to its first piece
        var firstPiece = [], count = 0;
        lines.forEach(function(l) { firstPiece.push(count); count += chunks([l]).length; });
        ttsLine = function(n) { if (gen === speechGen && opts.onPiece) opts.onPiece(firstPiece[n] || 0); };
        setSpeaking(chat);
        var pMood = moodOf(opts.mood);
        var pMoodLines = opts.moodLines === undefined ? lines.length : opts.moodLines;
        tts.speak(lines.slice(0, 100).map(function(l, li) {
          var inMood = li < pMoodLines;
          return {
            text: moodText(spokenForm(l), pMood, inMood, li === 0 && opts.lead).slice(0, 2000),
            rate: Math.round((1 + pMood.rate * (inMood ? 1 : 0.4)) * 100) / 100
          };
        }), { language: 'en' }).then(function() {
          if (gen !== speechGen) return;
          afterSpeech();
          done(!cancelled);
        }, function(err) {
          // The visitor turned reading aloud off: respect it, no other voice
          if (err && (err.code === 'not_granted' || err.code === 'unavailable')) ttsAllowed = false;
          if (gen !== speechGen) return;
          afterSpeech();
          done(false);
        });
      } else if (hasBrowserVoice) {
        browserVoice(chat, planned, done, opts);
      } else {
        afterSpeech();
        done(false);
      }
    }

    // Ask the claude.ai viewer for its voice capabilities, if this page is in one
    if (window.claude && typeof window.claude.use === 'function') {
      window.claude.use('dictation').then(function(d) { if (d) wireDictation(d); }).catch(function() {});
      window.claude.use('tts').then(function(t) {
        if (!t) return;
        tts = t;
        if (t.onLine) t.onLine(function(e) { if (ttsLine) ttsLine(e.line); });
        if (t.onPosition) t.onPosition(function() { Waves.pulse(0.5); });
      }).catch(function() {});
    }

    return {
      register: function(chat) {
        chats.push(chat);
        refresh();
      },
      toggle: toggle,
      speak: speak,
      stopSpeaking: stopSpeaking,
      pause: pause,
      resume: resume,
      replay: replay,
      state: function() { return resumeFn ? 'paused' : speakingChat ? 'speaking' : 'idle'; },
      setMuted: setMuted,
      isMuted: function() { return muted; },
      chunk: function(lines) { return chunks(lines); },
      end: end,
      resume: resume,
      isOn: function() { return !!session; },
      refresh: refresh,
      setWake: setWake,
      wakeOn: function() { return wakeOn; },
      available: available,
      // Resume quiet listening on a new page if the visitor left it on
      resumeWake: resumeWake,
      voiceName: function() { return bestVoice ? bestVoice.name : ''; },
      pauses: PAUSES,
      // For the recording script (dev/voice): readings heard with no
      // recording, and the recording job for any text
      misses: function() { return recordingMisses.slice(); },
      job: function(what, opts) {
        var lines = [].concat(what || []).map(function(l) { return String(l).trim(); }).filter(Boolean);
        return recordingJob(plan(lines, opts));
      },
      recorded: function() { return !!recordings; }
    };
  })();

  // One chat surface: a form, its input and the element replies appear in.
  var allChats = [];
  // Filled in with the dock code (home page project panel); safe defaults until then
  var Project = { available: function() { return false; }, isOpen: function() { return false; }, open: function() { return Promise.resolve(false); }, close: function() { return false; } };
  var requestStartedAt = 0; // when the latest request began
  var closedAt = 0;         // when the visitor last said "close"

  // "close", "close it", "close the certificate", "go back"...
  var CLOSE = /^ (please |ok |okay )?(close|go back|back|dismiss|hide it|hide this|shut it)\b/;

  // "scroll down", "scroll the page up", "page down", "go up a bit",
  // "scroll to the top", "back to top", "go to the bottom", "keep scrolling"
  var SCROLL_VERB = / (scroll|scrolling|page|go|move|jump|take me|bring me|back) /;
  var SCROLL_FILLER = ['please', 'ok', 'okay', 'now', 'can', 'could', 'would', 'will', 'you', 'kindly', 'just',
    'the', 'a', 'an', 'of', 'this', 'that', 'again', 'me', 'for', 'to', 'towards', 'page', 'screen', 'site',
    'website', 'bit', 'little', 'more', 'way', 'all', 'further', 'slightly', 'some', 'back', 'go', 'move',
    'take', 'bring', 'jump', 'scroll', 'scrolling', 'keep', 'little', 'lil', 'sandeep', 'hey', 'and', 'so'];
  var SCROLL_WHERE = { up: 'up', upwards: 'up', upward: 'up', down: 'down', downwards: 'down', downward: 'down',
    top: 'top', start: 'top', beginning: 'top', bottom: 'bottom', end: 'bottom' };

  function scrollCommand(text) {
    var t = normalise(text || '');
    if (!SCROLL_VERB.test(t)) return null;
    var rest = t.trim().split(' ').filter(function(w) { return w && SCROLL_FILLER.indexOf(w) === -1; });
    var where = rest.length === 1 ? SCROLL_WHERE[rest[0]] :
      (!rest.length && / scroll(ing)? /.test(t) ? 'down' : null); // "scroll", "keep scrolling"
    if (!where) return null;
    return { where: where, small: / (bit|little|lil|slightly) /.test(t) };
  }

  // Scroll the project panel when it is open, else the page
  function scrollPage(cmd) {
    var box = Project.element && Project.element();
    var max, now, view, top;
    if (box) {
      now = box.scrollTop; view = box.clientHeight; max = box.scrollHeight - view;
    } else {
      $('html, body').stop(); // end a section jump still in progress
      now = window.pageYOffset; view = window.innerHeight;
      max = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight) - view;
    }
    var step = view * (cmd.small ? 0.4 : 0.8);
    if (cmd.where === 'top') top = 0;
    else if (cmd.where === 'bottom') top = max;
    else top = now + (cmd.where === 'down' ? step : -step);
    top = Math.max(0, Math.min(max, top));
    if (Math.abs(top - now) < 2) return false; // already there
    if (box) box.scrollTo({ top: top, behavior: 'smooth' });
    else window.scrollTo({ top: top, behavior: 'smooth' });
    return true;
  }

  // Where the visitor was before a certificate/image viewer opened
  var viewerReturn = null;
  $(document).on('click', '.venobox', function() { viewerReturn = window.pageYOffset; });

  function viewerOpen() {
    return $('.vbox-overlay').length > 0;
  }

  function closeViewer() {
    var back = viewerReturn;
    $('.vbox-close').first().trigger('click');
    // Return to the exact spot once the viewer has gone
    setTimeout(function() {
      if (back !== null && Math.abs(window.pageYOffset - back) > 2) window.scrollTo(0, back);
      viewerReturn = null;
    }, 450);
  }

  // Empty every search box (the island shrinks back once idle)
  function clearAllInputs() {
    allChats.forEach(function(chat) {
      if (!chat.input.value) return;
      chat.input.value = '';
      chat.input.dispatchEvent(new Event('input'));
    });
  }

  function Chat(form, input, reply, options) {
    allChats.push(this);
    input.setAttribute('autocomplete', 'off');
    this.form = form;
    this.input = input;
    this.reply = reply;
    this.options = options || {};
    var self = this;
    form.addEventListener('submit', function(e) {
      e.preventDefault();
      self.handle(input.value);
    });
    this.mic = form.querySelector('.chat-mic');
    if (this.mic) {
      Voice.register(this);
      this.mic.addEventListener('click', function() { Voice.toggle(self); });
    }
  }

  Chat.prototype.say = function(html, sticky, spokenText) {
    var reply = this.reply;
    reply.classList.remove('is-conversation', 'is-toast');
    reply.innerHTML = html;
    reply.hidden = false;
    if (this.voiceTurn) {
      // Spoken request answered with choices or a hint: read it out
      this.voiceTurn = false;
      Voice.speak(this, spokenText || $(reply).text().replace(/\s+/g, ' ').trim());
    }
    clearTimeout(this.hideTimer);
    if (this.options.autoHide && !sticky) {
      this.hideTimer = setTimeout(function() { reply.hidden = true; }, 4000);
    }
  };

  // "Taking you to X" / "Showing X" after a typed request or a chip: hidden at the
  // owner's request (the page moving is confirmation enough). Set SHOW_NAV_NOTES
  // to true to bring them back. Any open answer card still closes.
  var SHOW_NAV_NOTES = false;
  Chat.prototype.navNote = function(html, sticky) {
    if (SHOW_NAV_NOTES) return this.say(html, sticky);
    clearTimeout(this.hideTimer);
    this.reply.hidden = true;
  };

  // Close whatever is open, newest first: the certificate/image viewer, a
  // menu or section panel, then the answer card
  Chat.prototype.closeOpen = function() {
    closedAt = Date.now(); // also cancels an answer still on its way
    var voice = this.voiceTurn;
    this.voiceTurn = false;
    Voice.stopSpeaking();
    var what = null;
    if (viewerOpen()) {
      closeViewer();
      what = 'Closed it. You’re back where you were.';
    } else if (Project.isOpen()) {
      Project.close();
      what = 'Back to the portfolio, where you were.';
    } else if (menus.some(function(m) { return !m.menu.hidden; })) {
      menus.forEach(function(m) { if (!m.menu.hidden) m.set(false); });
      what = 'Closed the menu.';
    } else if (document.getElementById('prompt-subnav') && !document.getElementById('prompt-subnav').hidden) {
      document.getElementById('prompt-subnav').hidden = true;
      $('#prompt-sections [aria-expanded]').attr('aria-expanded', 'false');
      what = 'Closed.';
    } else {
      var open = allChats.filter(function(c) { return !c.reply.hidden; });
      if (open.length) {
        open.forEach(function(c) { c.reply.hidden = true; });
        what = 'Closed.';
      }
    }
    if (!what && !IS_HOME) {
      // On a project page, "go back" returns to the portfolio
      this.toast(ARROW + 'Back to the portfolio…');
      if (voice) Voice.speak(this, 'Back to the portfolio.');
      remember({ type: 'section', target: 'portfolio' });
      setTimeout(function() { window.location.href = 'index.html#portfolio'; }, 400);
      return;
    }
    var msg = what || 'There’s nothing open to close.';
    this.toast('<i class="bx bx-x-circle"></i> ' + escapeHtml(msg));
    if (voice) Voice.speak(this, msg);
  };

  // "scroll down", "scroll to the top"...: move the page (or the open
  // project panel); only the ends of the page are said aloud
  Chat.prototype.scroll = function(cmd) {
    closedAt = Date.now(); // an answer still on its way shouldn't jump the page back
    var voice = this.voiceTurn;
    this.voiceTurn = false;
    Voice.stopSpeaking();
    var where = Project.isOpen() ? 'project' : 'page';
    var icons = { up: 'bx-up-arrow-alt', down: 'bx-down-arrow-alt', top: 'bx-arrow-to-top', bottom: 'bx-arrow-to-bottom' };
    var done = { up: 'Scrolled up.', down: 'Scrolled down.', top: 'Top of the ' + where + '.', bottom: 'End of the ' + where + '.' };
    var limit = (cmd.where === 'up' || cmd.where === 'top') ? 'You’re already at the top of the ' + where + '.' :
      'You’re already at the end of the ' + where + '.';
    var moved = scrollPage(cmd);
    var msg = moved ? done[cmd.where] : limit;
    this.toast('<i class="bx ' + icons[cmd.where] + '"></i> ' + escapeHtml(msg));
    if (voice && !moved) Voice.speak(this, msg);
  };

  // A short status message: a small translucent pill that fades away
  Chat.prototype.toast = function(html) {
    var onScreen = this.handoff ? this.handoff() : this;
    if (onScreen === this && this.offscreen) onScreen = this.offscreen() || this;
    if (onScreen !== this) return onScreen.toast(html);
    var reply = this.reply;
    this.say(html, true);
    reply.classList.add('is-toast');
    clearTimeout(this.hideTimer);
    this.hideTimer = setTimeout(function() {
      if (reply.classList.contains('is-toast')) reply.hidden = true;
    }, 3500);
  };

  Chat.prototype.go = function(dest) {
    var label = '<strong>' + escapeHtml(dest.label) + '</strong>';
    var voice = this.voiceTurn;
    this.voiceTurn = false;
    var self = this;

    if (voice && ((dest.type === 'page' && !(IS_HOME && Project.available())) || !IS_HOME)) {
      // The page changes: carry the conversation over so the next page reads itself
      remember(dest);
    }

    if (!IS_HOME && dest.type !== 'page') {
      // Leave the project page for the right place on the home page
      var url = 'index.html';
      if (dest.type === 'filter') url += '?filter=' + encodeURIComponent(dest.target) + '#portfolio';
      else url += '#' + dest.target;
      this.navNote(ARROW + 'Taking you to ' + label + '…', true);
      setTimeout(function() { window.location.href = url; }, 400);
      return;
    }

    var arrived = voice ? function() { self.respond(dest); } : null;
    // Going anywhere else on the page first closes an open project
    if (dest.type !== 'page' && Project.isOpen()) Project.close(true);

    switch (dest.type) {
      case 'section':
        if (!voice) this.navNote(ARROW + 'Taking you to ' + label);
        // "Open portfolio" means the whole portfolio: show all projects again
        // if a filter was left on (its overview describes them all)
        if (dest.target === 'portfolio') {
          var all = $('#portfolio-flters li[data-filter="*"]');
          if (all.length && !all.hasClass('filter-active')) all.trigger('click');
        }
        scrollTo(dest.target, arrived);
        break;
      case 'filter':
        if (!voice) this.navNote(ARROW + 'Showing ' + label);
        $('#portfolio-flters li[data-filter="' + dest.target + '"]').trigger('click');
        scrollTo('portfolio', arrived);
        break;
      case 'resume':
        if (!voice) this.say(ARROW + 'Here’s the <strong>resume download</strong>');
        scrollTo('contact', function() {
          var btn = $('.contact-resume .btn-hero');
          flash(btn);
          btn.trigger('focus');
          if (arrived) arrived();
        });
        break;
      case 'page':
        if (IS_HOME && Project.available()) {
          // Open the project over the home page: the voice conversation keeps going
          this.toast(ARROW + 'Opening ' + label + '…');
          Project.open(dest.target, dest.label).then(function(ok) {
            if (ok && voice) self.respond(dest, pageSummary());
          });
          break;
        }
        this.say(ARROW + 'Opening ' + label + '…', true);
        setTimeout(function() { window.location.href = dest.target; }, 500);
        break;
    }
  };

  Chat.prototype.showChoices = function(intro, dests) {
    var self = this;
    var html = escapeHtml(intro) + '<span class="prompt-choices">';
    dests.forEach(function(d, i) {
      html += '<button type="button" class="prompt-chip" data-choice="' + i + '">' + escapeHtml(d.label) + '</button>';
    });
    var wasVoice = this.voiceTurn;
    var spoken = intro + ' ' + dests.map(function(d) { return d.label; }).join(', ') + '. Which one would you like?';
    this.say(html + '</span>', true, spoken);
    $(this.reply).find('[data-choice]').on('click', function() {
      Voice.stopSpeaking();
      self.voiceTurn = wasVoice;
      self.go(dests[+$(this).data('choice')]);
    });
  };

  var FALLBACK = ['about', 'experience', 'portfolio', 'certificates', 'awards', 'contact'];

  Chat.prototype.handle = function(text, spoken) {
    text = $.trim(text);
    if (!text) {
      this.input.focus();
      return;
    }
    // A fresh box for every request: the previous one is never kept
    clearAllInputs();
    // Anything asked (spoken, typed, a chip, the menu) gets read out; with
    // READ_ON_CLICK off, only spoken requests or while the mic is on
    this.voiceTurn = !!spoken || Voice.isOn() || READ_ON_CLICK;
    if (spoken && ENDINGS.test(normalise(text))) {
      this.endConversation(Voice.wakeOn() ? 'Okay. Say “Hey Sandeep” whenever you need me.' :
        'Okay, the mic is off. Tap it whenever you need me.');
      return;
    }
    var scroll = scrollCommand(text);
    if (scroll) return this.scroll(scroll);
    if (CLOSE.test(normalise(text))) return this.closeOpen();
    requestStartedAt = Date.now();

    // "tell me more" after a section's overview: read the whole section
    if (overviewShown && MORE.test(normalise(text))) return this.readFull(overviewShown);
    overviewShown = null;

    // "open portfolio", "about", "kudos & honors", "certificates", "contact"
    var section = sectionCommand(text);
    if (section) return this.go(section);

    // Naming a project opens the project itself, unless the case study,
    // report or PDF is asked for
    var named = interpret(text);
    if (named && named.dest && named.dest.type === 'page' && !/\b(case stud|report|pdf|document|drive)/.test(normalise(text))) {
      return this.go(named.dest);
    }
    // Naming a portfolio filter ("show product designs") picks that filter,
    // never a link that happens to share a word ("…Product Management…")
    if (named && named.dest && named.dest.type === 'filter' && (named.dest.kw || []).some(function(k) {
      return (' ' + normalise(text) + ' ').indexOf(' ' + normalise(k).trim() + ' ') !== -1;
    })) return this.go(named.dest);

    // "open the CBRE website", "open the second link", "email him"
    var link = matchLink(text, this.currentLinks || []);
    if (link) return this.openLink(link);

    var result = interpret(text);
    if (!(result && result.exact) && offTopic(text)) return this.outOfScope();
    var found = result && (result.exact || result.group || (result.dest && result.dest.type !== 'section')) ?
      null : searchContent(text);
    if (found) {
      if (!onlySectionWords(found.terms)) return this.answer(found.node);
      // The question only names a section ("who recommended him"): go to it
      if (!result) {
        var section = DESTINATIONS.filter(function(d) { return d.type === 'section' && d.target === found.node.section; })[0];
        if (section) result = { dest: section };
      }
    }
    if (result && result.dest) {
      this.go(result.dest);
    } else if (result && result.group) {
      this.showChoices(result.group.label, result.group.items.map(findPage));
    } else {
      var dests = FALLBACK.map(function(word) { return interpret(word).dest; });
      this.outOfScope();
    }
  };

  // A request that just names a section (optionally after "open", "show me",
  // "go to"...) always goes to that section, never to a link inside it
  var SECTION_NAMES = {
    hero: ['home', 'top', 'start', 'beginning', 'home page'],
    about: ['about', 'about me', 'about sandeep', 'about him', 'about section', 'bio', 'profile'],
    facts: ['certificates', 'certificate', 'certifications', 'certification', 'certs', 'certificates section'],
    skills: ['skills', 'skill', 'skills and tools', 'tools'],
    experience: ['experience', 'professional experience', 'work experience', 'career', 'experience section'],
    education: ['education', 'education section'],
    portfolio: ['portfolio', 'projects', 'work', 'his work', 'portfolio section', 'case studies',
      'gallery', 'galleries', 'work gallery', 'project gallery', 'design gallery'], // "open gallery" (welcome popup)
    Testimonials: ['kudos', 'kudos and honors', 'kudos honors', 'kudos and honours', 'honors', 'honours', 'awards',
      'awards and honors', 'kudos section', 'testimonials', 'recommendations'],
    contact: ['contact', 'contact me', 'contact details', 'contact section', 'contact info', 'contact information']
  };
  var SECTION_VERBS = /^ (please )?(open|show( me)?|go to|goto|go back to|back to|return to|take me back to|take me to|navigate to|jump to|scroll to|view|display|bring up|see|go)( to)?( the| his| my| your)? /;

  function sectionCommand(text) {
    var q = normalise(text).replace(SECTION_VERBS, ' ').replace(/ (please|section|page)( please)? $/, ' ').trim();
    for (var target in SECTION_NAMES) {
      if (SECTION_NAMES[target].indexOf(q) !== -1) {
        return DESTINATIONS.filter(function(d) { return d.type === 'section' && d.target === target; })[0] || null;
      }
    }
    return null;
  }

  // Questions the site can't answer: point back to what it covers
  Chat.prototype.outOfScope = function() {
    var dests = FALLBACK.map(function(word) { return interpret(word).dest; });
    this.showChoices('Sorry, I can only help with Sandeep’s portfolio on this site. Please ask about his work, ' +
      'experience, projects, certificates or how to contact him. For example:', dests);
  };

  // ---------- Voice conversation: read what's here, ask what's next ----------

  // Phrases that turn the always-on mic off
  var ENDINGS = /^ (stop|stop listening|stop the mic|turn off|turn it off|turn off the mic|mic off|microphone off|thats all|that is all|goodbye|bye|exit|quit|im done|i am done)( please)? $/;

  function text(el) {
    return $(el).first().text().replace(/\s+/g, ' ').trim();
  }

  function list(items) {
    items = items.filter(Boolean);
    if (items.length < 2) return items.join('');
    return items.slice(0, -1).join(', ') + ' and ' + items[items.length - 1];
  }

  // A short spoken summary of a section, read on arriving there instead of
  // everything on screen. It lives in the page, inside the section, as a
  // hidden <div class="section-summary"> with one <p> per sentence, so it is
  // edited with the content. "Tell me more" then reads the whole section
  // (summaryFor). Sections without one are read in full.
  function overviewFor(dest) {
    var target = dest.type === 'filter' ? 'portfolio' : dest.target;
    var lines = $('#' + target + ' .section-summary p').map(function() { return text(this); }).get().filter(Boolean);
    return lines.length ? lines : null;
  }

  // "tell me more", "read it all": the full section after its overview
  var MORE = /^ (please |ok |okay |yes )?(tell me more|more|read more|hear more|more details|more about (it|this)|in detail|read (it )?all|read (it )?in full|read everything|tell me everything|full details|the full (section|version|about)|full about|go on)( please)? $/;
  var overviewShown = null; // the section whose overview was just read

  // Everything on screen at `dest`, read from the page as a list of
  // paragraphs (each read as one line), so the content and the reading never
  // drift apart when the site is edited.
  function summaryFor(dest) {
    var target = dest.type === 'filter' ? 'portfolio' : dest.target;
    var lines = [];
    var each = function(sel, fn) { $(sel).each(function() { var l = fn($(this)); if (l) lines.push(l); }); };
    var sentence = function(str) { str = str.trim(); return /[.!?…]$/.test(str) ? str : str + '.'; };

    switch (target) {
      case 'hero':
        lines.push('You’re at the top of ' + text('#hero h1') + '’s portfolio.');
        break;

      case 'about':
        lines.push(text('.about-headline'));
        lines.push(text('.about-intro'));
        // The highlights row (10+, 0→1, HFI, AI) is left out at the owner's
        // request; set READ_ABOUT_HIGHLIGHTS to true to read it again
        if (READ_ABOUT_HIGHLIGHTS) {
          lines.push('Highlights: ' + $('#about-highlights .stat').map(function() {
            return text($(this).find('strong')).replace('0→1', 'zero to one') + ', ' + text($(this).find('span'));
          }).get().join('; ') + '.');
        }
        lines.push('What I bring.');
        each('#what-i-bring .bring-list li', function(li) {
          return text(li.find('h4')) + ': ' + text(li.find('p'));
        });
        each('.about-closing p:not([hidden])', function(p) { return text(p); });
        break;

      case 'facts':
        lines.push('There are ' + $('#facts .count-box').length + ' certificates.');
        each('#facts .count-box', function(box) {
          var name = text(box.find('h4'));
          var from = text(box.find('p').not('.cert-id').first()).replace(/,\s*#.*$/, '');
          var status = box.find('.cert-status').length ? ', in progress' : '';
          return sentence(name + (from ? ', from ' + from : '') + status);
        });
        break;

      case 'skills':
        each('#skills .skill-group', function(group) {
          var items = group.find('.skill-tags li').map(function() { return text(this).replace(/ AI$/, ''); }).get();
          return text(group.find('h3')) + ': ' + list(items) + '.';
        });
        break;

      case 'experience':
        each('#experience .resume-item[id^="exp-"]', function(item) {
          var company = text(item.find('h4'));
          var role = text(item.find('p em'));
          var dates = text(item.find('h5')).replace(' - ', ' to ');
          var points = item.find('ul li').map(function() { return sentence(text(this)); }).get();
          var note = item.find('.resume-note').length ? ' ' + sentence(text(item.find('.resume-note'))) : '';
          var extra = item.find('> p').not(':has(em)').not('.resume-note').map(function() { return text(this); }).get().join(' ');
          return sentence(company + ', ' + role.replace(/\s*·\s*/g, ', ') + ', ' + dates) + note +
            (points.length ? ' ' + points.join(' ') : '') + (extra ? ' ' + sentence(extra) : '');
        });
        break;

      case 'education':
        each('#education ~ .resume-item', function(item) {
          return sentence(text(item.find('h4')) + ', ' + text(item.find('p em')) + ', ' +
            text(item.find('h5')).replace(' - ', ' to '));
        });
        break;

      case 'portfolio':
        lines.push(portfolioSummary());
        break;

      case 'Testimonials':
        var awards = $('#kudos-awards .award-card').map(function() {
          return text($(this).find('h4')) + ', ' + text($(this).find('p')).replace(/\s*·\s*/g, ', ');
        }).get();
        lines.push('Awards: ' + awards.join('; ') + '.');
        each('#kudos-testimonials .quote-card', function(card) {
          return text(card.find('figcaption strong')) + ' said: ' + text(card.find('blockquote'));
        });
        break;

      case 'contact':
        lines.push('Sandeep is based in ' + text('#contact .address p') + '.');
        lines.push('Email: ' + text('#contact .email p') + '. Phone: ' + text('#contact a[href^="tel"]') +
          '. You can also connect on LinkedIn, or download the resume.');
        break;
    }
    return lines.filter(Boolean);
  }

  // The projects the selected portfolio filter shows. Taken from the filter
  // itself, not from which cards are visible: right after a filter changes,
  // the grid is still animating and the old cards still look visible.
  function shownProjects() {
    var filter = $('#portfolio-flters li.filter-active').data('filter') || '*';
    var $items = $('.portfolio-container .portfolio-item');
    return filter === '*' ? $items : $items.filter(filter);
  }

  function portfolioSummary() {
    var titles = [];
    shownProjects().each(function() {
      var page = findPage($(this).find('a[href$=".html"]').attr('href') || '');
      if (page) titles.push(page.label);
    });
    if (!titles.length) return text('#portfolio-empty h3') + '. ' + text('#portfolio-empty p');
    return 'There ' + (titles.length === 1 ? 'is 1 project: ' : 'are ' + titles.length + ' projects: ') +
      list(titles) + '.';
  }

  // A project page, read in full
  function pageSummary() {
    var lines = [];
    var end = function(p) { return /[.!?…:]$/.test(p) ? p : p + '.'; };
    // AI case study pages (DataPortal.html): hero, then each shown section
    var $case = $('.project-panel .dp-case').length ? $('.project-panel .dp-case') : $('.dp-case');
    if ($case.length) {
      lines.push(end(text($case.find('.dp-hero h1')) + ': ' + text($case.find('.dp-tagline'))));
      $case.find('.dp-sec:not([hidden])').each(function() {
        var sec = $(this);
        var shots = sec.find('.dp-shots img').length;
        lines.push(end(text(sec.find('.dp-lab h2'))));
        sec.find('.dp-body').find('p, li').each(function() {
          var p = text(this);
          if (p) lines.push(end(p));
        });
        sec.find('.dp-rai tbody tr').each(function() {
          lines.push(end(text($(this).find('th')) + ': ' + text($(this).find('td'))));
        });
        if (shots) lines.push('There ' + (shots === 1 ? 'is 1 screen' : 'are ' + shots + ' screens') + ' to look through here.');
      });
      var res = $case.find('.dp-results');
      if (res.length) {
        lines.push(end(text(res.find('h2'))));
        res.find('.dp-results-copy, .dp-learnings p:not(.dp-learn-lab)').each(function() {
          var p = text(this);
          if (p) lines.push(end(p));
        });
      }
      return lines;
    }
    var title = text('.portfolio-info h3') || text('.portfolio-description h2');
    lines.push(title.replace(/\s+/g, ' ') + '.');
    var facts = $('.portfolio-info li').map(function() {
      return text(this).replace(/\s*:\s*/, ': ').replace(/([a-z])(Designer)$/, '$1 $2');
    }).get();
    if (facts.length) lines.push(facts.join('. ') + '.');
    $('.portfolio-description').find('h2, h3, h4, p, li').each(function() {
      var p = text(this);
      if (p && p !== title) lines.push(/[.!?…]$/.test(p) ? p : p + '.');
    });
    var screens = Number($('#portfolio-details').attr('data-screens')) ||
      $('#portfolio-details .portfolio-details-carousel img').not('.cloned img').length;
    if (screens) lines.push('There ' + (screens === 1 ? 'is 1 screen' : 'are ' + screens + ' screens') + ' to look through on this page.');
    return lines;
  }

  // ---------- Links: found on screen, offered as next actions ----------

  function linkHost(href) {
    try {
      return new URL(href, window.location.href).hostname.replace(/^www\./, '');
    } catch (e) {
      return '';
    }
  }

  function boxName(a) {
    var box = $(a).closest('.count-box, .resume-item, .award-card, .quote-card, .portfolio-item, .portfolio-info');
    return text(box.find('h4, h3').first()).replace(/\s*\(Is Now [^)]*\)/i, '');
  }

  // Describe one link for people: what it opens and where
  function describeLink(a) {
    var $a = $(a);
    var href = $a.attr('href') || '';
    if (!href || href.charAt(0) === '#' || /^javascript:/i.test(href)) return null;
    if ($a.closest('#header, .back-to-top, .chat-dock, #hero, #breadcrumbs, .portfolio-links .venobox').length) return null;
    var name = boxName(a);
    var label;
    var external = /^https?:/i.test(href) && linkHost(href) !== window.location.hostname;

    var verifyHref = $a.closest('.count-box').find('.verify-link').attr('href');
    if ($a.hasClass('company-link')) label = name + ' website';
    else if ($a.hasClass('verify-link') || (verifyHref && verifyHref === href)) label = 'Verify the ' + name + ' credential';
    else if ($a.closest('.count-box').length) label = 'View the ' + name + ' certificate';
    else if ($a.hasClass('award-card')) label = name + ' certificate';
    else if ($a.closest('.kudos-source').length) label = 'Original kudos screenshots';
    else if (/^mailto:/i.test(href)) label = 'Email ' + href.slice(7);
    else if (/^tel:/i.test(href)) label = 'Call ' + text(a);
    else if (/linkedin\.com/i.test(href)) label = 'LinkedIn profile';
    else if (/\.pdf$/i.test(href)) label = /miryala|resume/i.test(href) ? 'Resume PDF' : name + ' PDF';
    else if ($a.closest('.portfolio-item').length) {
      var page = findPage($a.closest('.portfolio-item').find('a[href$=".html"]').attr('href') || '');
      var project = page ? page.label : name;
      if (/\.html$/i.test(href)) label = project + ' details page';
      else if (external) label = project + ' case study';
      else return null;
    } else {
      label = ($a.attr('title') || text(a) || name).replace(/\s+/g, ' ').trim();
      if (!label) return null;
    }
    var detail = /^mailto:|^tel:/i.test(href) ? '' :
      external ? linkHost(href) : (/\.pdf$/i.test(href) ? 'PDF' : 'on this site');
    return { label: label, detail: detail, href: href, el: a, external: external };
  }

  function linksIn(scope) {
    var seen = {};
    var out = [];
    $(scope).find('a[href]').each(function() {
      var link = describeLink(this);
      if (!link || seen[link.href]) return;
      seen[link.href] = true;
      out.push(link);
    });
    return out;
  }

  // Links to offer after arriving at a destination
  function linksFor(dest) {
    if (dest.type === 'filter' || dest.target === 'portfolio') {
      return linksIn(shownProjects()).filter(function(l) { return l.external; });
    }
    if (dest.type === 'resume') return linksIn('.contact-resume');
    if (dest.type === 'page') return linksIn('#portfolio-details');
    if (dest.target === 'hero') return [];
    return linksIn('#' + dest.target);
  }

  function linkWords(link) {
    return normalise(link.label + ' ' + link.detail).trim().split(' ').map(stem);
  }

  var ORDINALS = { first: 0, one: 0, '1': 0, second: 1, two: 1, '2': 1, third: 2, three: 2, '3': 2,
    fourth: 3, four: 3, '4': 3, fifth: 4, five: 4, '5': 4, sixth: 5, six: 5, '6': 5, last: -1 };
  var OPEN_VERBS = /^ (please )?(open|visit|launch|view|verify|click|show me|show|go to|take me to|email|mail|call|download|play)\b/;

  // "open the CBRE website", "open the second link", "email him": which link?
  function matchLink(query, offered) {
    var q = normalise(query);
    if (!OPEN_VERBS.test(q) && !/ link /.test(q)) return null;
    var words = q.trim().split(' ');
    for (var i = 0; i < words.length; i++) {
      if (words[i] in ORDINALS && /link|one|website|site|it/.test(q) && offered.length) {
        var n = ORDINALS[words[i]];
        return offered[n < 0 ? offered.length - 1 : n] || null;
      }
    }
    if (/^ (please )?(email|mail)\b/.test(q)) return linksIn(document.body).filter(function(l) { return /^mailto:/i.test(l.href); })[0] || null;
    if (/^ (please )?call\b/.test(q)) return linksIn(document.body).filter(function(l) { return /^tel:/i.test(l.href); })[0] || null;

    var terms = contentTerms(query).filter(function(w) {
      return ['open', 'visit', 'launch', 'view', 'click', 'go', 'link', 'page', 'website', 'site', 'download'].indexOf(w) === -1;
    });
    if (!terms.length) return null;
    var pool = offered.concat(linksIn(document.body));
    var wantsDocument = /\b(view|pdf|image|picture|photo|file|document|badge|scan)\b/.test(q);
    var best = null, bestScore = 0;
    pool.forEach(function(link, idx) {
      var lw = linkWords(link);
      var s = 0;
      terms.forEach(function(term) { if (lw.indexOf(term) !== -1) s += 1; });
      if (s > 0 && idx < offered.length) s += 0.25; // prefer what was just offered
      // Naming a certificate opens its credential page, unless the visitor
      // asks for the document itself ("view", "pdf", "image", "file")
      if (s > 0 && /^Verify /.test(link.label) && !wantsDocument) s += 0.5;
      if (s > bestScore) { best = link; bestScore = s; }
    });
    return bestScore >= Math.min(1, terms.length) ? best : null;
  }

  // ---------- Content search: answer questions from anything on the site ----------

  var QUESTION_WORDS = ['who', 'what', 'whats', 'where', 'when', 'which', 'why', 'how', 'many', 'much', 'did', 'does', 'do',
    'is', 'are', 'was', 'were', 'has', 'have', 'had', 'he', 'his', 'him', 'she', 'her', 'they', 'their', 'can', 'could', 'would',
    'tell', 'me', 'about', 'any', 'anything', 'something', 'know', 'there', 'please', 'give', 'list', 'find', 'search', 'ever',
    'sandeep', 'miryala', 'kumar', 'you', 'your', 'yours', 'i', 'a', 'an', 'the', 'of', 'in', 'on', 'at', 'to', 'for', 'with',
    'and', 'or', 'from', 'by', 'it', 'this', 'that', 'some', 'more', 'show', 'see', 'go', 'take', 'let', 'lets', 'want', 'like',
    'get', 'been', 'be', 'all', 'also', 'currently', 'current', 'now', 'kind', 'type', 'win', 'won', 'receive', 'received',
    'got', 'get', 'say', 'said', 'says', 'think', 'thinks', 'use', 'used', 'uses', 'using', 'know', 'knows'];

  function stem(w) {
    // certified, certification(s), certificate(s), and typos like "certficates"
    if (/^certif/.test(w) || (/^cert/.test(w) && w.length >= 7)) return 'certif';
    if (w.length > 8 && /ations?$/.test(w)) return w.replace(/ations?$/, '');
    if (w.length > 5 && /ies$/.test(w)) return w.slice(0, -3) + 'y';
    if (w.length > 5 && /ing$/.test(w)) return w.slice(0, -3);
    if (w.length > 4 && /ed$/.test(w)) return w.slice(0, -2);
    if (w.length > 3 && /s$/.test(w) && !/ss$/.test(w)) return w.slice(0, -1);
    return w;
  }

  function contentTerms(query) {
    return normalise(query).trim().split(' ').filter(function(w) {
      return w && QUESTION_WORDS.indexOf(w) === -1;
    }).map(stem);
  }

  // Words that just name a section ("experience", "certifications"): those
  // requests go to the whole section rather than one item in it
  var SECTION_WORDS = ['about', 'bio', 'background', 'summary', 'profile', 'overview', 'certificate', 'certification',
    'credential', 'qualification', 'skill', 'tool', 'expertise', 'capabilitie', 'experience', 'career', 'job', 'employment',
    'employer', 'companie', 'company', 'role', 'education', 'degree', 'university', 'college', 'diploma', 'study', 'portfolio',
    'project', 'work', 'design', 'case', 'study', 'award', 'honor', 'kudo', 'testimonial', 'recommendation', 'feedback',
    'review', 'contact', 'email', 'mail', 'phone', 'number', 'hire', 'reach', 'connect', 'resume', 'cv', 'home', 'top',
    'strength', 'bring', 'year', 'gallery'].map(stem);

  var index = null;

  function indexNode(el, section, label, lines) {
    lines = lines.filter(Boolean);
    var all = label + ' ' + lines.join(' ');
    var words = {};
    normalise(all).trim().split(' ').forEach(function(w) { if (w) words[stem(w)] = true; });
    var labelWords = {};
    normalise(label).trim().split(' ').forEach(function(w) { if (w) labelWords[stem(w)] = true; });
    return { el: el, section: section, label: label, lines: lines, words: words, labelWords: labelWords };
  }

  // Every readable piece of the page, each with its place and its own words
  function buildIndex() {
    var nodes = [];
    var add = function(sel, section, fn) {
      $(sel).each(function() {
        var r = fn($(this));
        if (r) nodes.push(indexNode(this, section, r.label, r.lines));
      });
    };
    var sentence = function(str) { str = str.trim(); return /[.!?…]$/.test(str) ? str : str + '.'; };

    add('#about .about-headline', 'about', function(el) { return { label: 'About', lines: [text(el)] }; });
    add('#about .about-intro', 'about', function(el) { return { label: 'About Sandeep', lines: [text(el)] }; });
    add('#about-highlights .stat', 'about', function(el) {
      return { label: 'Highlight', lines: [sentence(text(el.find('strong')).replace('0→1', 'Zero to one') + ': ' + text(el.find('span')))] };
    });
    add('#what-i-bring .bring-list li', 'about', function(el) {
      return { label: text(el.find('h4')), lines: [text(el.find('h4')) + ': ' + text(el.find('p'))] };
    });
    add('#about .about-closing', 'about', function(el) {
      return { label: 'Closing', lines: el.find('p:not([hidden])').map(function() { return text(this); }).get() };
    });
    add('#facts .count-box', 'facts', function(el) {
      var name = text(el.find('h4'));
      var from = text(el.find('p').not('.cert-id').first());
      return { label: name, lines: [sentence(name + (from ? ', from ' + from : '') + (el.find('.cert-status').length ? ', in progress' : ''))] };
    });
    add('#skills .skill-group', 'skills', function(el) {
      var items = el.find('.skill-tags li').map(function() { return text(this).replace(/ AI$/, ''); }).get();
      return { label: text(el.find('h3')) + ' skills', lines: [text(el.find('h3')) + ': ' + list(items) + '.'] };
    });
    add('#experience .resume-item', 'experience', function(el) {
      var title = text(el.find('h4'));
      var head = sentence(title + ', ' + text(el.find('p em')).replace(/\s*·\s*/g, ', ') + ', ' +
        text(el.find('h5')).replace(' - ', ' to '));
      var rest = el.find('.resume-note, ul li').map(function() { return sentence(text(this)); }).get();
      var extra = el.find('> p').not(':has(em)').not('.resume-note').map(function() { return text(this); }).get();
      return { label: title, lines: [head].concat(rest, extra) };
    });
    add('.portfolio-container .portfolio-item', 'portfolio', function(el) {
      var page = findPage(el.find('a[href$=".html"]').attr('href') || '');
      if (!page) return null;
      var kind = { 'filter-app': 'a product design project', 'filter-card': 'a user interface project',
        'filter-web': 'a web and graphic design project', 'filter-ai': 'an AI product design project' };
      var cls = (el.attr('class').match(/filter-\w+/) || [''])[0];
      return { label: page.label, lines: [page.label + ' is ' + (kind[cls] || 'a portfolio project') + '.'] };
    });
    add('#kudos-awards .award-card', 'Testimonials', function(el) {
      return { label: text(el.find('h4')), lines: [sentence(text(el.find('h4')) + ', ' + text(el.find('p')).replace(/\s*·\s*/g, ', '))] };
    });
    add('#kudos-testimonials .quote-card', 'Testimonials', function(el) {
      var who = text(el.find('figcaption strong'));
      return { label: 'Recommendation from ' + who, lines: [who + ' (' + text(el.find('figcaption > span')).replace(/\s*·\s*/g, ', ') + ') said: ' + text(el.find('blockquote'))] };
    });
    add('#contact .info', 'contact', function(el) {
      return { label: 'Contact details', lines: summaryFor({ type: 'section', target: 'contact' }) };
    });
    add('#portfolio-details', 'page', function() {
      return { label: text('.portfolio-description h2') || 'Project', lines: pageSummary() };
    });
    return nodes;
  }

  function searchContent(query) {
    var terms = contentTerms(query);
    if (!terms.length) return null;
    index = index || buildIndex();
    var best = null, bestScore = 0, bestHits = 0;
    index.forEach(function(node) {
      var s = 0, hits = 0;
      terms.forEach(function(term) {
        var hit = node.words[term];
        if (!hit && term.length >= 6) {
          for (var w in node.words) {
            if (Math.abs(w.length - term.length) <= 1 && distance(w, term) <= 1) { hit = true; break; }
          }
        }
        if (hit) {
          hits++;
          s += term.length >= 4 ? 1.5 : 1;
          if (node.labelWords[term]) s += 1;
        }
      });
      // A focused piece beats a long one that mentions the same words in passing
      s -= Object.keys(node.words).length / 600;
      if (s > bestScore) { best = node; bestScore = s; bestHits = hits; }
    });
    if (!best || bestHits === 0 || bestHits < Math.ceil(terms.length / 2)) return null;
    return { node: best, score: bestScore, terms: terms };
  }

  // Every word the site knows: its content plus the chatbot's own keywords
  var vocabulary = null;
  function knownWord(term) {
    if (!vocabulary) {
      vocabulary = {};
      index = index || buildIndex();
      index.forEach(function(node) { for (var w in node.words) vocabulary[w] = true; });
      DESTINATIONS.concat(GROUPS).forEach(function(d) {
        (d.kw || []).concat(d.ctx || [], d.exact || []).forEach(function(k) {
          normalise(k).trim().split(' ').forEach(function(w) { if (w) vocabulary[stem(w)] = true; });
        });
      });
      PORTFOLIO_CONTEXT.concat(SECTION_WORDS).forEach(function(w) { vocabulary[stem(w)] = true; });
    }
    if (vocabulary[term]) return true;
    if (term.length < 5) return false;
    var allowed = term.length >= 8 ? 2 : 1; // small typos still count
    for (var w in vocabulary) {
      if (Math.abs(w.length - term.length) <= allowed && distance(w, term) <= allowed) return true;
    }
    return false;
  }

  // Is the question about something this site doesn't cover at all?
  function offTopic(text) {
    var terms = contentTerms(text).filter(function(t) { return t.length > 1; });
    if (!terms.length) return false;
    var known = terms.filter(knownWord).length;
    return known / terms.length <= 0.5;
  }

  function onlySectionWords(terms) {
    return terms.every(function(t) {
      if (SECTION_WORDS.indexOf(t) !== -1) return true;
      if (t.length < 6) return false;
      // "experiance", "certficates": typos of a section name still name it
      return SECTION_WORDS.some(function(w) { return distance(w, t) <= (t.length >= 9 ? 2 : 1); });
    });
  }

  // What to offer next, after each kind of destination
  var NEXT = {
    hero: ['About', 'Experience', 'Portfolio'],
    about: ['Experience', 'Certificates', 'Portfolio'],
    facts: ['Skills', 'Experience', 'Portfolio'],
    skills: ['Experience', 'Portfolio', 'Contact'],
    experience: ['Portfolio', 'Education', 'Awards'],
    education: ['Certificates', 'Portfolio', 'Contact'],
    portfolio: ['Game projects', 'Awards', 'Contact'],
    Testimonials: ['Contact', 'Resume', 'Portfolio'],
    contact: ['Resume', 'Portfolio', 'About'],
    resume: ['Contact', 'Portfolio', 'Experience'],
    page: ['Portfolio', 'Experience', 'Contact']
  };
  var MORE_CHIP = 'Tell me more';
  var NEXT_PROMPTS = {
    'Tell me more': 'tell me more',
    'About': 'about me', 'Experience': 'experience', 'Portfolio': 'portfolio', 'Certificates': 'certifications',
    'Skills': 'skills', 'Education': 'education', 'Awards': 'awards', 'Contact': 'contact',
    'Resume': 'download your resume', 'Game projects': 'games'
  };

  function nextFor(dest) {
    var key = dest.type === 'page' ? 'page' : dest.type === 'filter' ? 'portfolio' :
      dest.type === 'resume' ? 'resume' : dest.target;
    return NEXT[key] || NEXT.hero;
  }

  // ---------- Fluid audio-wave background for answer cards ----------
  // Layered, softly blurred sine waves drawn on a canvas behind the text.
  // Calm when idle, livelier while listening, strongest while speaking.
  var CARD_BARS = false;

  var Waves = (function() {
    var cards = [];
    var running = false;
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var LAYERS = [
      { color: [37, 99, 235], amp: 0.22, freq: 1.6, speed: 0.55, phase: 0, y: 0.62 },
      { color: [124, 58, 237], amp: 0.18, freq: 2.3, speed: -0.42, phase: 1.7, y: 0.68 },
      { color: [6, 182, 212], amp: 0.14, freq: 3.1, speed: 0.75, phase: 3.1, y: 0.74 },
      { color: [96, 165, 250], amp: 0.12, freq: 1.1, speed: -0.3, phase: 4.4, y: 0.8 }
    ];
    var pulseLevel = 0;      // jumps on each spoken word, then fades
    var lastPulse = 0;

    function stateOf(card) {
      var host = card.host.closest('.chat-dock') || document.getElementById('prompt-form');
      if (!host) return 0.35;
      if (document.documentElement.classList.contains('voice-paused')) return 0.35;
      if (host.classList.contains('is-speaking')) return 1;
      if (host.classList.contains('is-listening')) return 0.6;
      return 0.35;
    }

    function draw(card, time) {
      var canvas = card.canvas;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      var ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      var state = stateOf(card);
      if (state === 1 && time - lastPulse > 420) {
        // No word timings from this voice: keep a natural speech rhythm
        pulseLevel = Math.max(pulseLevel, 0.55 + Math.random() * 0.35);
        lastPulse = time - Math.random() * 180;
      }
      pulseLevel *= 0.9;
      var target = state === 1 ? 0.25 + pulseLevel : state;
      card.energy += (target - card.energy) * (state === 1 ? 0.35 : 0.05);
      var e = card.energy;
      var t = time / 1000;
      ctx.globalCompositeOperation = 'lighter';
      if ('filter' in ctx) ctx.filter = 'blur(10px)';
      LAYERS.forEach(function(L, i) {
        var amp = h * L.amp * (0.45 + e);
        var base = h * L.y;
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (var x = 0; x <= w; x += 8) {
          var p = x / w * Math.PI * 2;
          var y = base +
            Math.sin(p * L.freq + t * L.speed * (0.6 + e) + L.phase) * amp +
            Math.sin(p * L.freq * 2.1 + t * L.speed * 1.7 + L.phase * 1.3) * amp * 0.35 * e;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        var g = ctx.createLinearGradient(0, base - amp, 0, h);
        var c = L.color.join(',');
        g.addColorStop(0, 'rgba(' + c + ',' + (0.30 + 0.25 * e) + ')');
        g.addColorStop(1, 'rgba(' + c + ',0)');
        ctx.fillStyle = g;
        ctx.fill();
      });
      ctx.filter = 'none';
      // The bars now play inside the island (IslandBars); set CARD_BARS to
      // true to draw them along the card again
      if (CARD_BARS) drawBars(card, ctx, w, h, e, t);
      ctx.globalCompositeOperation = 'source-over';
    }

    // Abstract audio bars along the lower part of the card, mirrored around a
    // centre line. Each bar follows its own drifting level, scaled by how
    // lively the card is (speaking > listening > idle) and by word pulses.
    function drawBars(card, ctx, w, h, e, t) {
      var gap = 3, bw = w < 420 ? 3 : 4;
      var n = Math.max(12, Math.floor((w - 16) / (bw + gap)));
      if (!card.bars || card.bars.length !== n) {
        card.bars = [];
        for (var k = 0; k < n; k++) card.bars.push({ v: 0.1, seed: Math.random() * 100 });
      }
      var mid = h * 0.8;
      var maxH = Math.min(h * 0.2, 46);
      var left = (w - (n * bw + (n - 1) * gap)) / 2;
      var g = ctx.createLinearGradient(left, 0, w - left, 0);
      g.addColorStop(0, 'rgba(37,99,235,' + (0.35 + 0.4 * e) + ')');
      g.addColorStop(0.5, 'rgba(124,58,237,' + (0.35 + 0.4 * e) + ')');
      g.addColorStop(1, 'rgba(6,182,212,' + (0.35 + 0.4 * e) + ')');
      ctx.fillStyle = g;
      ctx.globalCompositeOperation = 'lighter';
      card.bars.forEach(function(b, i) {
        var x = i / n;
        // Fuller in the middle, softer at the edges, like a voice spectrum
        var shape = 0.35 + 0.65 * Math.sin(Math.PI * x);
        var wobble = 0.5 + 0.5 * Math.sin(t * (2.2 + (b.seed % 1.7)) + b.seed) *
          Math.sin(t * 1.3 + i * 0.45);
        var target = shape * (0.08 + e * (0.25 + 0.75 * Math.abs(wobble)) + pulseLevel * 0.35 * Math.random());
        b.v += (target - b.v) * (target > b.v ? 0.45 : 0.12);
        var bh = Math.max(2, Math.min(1, b.v) * maxH);
        var bx = left + i * (bw + gap);
        roundRect(ctx, bx, mid - bh, bw, bh * 2, bw / 2);
      });
    }

    function roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
      else ctx.rect(x, y, w, h);
      ctx.fill();
    }

    function frame(time) {
      cards = cards.filter(function(c) { return c.canvas.isConnected; });
      var visible = cards.filter(function(c) { return !c.host.hidden; });
      if (!visible.length) {
        running = false;
        return;
      }
      // Reduced motion: the waves still move, at half speed and without jumps
      visible.forEach(function(c) { draw(c, reduced ? time / 2 : time); });
      requestAnimationFrame(frame);
    }

    function wake() {
      if (running) return;
      running = true;
      requestAnimationFrame(frame);
    }

    // Keep animating whenever a card with waves is shown again
    var watcher = new MutationObserver(wake);

    return {
      pulse: function(strength) {
        pulseLevel = Math.max(pulseLevel, strength || 1);
        lastPulse = performance.now();
      },
      attach: function(host) {
        var canvas = host.querySelector('canvas.convo-waves');
        if (!canvas) return;
        cards.push({ host: host, canvas: canvas, energy: 0.35 });
        watcher.observe(host, { attributes: true, attributeFilter: ['hidden'] });
        wake();
      }
    };
  })();

  function linkChip(link, i) {
    var detail = link.detail ? ' <small>' + escapeHtml(link.detail) + '</small>' : '';
    var attrs = link.external || /\.pdf$/i.test(link.href) ? ' target="_blank" rel="noopener"' : '';
    return '<a class="prompt-chip link-chip" href="' + escapeHtml(link.href) + '"' + attrs + ' data-link="' + i + '">' +
      '<i class="bx bx-link-external" aria-hidden="true"></i> ' + escapeHtml(link.label) + detail + '</a>';
  }

  // Show (and, in a voice conversation, read) an answer: what is here, the
  // links found in it, and what to do next
  // A short name for what the card is about ("About", "CBRE")
  function cardTopic(o) {
    var lead = String(o.lead || '').trim();
    var m = lead.match(/^(?:This is|Here’s everything in|Here’s what I found:)\s+(.+?)[.!]*$/);
    return o.topic || (m ? m[1] : 'Sandeep');
  }

  // The close button was taken off at the owner's request (minimize stays);
  // set SHOW_CARD_CLOSE to true to bring it back
  var SHOW_CARD_CLOSE = false;
  // The speaker (voice on/off) sits inside the island, next to the mic, at
  // the owner's request; set SPEAKER_IN_CARD to true to show it on the card too
  var SPEAKER_IN_CARD = false;

  // The speaker button inside each island: turns reading aloud off and on
  function addIslandSpeaker(form) {
    var mic = form && form.querySelector('.chat-mic');
    if (!mic || form.querySelector('.island-speaker')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'island-speaker';
    mic.parentNode.insertBefore(btn, mic);
    btn.addEventListener('click', function() { Voice.setMuted(!Voice.isMuted()); });
    syncSpeakers();
  }
  function syncSpeakers() {
    var off = Voice.isMuted();
    $('.island-speaker, .convo-speaker').each(function() {
      this.setAttribute('aria-pressed', off ? 'false' : 'true');
      this.setAttribute('aria-label', off ? 'Turn the voice on' : 'Turn the voice off');
      this.title = off ? 'Voice off: tap to turn it on' : 'Voice on: tap to turn it off';
      this.innerHTML = '<i class="bx ' + (off ? 'bx-volume-mute' : 'bx-volume-full') + '" aria-hidden="true"></i>';
    });
    if (off) {
      $('.rd.is-reading').removeClass('is-reading');
      $('.is-reading-aloud').removeClass('is-reading-aloud');
    }
  }
  $(document).on('promptnav:muted', syncSpeakers);

  // The card's pause button: pause while it reads, carry on when paused,
  // play the reading again once it has finished
  function syncPause() {
    var st = Voice.state();
    var look = st === 'speaking' ? ['bx-pause', 'Pause'] : st === 'paused' ? ['bx-play', 'Carry on'] : ['bx-revision', 'Play again'];
    $('.convo-pause').each(function() {
      this.innerHTML = '<i class="bx ' + look[0] + '" aria-hidden="true"></i>';
      this.setAttribute('aria-label', look[1]);
      this.title = look[1];
      this.hidden = Voice.isMuted();
    });
  }
  $(document).on('promptnav:voicestate promptnav:muted', syncPause);

  // The answer card's own buttons: speaker on/off, minimize (and close)
  function cardControls() {
    var off = Voice.isMuted();
    return '<span class="convo-controls">' +
      (!SPEAKER_IN_CARD ? '' : '<button type="button" class="convo-ctl convo-speaker" aria-pressed="' + (off ? 'false' : 'true') + '"' +
        ' aria-label="' + (off ? 'Turn the voice on' : 'Turn the voice off') + '" title="' + (off ? 'Voice off' : 'Voice on') + '">' +
        '<i class="bx ' + (off ? 'bx-volume-mute' : 'bx-volume-full') + '" aria-hidden="true"></i></button>') +
      '<button type="button" class="convo-ctl convo-pause"></button>' +
      '<button type="button" class="convo-ctl convo-min" aria-expanded="true" aria-label="Minimize" title="Minimize">' +
        '<i class="bx bx-minus" aria-hidden="true"></i></button>' +
      (SHOW_CARD_CLOSE ? '<button type="button" class="convo-ctl convo-close" aria-label="Close" title="Close">' +
        '<i class="bx bx-x" aria-hidden="true"></i></button>' : '') +
      '</span>';
  }

  function bindCardControls(chat) {
    var reply = chat.reply;
    $(reply).find('.convo-speaker').on('click', function() {
      Voice.setMuted(!Voice.isMuted());
    });
    $(reply).find('.convo-pause').on('click', function() {
      var st = Voice.state();
      if (st === 'speaking') Voice.pause();
      else if (st === 'paused') Voice.resume();
      else Voice.replay();
    });
    syncPause();
    $(reply).find('.convo-min').on('click', function() {
      var min = reply.classList.toggle('is-minimized');
      $(this).attr({ 'aria-expanded': min ? 'false' : 'true', 'aria-label': min ? 'Expand' : 'Minimize', title: min ? 'Expand' : 'Minimize' })
        .find('i').attr('class', 'bx ' + (min ? 'bx-chevron-up' : 'bx-minus'));
    });
    $(reply).find('.convo-close').on('click', function() {
      closedAt = Date.now();
      Voice.stopSpeaking();
      reply.hidden = true;
      reply.classList.remove('is-minimized');
    });
  }

  Chat.prototype.present = function(o) {
    // The visitor said "close" after asking: don't pop the answer up now
    if (closedAt > requestStartedAt && !o.arrival) return;
    var onScreen = this.handoff ? this.handoff() : this;
    if (onScreen !== this) return onScreen.present(o);
    var self = this;
    var voice = this.voiceTurn || o.voice;
    var lines = [].concat(o.lines || []).filter(Boolean);
    var links = (o.links || []).slice(0, 8);
    var next = o.next || [];
    this.currentLinks = links;

    var spokenLinks = '';
    if (links.length) {
      var named = links.slice(0, 4).map(function(l) { return l.label; });
      spokenLinks = (links.length === 1 ? 'There is a link here: ' : 'There are ' + links.length + ' links here: ') +
        list(named) + (links.length > 4 ? ', and more' : '') +
        '. To open one, say open and its name' + (links.length > 1 ? ', or say open the first link.' : '.');
    }
    var question = next.length ? 'What would you like to do next? You can say ' + list(next.map(function(n) {
      return n.toLowerCase();
    })).replace(' and ', ' or ') + '.' : 'What would you like to do next?';
    var hint = '<span class="convo-hint"><i class="bx bx-microphone"></i> ' +
      (Voice.isOn() ? 'Mic on: speak anytime, or say “stop”.' :
        'Tap the mic to talk, or type your next question.') + '</span>';

    // Number the read-aloud pieces: the lead comes first, then the lines
    var pieceNo = o.lead ? Voice.chunk([o.lead]).length : 0;
    var html = '<canvas class="convo-waves" aria-hidden="true"></canvas>' +
      // Header: what is being read (the island below already shows Sandeep)
      '<span class="convo-from">' +
        '<span class="convo-speaking" aria-hidden="true"><i></i><i></i><i></i></span>' +
        '<span class="convo-topic">' + escapeHtml(cardTopic(o)) + '</span>' +
        cardControls() + '</span>' +
      (o.lead ? '<strong class="convo-lead">' + escapeHtml(o.lead) + '</strong>' : '') +
      (lines.length ? '<span class="convo-body">' +
        lines.map(function(l) {
          // Each sentence is its own span, numbered like the pieces read aloud
          return '<span class="convo-summary">' + Voice.chunk([l]).map(function(piece) {
            return '<span class="rd" data-piece="' + (pieceNo++) + '">' + escapeHtml(piece) + '</span>';
          }).join(' ') + '</span>';
        }).join('') +
        '</span>' : '') +
      (links.length ? '<span class="convo-question">Links you can open</span><span class="prompt-choices convo-links">' +
        links.map(linkChip).join('') + '</span>' : '') +
      '<span class="convo-question">What would you like to do next?</span>' +
      '<span class="prompt-choices">' + next.map(function(n) {
        return '<button type="button" class="prompt-chip" data-next="' + escapeHtml(NEXT_PROMPTS[n] || n) + '">' + escapeHtml(n) + '</button>';
      }).join('') + '</span>' + hint;

    this.voiceTurn = false;
    this.say(html, true);
    this.reply.classList.add('is-conversation');
    this.reply.classList.remove('is-minimized');
    bindCardControls(this);
    Waves.attach(this.reply);
    $(this.reply).find('[data-next]').on('click', function() {
      Voice.stopSpeaking();
      self.input.value = '';
      self.handle($(this).data('next'), Voice.isOn());
    });
    $(this.reply).find('[data-link]').on('click', function(e) {
      var link = links[+$(this).data('link')];
      // External pages and PDFs open from the tap itself; the rest need the page's help
      if (link.external || /\.pdf$/i.test(link.href)) {
        Voice.stopSpeaking();
        return;
      }
      e.preventDefault();
      self.openLink(link);
    });
    if (voice) {
      var reply = this.reply;
      var body = reply.querySelector('.convo-body');
      var content = [o.lead].concat(lines).map(function(l) { return String(l || '').trim(); }).filter(Boolean);
      Voice.speak(this, content.concat([spokenLinks, question]).filter(Boolean), function() {
        $(reply).find('.rd.is-reading').removeClass('is-reading');
        reply.classList.remove('is-reading-aloud');
      }, {
        mood: o.mood,
        moodLines: content.length,
        lead: !!String(o.lead || '').trim(),
        onPiece: function(n) {
          $(reply).find('.rd.is-reading').removeClass('is-reading');
          var span = reply.querySelector('.rd[data-piece="' + n + '"]');
          reply.classList.add('is-reading-aloud');
          if (span && o.onSentence) o.onSentence(span.textContent);
          if (!span || !body) return;
          span.classList.add('is-reading');
          // Keep the sentence being read in view
          var top = span.offsetTop - body.clientHeight / 3;
          body.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
        }
      });
    }
  };

  // The mood each part of the site is read in (see MOODS in the voice)
  var SECTION_MOODS = {
    Testimonials: 'joyful',
    portfolio: 'upbeat', filter: 'upbeat', page: 'upbeat',
    facts: 'proud', education: 'proud',
    about: 'warm', hero: 'warm', contact: 'warm', resume: 'warm',
    experience: 'confident', skills: 'confident'
  };
  function moodFor(dest) {
    if (!dest) return 'warm';
    if (typeof dest === 'string') return SECTION_MOODS[dest] || 'warm';
    return SECTION_MOODS[dest.type === 'section' ? dest.target : dest.type] || SECTION_MOODS[dest.target] || 'warm';
  }

  // While the Portfolio is read aloud, its filter tabs follow the words:
  // "product design" shows Product Designs, "user interface" User Interface,
  // and so on; a sentence naming several steps through them in time with the
  // voice. Set SYNC_PORTFOLIO_TABS to false to keep the tabs still.
  var SYNC_PORTFOLIO_TABS = true;
  var TAB_WORDS = [
    { re: /\bai product design/i, filter: '.filter-ai' },
    { re: /\bproduct design/i, filter: '.filter-app' },
    { re: /\buser interface/i, filter: '.filter-card' },
    { re: /\bweb and graphic/i, filter: '.filter-web' }
  ];
  var tabTimers = [];
  function showTab(filter) {
    var tab = $('#portfolio-flters li[data-filter="' + filter + '"]');
    if (tab.length && !tab.hasClass('filter-active')) tab.trigger('click');
  }
  function syncPortfolioTabs(sentence) {
    if (!SYNC_PORTFOLIO_TABS) return;
    tabTimers.forEach(clearTimeout);
    tabTimers = [];
    if (/^say a project/i.test(sentence)) return showTab('*');
    var hits = [], taken = [];
    TAB_WORDS.forEach(function(w) {
      var re = new RegExp(w.re.source, 'gi'), m;
      while ((m = re.exec(sentence))) {
        var at = m.index, end = at + m[0].length;
        // "AI product design" is not also "product design"
        if (taken.some(function(t) { return at < t[1] && end > t[0]; })) continue;
        taken.push([at, end]);
        hits.push({ at: at, filter: w.filter });
      }
    });
    hits.sort(function(a, b) { return a.at - b.at; });
    // About 60 ms per character: the tab changes as its name is said
    hits.forEach(function(h) {
      tabTimers.push(setTimeout(function() { showTab(h.filter); }, h.at * 60));
    });
  }

  // Arrived somewhere after a spoken request: show and read it, then ask
  Chat.prototype.respond = function(dest, summary, arrival) {
    var lead = dest.type === 'resume' ? 'Here’s the resume download in Contact.' :
      dest.type === 'page' ? '' : 'This is ' + dest.label + '.';
    var overview = summary === undefined && dest.type === 'section' ? overviewFor(dest) : null;
    this.present({
      lead: lead,
      lines: overview || (summary !== undefined ? summary : summaryFor(dest)),
      links: linksFor(dest),
      next: overview ? [MORE_CHIP].concat(nextFor(dest)) : nextFor(dest),
      mood: moodFor(dest),
      onSentence: dest.target === 'portfolio' ? syncPortfolioTabs : null,
      voice: true
    });
    overviewShown = overview ? dest : null;
  };

  // After an overview: read everything in that section
  Chat.prototype.readFull = function(dest) {
    overviewShown = null;
    this.voiceTurn = false;
    this.present({
      lead: 'Here’s everything in ' + dest.label + '.',
      lines: summaryFor(dest),
      links: linksFor(dest),
      next: nextFor(dest),
      mood: moodFor(dest),
      onSentence: dest.target === 'portfolio' ? syncPortfolioTabs : null,
      voice: true
    });
  };

  // Answer a question from one piece of the page: go there, read just that
  Chat.prototype.answer = function(node, lead) {
    var self = this;
    var voice = this.voiceTurn;
    this.voiceTurn = false;
    var links = linksIn(node.el);
    var $item = $(node.el).closest('.portfolio-item');
    if ($item.length) {
      var page = findPage($item.find('a[href$=".html"]').attr('href') || '');
      if (page) links.unshift({ label: page.label + ' details page', detail: 'on this site', href: page.target, el: null, external: false });
    }
    var show = function() {
      flash($(node.el));
      self.voiceTurn = voice;
      self.present({
        lead: lead || 'Here’s what I found: ' + node.label + '.',
        lines: node.lines,
        links: links,
        next: NEXT[node.section] || NEXT.hero,
        mood: moodFor(node.section),
        // Kept when the answer moves to the other island
        voice: voice
      });
    };
    if (node.section === 'page') return show();
    var el = node.el;
    $('html, body').stop().animate({ scrollTop: Math.max(0, layoutTop(el) - 90) }, 1200, 'easeInOutExpo');
    setTimeout(show, 1250);
  };

  // Open a link a visitor asked for (by voice, typing or a tap)
  Chat.prototype.openLink = function(link) {
    var href = link.href;
    var label = '<strong>' + escapeHtml(link.label) + '</strong>';
    var voice = this.voiceTurn || Voice.isOn();
    this.voiceTurn = false;
    Voice.stopSpeaking();
    var speakIt = function(chat, msg) { if (voice) Voice.speak(chat, msg); };

    if (link.el && $(link.el).hasClass('venobox')) {
      link.el.click(); // opens in the page's own image viewer (records the spot)
      this.toast(ARROW + 'Opening ' + label);
      return speakIt(this, 'Opening ' + link.label + '.');
    }
    if (/^mailto:|^tel:/i.test(href)) {
      this.toast(ARROW + 'Opening ' + label);
      speakIt(this, 'Opening ' + link.label + '.');
      window.location.href = href;
      return;
    }
    if (!link.external && /\.html$/i.test(href)) {
      var page = findPage(href);
      this.voiceTurn = voice;
      if (page) return this.go(page);
      window.location.href = href;
      return;
    }
    var w = null;
    try { w = window.open(href, '_blank'); } catch (e) { /* blocked */ }
    if (w) {
      try { w.opener = null; } catch (e) { /* cross-origin */ }
      this.toast(ARROW + 'Opened ' + label + ' in a new tab.');
      speakIt(this, 'Opened ' + link.label + ' in a new tab.');
    } else {
      // Browsers only open new tabs from a tap: offer the link to tap
      this.currentLinks = [link];
      this.say('<i class="bx bx-error-circle"></i> Your browser blocked opening a new tab. Tap the link to open it:' +
        '<span class="prompt-choices">' + linkChip(link, 0) + '</span>', true);
      speakIt(this, 'Your browser blocked the new tab. Tap the link on screen to open ' + link.label + '.');
    }
  };

  // The mic stays on by itself now; kept so older calls still work
  Chat.prototype.listenNext = function() {};

  Chat.prototype.endConversation = function(message) {
    var onScreen = this.handoff ? this.handoff() : this;
    if (onScreen !== this) return onScreen.endConversation(message);
    this.voiceTurn = false;
    Voice.end();
    this.toast('<i class="bx bx-microphone-off"></i> ' + escapeHtml(message));
    // Never say the wake phrase out loud: the mic would hear it and wake up
    Voice.speak(this, message.replace(/“?Hey Sandeep”?/g, 'my name'));
  };

  // Carry a voice conversation across a page change (project pages, home page)
  var CARRY_KEY = 'promptNavVoiceArrival';

  function remember(dest) {
    try {
      sessionStorage.setItem(CARRY_KEY, JSON.stringify({ type: dest.type, target: dest.target, micOn: Voice.isOn() }));
    } catch (e) { /* storage unavailable: the next page just won't read itself */ }
  }

  function takeArrival() {
    try {
      var raw = sessionStorage.getItem(CARRY_KEY);
      sessionStorage.removeItem(CARRY_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  setInterval(function() {
    var pages = document.querySelectorAll('.island-face .face-page');
    if (!pages.length) return;
    facePage = (facePage + 1) % FACE_PAGES.length;
    Array.prototype.forEach.call(pages, function(el) {
      // A fresh element replays the fade-in without a class change, which
      // the island watches and would otherwise re-check its state every tick
      var next = document.createElement('em');
      next.className = 'face-page is-in';
      next.textContent = FACE_PAGES[facePage];
      el.parentNode.replaceChild(next, el);
    });
  }, 2600);

  function rotatePlaceholder(input, examples) {
    var index = 0;
    if (examples.length < 2) return;
    setInterval(function() {
      if (document.activeElement === input || input.value) return;
      // Don't replace the voice hints (wake word waiting, listening, reading)
      if (input.form && input.form.querySelector('.chat-mic.is-waiting, .chat-mic.is-on')) return;
      index = (index + 1) % examples.length;
      input.setAttribute('placeholder', examples[index]);
    }, 3000);
  }

  // Chat intents offered by the menu button
  var INTENTS = [
    { icon: 'bx-user', text: 'About', prompt: 'about me' },
    { icon: 'bx-briefcase', text: 'Experience', prompt: 'where have you worked' },
    { icon: 'bx-grid-alt', text: 'Portfolio', prompt: 'portfolio' },
    { icon: 'bx-bot', text: 'AI projects', prompt: 'show me your AI projects' },
    { icon: 'bx-book-open', text: 'Case studies', prompt: 'show me your case studies' },
    { icon: 'bx-joystick', text: 'Game UX', prompt: 'games' },
    { icon: 'bx-mobile-alt', text: 'Mobile apps', prompt: 'mobile apps' },
    { icon: 'bx-award', text: 'Certifications', prompt: 'certifications' },
    { icon: 'bx-wrench', text: 'Skills & tools', prompt: 'skills' },
    { icon: 'bx-trophy', text: 'Awards & kudos', prompt: 'awards' },
    { icon: 'bx-download', text: 'Resume', prompt: 'download your resume' },
    { icon: 'bx-envelope', text: 'Contact', prompt: 'how can I contact you' }
  ];

  function intentsHtml() {
    return '<div class="chat-menu-head"><p class="chat-menu-title">What would you like to see?</p>' +
      '<span class="chat-menu-actions">' +
        '<button type="button" class="chat-home-btn"><i class="bx bx-home" aria-hidden="true"></i> Home</button>' +
        '<button type="button" class="chat-close-btn" aria-label="Close menu"><i class="bx bx-x" aria-hidden="true"></i></button>' +
      '</span></div>' +
      '<button type="button" class="chat-wake" role="switch" aria-checked="false" hidden>' +
        '<i class="bx bx-microphone" aria-hidden="true"></i>' +
        '<span>Wake word: say <strong>“Hey Sandeep”</strong> to start talking</span>' +
        '<span class="wake-switch" aria-hidden="true"></span></button>' +
      '<div class="chat-intents">' +
      INTENTS.map(function(it) {
        return '<button type="button" class="chat-intent" data-prompt="' + escapeHtml(it.prompt) + '">' +
          '<i class="bx ' + it.icon + '" aria-hidden="true"></i> ' + escapeHtml(it.text) + '</button>';
      }).join('') + '</div>';
  }

  // Wire a menu button to its intents panel; picking an intent asks `chat`.
  var menus = [];
  function attachMenu(btn, menu, chat, root) {
    menu.innerHTML = intentsHtml();
    function set(open) {
      menu.hidden = !open;
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.querySelector('i').className = 'bx ' + (open ? 'bx-x' : 'bx-menu');
      if (open) {
        chat.reply.hidden = true;
        Voice.refresh(); // show the wake-word switch with its current state
        menu.querySelector('.chat-intent').focus();
      }
    }
    btn.addEventListener('click', function() { set(menu.hidden); });
    $(menu).on('click', '.chat-wake', function() {
      Voice.setWake(!Voice.wakeOn()); // straight from the tap: the mic may ask once
    });
    $(menu).on('click', '.chat-close-btn', function() {
      set(false);
      btn.focus();
    });
    $(menu).on('click', '.chat-home-btn', function() {
      set(false);
      if (IS_HOME) {
        if (readClick(chat, { id: 'hero', label: 'Home' })) return;
        chat.navNote(ARROW + 'Taking you to <strong>Home</strong>');
        scrollTo('hero');
      } else {
        window.location.href = 'index.html';
      }
    });
    $(menu).on('click', '.chat-intent', function() {
      set(false);
      chat.input.value = '';
      chat.handle($(this).data('prompt'));
    });
    var entry = { set: set, menu: menu, btn: btn, root: root };
    menus.push(entry);
    return entry;
  }

  // Close any open menu with Escape or a click elsewhere
  document.addEventListener('keydown', function(e) {
    if (e.key !== 'Escape') return;
    menus.forEach(function(m) {
      if (!m.menu.hidden) {
        e.preventDefault(); // this Escape closes the menu, not a spoken reply
        m.set(false);
        m.btn.focus();
      }
    });
  });
  document.addEventListener('click', function(e) {
    menus.forEach(function(m) {
      if (!m.menu.hidden && !m.root.contains(e.target)) m.set(false);
    });
  });

  // ---------- Mouse navigation reads aloud too ----------
  // Clicking the left menu, a section chip or one of its items reads that
  // place aloud, the same as asking for it by voice (recorded voice where
  // there is one). Set READ_ON_CLICK to false to make clicks silent again.
  var READ_ON_CLICK = true;

  function sectionDest(id) {
    for (var i = 0; i < DESTINATIONS.length; i++) {
      if (DESTINATIONS[i].type === 'section' && DESTINATIONS[i].target === id) return DESTINATIONS[i];
    }
    return null;
  }

  function filterDest(selector) {
    if (selector === '*') return sectionDest('portfolio');
    for (var i = 0; i < DESTINATIONS.length; i++) {
      if (DESTINATIONS[i].type === 'filter' && DESTINATIONS[i].target === selector) return DESTINATIONS[i];
    }
    return null;
  }

  // The readable pieces inside one element ("CBRE", "Awards"), as one piece
  function pieceFor(id, label) {
    var el = document.getElementById(id);
    if (!el) return null;
    index = index || buildIndex();
    var inside = index.filter(function(n) { return n.el === el || el.contains(n.el); });
    if (!inside.length) return null;
    return {
      el: el, section: inside[0].section, label: label,
      lines: inside.reduce(function(all, n) { return all.concat(n.lines); }, [])
    };
  }

  // Go to a place picked with the mouse and read it. Returns false when it
  // can't be read, so the caller just scrolls as before.
  function readClick(chat, item) {
    if (!READ_ON_CLICK || !IS_HOME || !chat) return false;
    Voice.stopSpeaking(); // a new click ends the reading under way
    var dest = item.filter ? filterDest(item.filter) : sectionDest(item.id);
    if (dest) {
      chat.voiceTurn = true;
      chat.go(dest);
      return true;
    }
    var piece = item.id && pieceFor(item.id, item.label);
    if (!piece) return false;
    chat.voiceTurn = true;
    chat.answer(piece, 'This is ' + item.label + '.');
    return true;
  }

  // The left menu (main.js scrolls; the reading takes over the scroll)
  $(document).on('click', '#navbar .nav-link', function() {
    var href = $(this).attr('href') || '';
    if (href.charAt(0) !== '#') return;
    readClick(heroChat || dockChat, { id: href.slice(1), label: $.trim($(this).text()) });
  });

  // ---------- Section chips with inner items (hero) ----------

  // Each section chip opens its inner items; each item scrolls to an element
  // (`id`), applies a portfolio filter (`filter`) or opens a link (`href`).
  var SECTION_TREE = [
    { label: 'Home', icon: 'bx-home', id: 'hero' },
    { label: 'About', icon: 'bx-user', id: 'about', items: [
      { label: 'Overview', icon: 'bx-user', id: 'about' },
      { label: 'Highlights', icon: 'bx-bar-chart-alt-2', id: 'about-highlights' },
      { label: 'What I bring', icon: 'bx-star', id: 'what-i-bring' },
      { label: 'Responsible AI', icon: 'bx-bot', id: 'bring-ai' },
      { label: 'Product strategy', icon: 'bx-map-alt', id: 'bring-strategy' },
      { label: 'Measurable outcomes', icon: 'bx-line-chart', id: 'bring-outcomes' },
      { label: 'Usability expertise', icon: 'bx-search-alt', id: 'bring-usability' },
      { label: 'Scalable systems', icon: 'bx-extension', id: 'bring-systems' }
    ] },
    { label: 'Certificates', icon: 'bx-award', id: 'facts', items: [
      { label: 'Overview', icon: 'bx-award', id: 'facts' },
      { label: 'Risk and AI (RAI)', icon: 'bx-shield-quarter', id: 'cert-rai' },
      { label: 'Product Management', icon: 'bx-award', id: 'cert-pm' },
      { label: 'Usability (CUA)', icon: 'bx-award', id: 'cert-cua' },
      { label: 'Business Analysis (CCBA)', icon: 'bx-award', id: 'cert-ccba' },
      { label: 'Interaction Designer', icon: 'bx-award', id: 'cert-cid' },
      { label: 'Skills & tools', icon: 'bx-wrench', id: 'skills' }
    ] },
    { label: 'Experience', icon: 'bx-briefcase', id: 'experience', items: [
      { label: 'Overview', icon: 'bx-briefcase', id: 'experience' },
      { label: 'CBRE', icon: 'bx-buildings', id: 'exp-cbre' },
      { label: 'Agility E Services', icon: 'bx-buildings', id: 'exp-agility' },
      { label: 'Kofax', icon: 'bx-buildings', id: 'exp-kofax' },
      { label: 'Kony Labs', icon: 'bx-buildings', id: 'exp-kony' },
      { label: 'Earlier experience', icon: 'bx-history', id: 'exp-earlier' },
      { label: 'Education', icon: 'bx-book', id: 'education' }
    ] },
    { label: 'Portfolio', icon: 'bx-palette', id: 'portfolio', items: [
      { label: 'All projects', icon: 'bx-grid-alt', filter: '*' },
      { label: 'Product Designs', icon: 'bx-user-check', filter: '.filter-app' },
      { label: 'User Interface', icon: 'bx-layout', filter: '.filter-card' },
      { label: 'Web & Graphic', icon: 'bx-brush', filter: '.filter-web' },
      { label: 'AI Product Design', icon: 'bx-bot', filter: '.filter-ai' }
    ] },
    { label: 'Kudos & Honors', icon: 'bx-trophy', id: 'Testimonials', items: [
      { label: 'Awards', icon: 'bx-trophy', id: 'kudos-awards' },
      { label: 'Testimonials', icon: 'bx-message-square-detail', id: 'kudos-testimonials' }
    ] },
    { label: 'Contact', icon: 'bx-envelope', id: 'contact', items: [
      { label: 'Overview', icon: 'bx-envelope', id: 'contact' },
      { label: 'Email', icon: 'bx-envelope', href: 'mailto:miryala.sandeep@gmail.com' },
      { label: 'Call', icon: 'bx-phone', href: 'tel:+918142814291' },
      { label: 'LinkedIn', icon: 'bxl-linkedin-square', href: 'https://www.linkedin.com/in/miryalasandeep', newTab: true },
      { label: 'Download resume', icon: 'bx-download', href: 'Miryala-Sandeep-Kumar-Product-Designer.pdf', newTab: true }
    ] }
  ];

  function buildSectionNav(chat) {
    var row = document.getElementById('prompt-sections');
    var sub = document.getElementById('prompt-subnav');
    if (!row || !sub) return;

    row.innerHTML = SECTION_TREE.map(function(sec, i) {
      var expandable = sec.items && sec.items.length;
      return '<button type="button" class="prompt-chip" data-section="' + i + '"' +
        (expandable ? ' aria-expanded="false" aria-controls="prompt-subnav"' : '') + '>' +
        '<i class="bx ' + sec.icon + '" aria-hidden="true"></i> ' + escapeHtml(sec.label) +
        (expandable ? ' <i class="bx bx-chevron-down chip-caret" aria-hidden="true"></i>' : '') + '</button>';
    }).join('');

    var open = -1;

    function close() {
      open = -1;
      sub.hidden = true;
      $(row).find('[aria-expanded]').attr('aria-expanded', 'false');
    }

    function show(i) {
      var sec = SECTION_TREE[i];
      open = i;
      $(row).find('[aria-expanded]').attr('aria-expanded', 'false');
      $(row).find('[data-section="' + i + '"]').attr('aria-expanded', 'true');
      sub.innerHTML = '<span class="subnav-title">' + escapeHtml(sec.label) + '</span>' +
        sec.items.map(function(item, j) {
          var icon = 'bx ' + item.icon;
          if (item.href) {
            return '<a class="prompt-chip sub-chip" href="' + escapeHtml(item.href) + '"' +
              (item.newTab ? ' target="_blank" rel="noopener"' : '') + '>' +
              '<i class="' + icon + '" aria-hidden="true"></i> ' + escapeHtml(item.label) + '</a>';
          }
          return '<button type="button" class="prompt-chip sub-chip" data-item="' + j + '">' +
            '<i class="' + icon + '" aria-hidden="true"></i> ' + escapeHtml(item.label) + '</button>';
        }).join('');
      sub.hidden = false;
      chat.reply.hidden = true;
    }

    $(row).on('click', '[data-section]', function() {
      var i = +$(this).data('section');
      var sec = SECTION_TREE[i];
      if (!sec.items) {
        close();
        if (!readClick(chat, sec)) scrollTo(sec.id);
        return;
      }
      if (open === i) close();
      else show(i);
    });

    $(sub).on('click', '[data-item]', function() {
      var item = SECTION_TREE[open].items[+$(this).data('item')];
      if (readClick(chat, item)) return close();
      if (item.filter) {
        $('#portfolio-flters li[data-filter="' + item.filter + '"]').trigger('click');
        chat.navNote(ARROW + 'Showing <strong>' + escapeHtml(item.label) + '</strong>');
        scrollTo('portfolio');
      } else {
        chat.navNote(ARROW + 'Taking you to <strong>' + escapeHtml(item.label) + '</strong>');
        scrollTo(item.id);
      }
      close();
    });

    // Following a link item (email, LinkedIn, resume) also closes the panel
    $(sub).on('click', 'a', close);
  }

  // ---------- Hero prompt (home page only) ----------

  var heroForm = document.getElementById('prompt-form');
  var heroChat = null;
  if (heroForm) {
    var heroInput = document.getElementById('prompt-input');
    heroChat = new Chat(heroForm, heroInput, document.getElementById('prompt-reply'));
    rotatePlaceholder(heroInput, (heroInput.getAttribute('data-examples') || '').split('|'));
    buildSectionNav(heroChat);
    // Island states on the hero bar too: listening / speaking follow its mic
    var heroMic = heroForm.querySelector('.chat-mic');
    if (heroMic) {
      new MutationObserver(function() {
        heroForm.classList.toggle('is-listening', heroMic.classList.contains('is-listening'));
        heroForm.classList.toggle('is-speaking', heroMic.classList.contains('is-speaking'));
      }).observe(heroMic, { attributes: true, attributeFilter: ['class'] });
    }
    // Dynamic Island: a compact pill until the visitor types, talks, or an
    // answer shows; then it expands to the full search bar
    var heroWrap = heroForm.parentNode;
    var heroFace = heroForm.querySelector('.island-face');
    var heroFrame = 0;
    var updateHeroIsland = function() {
      cancelAnimationFrame(heroFrame);
      heroFrame = requestAnimationFrame(function() {
        var mic = heroForm.querySelector('.chat-mic');
        var expanded = heroOpened || heroForm.contains(document.activeElement) || !!heroInput.value ||
          (mic && mic.classList.contains('is-on')) || !heroChat.reply.hidden;
        heroWrap.classList.toggle('is-compact', !expanded);
      });
    };
    // Tapped open: it stays open until the visitor taps outside it or presses
    // Escape, even if focus leaves the page (e.g. the browser's mic prompt)
    var heroOpened = false;
    // The whole pill opens it, not just its text line (avatar, edges, bars)
    if (heroFace) {
      heroForm.addEventListener('click', function(e) {
        if (!heroWrap.classList.contains('is-compact') && !heroFace.contains(e.target)) return;
        heroOpened = true;
        heroWrap.classList.remove('is-compact');
        heroInput.focus();
      });
    }
    document.addEventListener('pointerdown', function(e) {
      if (heroOpened && !heroWrap.contains(e.target)) { heroOpened = false; updateHeroIsland(); }
    }, true);
    heroInput.addEventListener('keydown', function(e) {
      if (e.key === 'Escape' && heroOpened) { heroOpened = false; heroInput.blur(); updateHeroIsland(); }
    });
    heroForm.addEventListener('focusin', updateHeroIsland);
    heroForm.addEventListener('focusout', function() { setTimeout(updateHeroIsland, 150); });
    heroInput.addEventListener('input', updateHeroIsland);
    new MutationObserver(updateHeroIsland).observe(heroForm, { subtree: true, attributes: true, attributeFilter: ['class'] });
    new MutationObserver(updateHeroIsland).observe(heroChat.reply, { attributes: true, attributeFilter: ['hidden'] });
    updateHeroIsland();

    var heroMenuBtn = document.getElementById('hero-menu-btn');
    if (heroMenuBtn) {
      attachMenu(heroMenuBtn, document.getElementById('hero-menu'), heroChat, heroForm.parentNode);
    }
  }

  // ---------- Docked chatbot (every page) ----------

  var dock = document.createElement('div');
  // island-glow: the multi-colour ring and glow while compact (see HERO MOTION in style.css); remove to turn off
  dock.className = 'chat-dock island-glow';
  dock.id = 'chat-dock';
  dock.innerHTML =
    '<div class="chat-menu" id="chat-menu" role="menu" aria-label="Chat intents" hidden></div>' +
    '<div class="chat-reply" role="status" aria-live="polite" hidden></div>' +
    '<form class="chat-bar" role="search" autocomplete="off">' +
      // Compact "island" face, shown while the chatbot is idle
      '<span class="island-avatar-wrap" aria-hidden="true">' + '<img class="island-avatar" src="assets/img/avatar-sandeep.jpg" alt="" width="34" height="34">' + '</span>' +
      '<button type="button" class="island-face" aria-label="Open the chatbot"><span>Ask Sandeep anything</span></button>' +
      '<span class="island-wave" aria-hidden="true"><i></i><i></i><i></i><i></i></span>' +
      '<button type="button" class="chat-menu-btn" aria-label="Show chat options" aria-expanded="false" aria-controls="chat-menu">' +
        '<i class="bx bx-menu" aria-hidden="true"></i></button>' +
      '<label for="chat-input" class="visually-hidden">Ask about Sandeep’s work</label>' +
      '<input id="chat-input" type="text" enterkeyhint="go" spellcheck="false" placeholder="Ask me anything…">' +
      '<button type="button" class="chat-mic" aria-label="Speak your request" aria-pressed="false" hidden><i class="bx bx-microphone" aria-hidden="true"></i></button>' +
    '</form>';
  document.body.appendChild(dock);
  document.body.classList.add('has-chat-dock');

  var dockInput = dock.querySelector('#chat-input');
  var dockChat = new Chat(dock.querySelector('.chat-bar'), dockInput, dock.querySelector('.chat-reply'), { autoHide: true });
  // The hero prompt hands a voice conversation to the dock once it scrolls away
  if (heroChat) {
    heroChat.handoff = function() {
      return dock.classList.contains('is-hidden') ? heroChat : dockChat;
    };
  }

  // A status message from the dock while it is hidden (top of the home
  // page) shows in the hero prompt instead
  dockChat.offscreen = function() {
    return heroChat && dock.classList.contains('is-hidden') ? heroChat : null;
  };

  var dockMenu = attachMenu(dock.querySelector('.chat-menu-btn'), dock.querySelector('.chat-menu'), dockChat, dock);

  rotatePlaceholder(dockInput, ['Ask me anything…', 'Try “show me AI projects”', 'Try “where have you worked?”',
    'Try “download your resume”', 'Try “how can I contact you?”']);

  // ---------- Sound bars inside the island while it reads aloud ----------
  // A row of bars over the text box of each island (top and bottom), moving
  // in a speech-like rhythm whenever the site reads aloud.
  var IslandBars = (function() {
    var BARS = 28;
    var EQ_WIDTH = 176; // px: the width the bars have on a phone
    var hosts = [];
    var running = false;
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var level = 0, target = 0, nextBeat = 0;

    function add(form) {
      var input = form && form.querySelector('input');
      if (!input) return;
      var eq = document.createElement('span');
      eq.className = 'island-eq';
      eq.setAttribute('aria-hidden', 'true');
      var html = '';
      for (var i = 0; i < BARS; i++) html += '<i></i>';
      eq.innerHTML = html;
      form.appendChild(eq);
      var bars = [].slice.call(eq.children).map(function(el, i) {
        return { el: el, v: 0.15, seed: Math.random() * 10, shape: 0.45 + 0.55 * Math.sin(Math.PI * (i + 0.5) / BARS) };
      });
      hosts.push({ form: form, input: input, eq: eq, bars: bars });
      new MutationObserver(wake).observe(form.closest('.chat-dock') || form, { attributes: true, attributeFilter: ['class'] });
    }

    function speaking(h) {
      var root = h.form.closest('.chat-dock') || h.form;
      return root.classList.contains('is-speaking');
    }

    function frame(time) {
      var any = false;
      // Speech rhythm: a new syllable every 110-260 ms, now and then a pause
      if (time > nextBeat) {
        target = Math.random() < 0.12 ? 0.08 : 0.45 + Math.random() * 0.55;
        nextBeat = time + 110 + Math.random() * 150;
      }
      level += (target - level) * 0.25;
      var t = time / 1000;
      hosts.forEach(function(h) {
        var on = speaking(h);
        h.form.classList.toggle('has-eq', on);
        if (!on) return;
        any = true;
        // Sit over the text box as one tight cluster, centred: the phone's
        // look on every screen (spread over a wide box they read as dots)
        var eqW = Math.min(h.input.offsetWidth, EQ_WIDTH);
        h.eq.style.left = (h.input.offsetLeft + (h.input.offsetWidth - eqW) / 2) + 'px';
        h.eq.style.width = eqW + 'px';
        h.bars.forEach(function(b, i) {
          var wobble = 0.55 + 0.45 * Math.sin(t * (5 + b.seed % 3) + b.seed + i * 0.7);
          // Reduced motion: a slow, gentle swell instead of the speech rhythm
          var want = document.documentElement.classList.contains('voice-paused') ? 0.12 * b.shape :
            reduced ? b.shape * (0.3 + 0.22 * (1 + Math.sin(t * 1.6 + i * 0.35))) :
            b.shape * (0.18 + 0.82 * level * wobble);
          b.v += (want - b.v) * (want > b.v ? 0.5 : 0.18);
          b.el.style.transform = 'scaleY(' + Math.max(0.08, Math.min(1, b.v)).toFixed(3) + ')';
        });
      });
      if (any) requestAnimationFrame(frame);
      else running = false;
    }

    function wake() {
      if (running) return;
      running = true;
      requestAnimationFrame(frame);
    }

    return { add: add, wake: wake };
  })();
  IslandBars.add(document.getElementById('prompt-form'));
  IslandBars.add(dock.querySelector('.chat-bar'));
  addIslandSpeaker(document.getElementById('prompt-form'));
  addIslandSpeaker(dock.querySelector('.chat-bar'));

  // ---------- Dynamic Island behaviour ----------
  // Idle: a compact black pill. Typing, listening, speaking, a menu or an
  // answer on screen: it expands into the full bar, and collapses again once
  // everything is idle.
  var islandFrame = 0;
  function updateIsland() {
    cancelAnimationFrame(islandFrame);
    islandFrame = requestAnimationFrame(function() {
      var mic = dock.querySelector('.chat-mic');
      var listening = mic && mic.classList.contains('is-listening');
      var speaking = mic && mic.classList.contains('is-speaking');
      var expanded = dockOpened || dock.contains(document.activeElement) || !!dockInput.value ||
        !menu.hidden || !dockChat.reply.hidden || Voice.isOn();
      dock.classList.toggle('is-compact', !expanded);
      dock.classList.toggle('is-listening', !!listening);
      dock.classList.toggle('is-speaking', !!speaking);
    });
  }
  var menu = dock.querySelector('.chat-menu');
  new MutationObserver(function(records) {
    for (var i = 0; i < records.length; i++) {
      if (records[i].target !== dock) return updateIsland();
    }
  }).observe(dock, { subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });
  dock.addEventListener('focusin', updateIsland);
  dock.addEventListener('focusout', function() { setTimeout(updateIsland, 150); });
  dockInput.addEventListener('input', updateIsland);
  // Tapped open: it stays open until the visitor taps outside it or presses
  // Escape, even if focus leaves the page (e.g. the browser's mic prompt)
  var dockOpened = false;
  // The whole pill opens it, not just its text line
  var dockFace = dock.querySelector('.island-face');
  dock.querySelector('.chat-bar').addEventListener('click', function(e) {
    if (!dock.classList.contains('is-compact') && !dockFace.contains(e.target)) return;
    dockOpened = true;
    dock.classList.remove('is-compact');
    dockInput.focus();
  });
  document.addEventListener('pointerdown', function(e) {
    if (dockOpened && !dock.contains(e.target)) { dockOpened = false; updateIsland(); }
  }, true);
  dockInput.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && dockOpened) { dockOpened = false; dockInput.blur(); updateIsland(); }
  });
  updateIsland();

  // ---------- Project details panel (home page) ----------
  // Opening a project loads its details into a full-screen panel over the
  // home page instead of a new page, so voice keeps working (a new page
  // can't restart the mic or speak until the visitor taps again).
  Project = (function() {
    var panel = null;
    var returnY = 0;
    var pushed = false;

    function close(silent) {
      if (!panel) return false;
      panel.remove();
      panel = null;
      document.body.classList.remove('project-open');
      setDockVisible(dockShouldShow());
      if (!silent) window.scrollTo(0, returnY);
      if (pushed) {
        pushed = false;
        try { history.back(); } catch (e) { /* ignore */ }
      }
      index = null; // forget the panel's text in the search index
      return true;
    }

    function open(href, label) {
      if (panel) close(true);
      returnY = window.pageYOffset;
      return fetch(href, { credentials: 'same-origin' }).then(function(r) {
        if (!r.ok) throw new Error('fetch');
        return r.text();
      }).then(function(html) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        var details = doc.querySelector('#portfolio-details');
        if (!details) throw new Error('no details');
        details.setAttribute('data-screens', details.querySelectorAll('.portfolio-details-carousel img').length);
        var title = (doc.querySelector('.breadcrumbs-title h2') || {}).textContent || label || 'Project';
        panel = document.createElement('div');
        panel.className = 'project-panel';
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-modal', 'true');
        panel.setAttribute('aria-label', title.trim());
        panel.innerHTML =
          '<div class="project-panel-bar">' +
            '<button type="button" class="project-back"><i class="bx bx-arrow-back" aria-hidden="true"></i> Back to Portfolio</button>' +
            '<h2 class="project-panel-title">' + escapeHtml(title.trim()) + '</h2>' +
            '<a class="project-full" href="' + escapeHtml(href) + '">Open full page <i class="bx bx-link-external" aria-hidden="true"></i></a>' +
          '</div>' +
          '<div class="project-panel-body container"></div>';
        panel.querySelector('.project-panel-body').appendChild(document.importNode(details, true));
        document.body.appendChild(panel);
        document.body.classList.add('project-open');
        setDockVisible(true);
        panel.querySelector('.project-back').addEventListener('click', function() { close(); });
        var carousel = $(panel).find('.portfolio-details-carousel');
        if (carousel.length && $.fn.owlCarousel) carousel.owlCarousel({ autoplay: true, dots: true, loop: true, items: 1 });
        try {
          history.pushState({ project: href }, '', '#project');
          pushed = true;
        } catch (e) { pushed = false; }
        panel.querySelector('.project-back').focus();
        return true;
      }).catch(function() {
        window.location.href = href; // couldn't load it here: open the page itself
        return false;
      });
    }

    // Browser Back closes the panel
    window.addEventListener('popstate', function() {
      if (panel) {
        pushed = false;
        close();
      }
    });
    // Escape closes it too
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape' && panel && !viewerOpen()) close();
    });
    // "View Details" on a portfolio card opens the panel
    $(document).on('click', '.portfolio-container a[href$=".html"]', function(e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1) return; // new tab requested
      e.preventDefault();
      var href = $(this).attr('href');
      var page = findPage(href) || { type: 'page', target: href, label: 'Project' };
      open(href, page.label).then(function(ok) {
        if (ok && Voice.isOn()) dockChat.respond(page, pageSummary());
      });
    });

    return {
      available: function() { return IS_HOME && !!window.fetch && !!window.DOMParser; },
      isOpen: function() { return !!panel; },
      element: function() { return panel; },
      open: open,
      close: close
    };
  })();

  var heroInView = false;
  function dockShouldShow() {
    return document.body.classList.contains('project-open') || !heroForm || !heroInView;
  }

  // On the home page the dock stays out of the way while the hero prompt is on screen
  function setDockVisible(visible) {
    dock.classList.toggle('is-hidden', !visible);
    if (visible) dock.removeAttribute('inert');
    else {
      dock.setAttribute('inert', '');
      dockMenu.set(false);
    }
  }

  if (heroForm && 'IntersectionObserver' in window) {
    setDockVisible(false);
    new IntersectionObserver(function(entries) {
      heroInView = entries[0].isIntersecting;
      setDockVisible(dockShouldShow());
    }).observe(heroForm);
  }

  // Apply a portfolio filter requested from another page (index.html?filter=.filter-ai#portfolio)
  if (IS_HOME) {
    var match = /[?&]filter=([^&#]+)/.exec(window.location.search);
    if (match) {
      var filter = decodeURIComponent(match[1]);
      $(window).on('load', function() {
        setTimeout(function() {
          $('#portfolio-flters li').filter(function() { return $(this).data('filter') === filter; }).trigger('click');
        }, 50);
      });
    }
  }

  // Press "/" anywhere to start typing a request
  document.addEventListener('keydown', function(e) {
    var tag = (e.target.tagName || '').toLowerCase();
    if (e.key !== '/' || tag === 'input' || tag === 'textarea' || e.target.isContentEditable) return;
    e.preventDefault();
    if (dock.classList.contains('is-hidden') && heroForm) {
      heroForm.parentNode.classList.remove('is-compact');
      document.getElementById('prompt-input').focus();
    }
    else {
      dock.classList.remove('is-compact'); // open the island first
      dockInput.focus();
    }
  });

  // Arrived here from a spoken request on another page: read this page out
  var arrival = takeArrival();
  if (arrival) {
    var arrivedAt = arrival.type === 'page' ? findPage(arrival.target) :
      DESTINATIONS.filter(function(d) { return d.type === arrival.type && d.target === arrival.target; })[0];
    if (arrivedAt) {
      $(window).on('load', function() {
        // Let the page settle (and scroll to its section) before reading it
        setTimeout(function() {
          // Turn the mic back on if it was on (browser speech only; the
          // claude.ai viewer needs a tap)
          if (arrival.micOn) Voice.resume(dockChat);
          if (arrivedAt.type === 'page') dockChat.respond(arrivedAt, pageSummary(), true);
          else if (IS_HOME) dockChat.respond(arrivedAt, undefined, true);
        }, arrivedAt.type === 'page' ? 300 : 1800);
      });
    }
  }

  // Exposed for testing in the browser console
  // ---------- Resume download ----------
  // Every resume link (contact button, menu, answer cards) saves the PDF.
  // In the claude.ai viewer the page runs in a sandbox that blocks new tabs
  // and plain downloads, so the viewer's own save prompt is used there; on
  // the live site the browser downloads it (phones often can't show a PDF
  // in a tab, so it is saved rather than opened).
  var RESUME_NAME = 'Miryala-Sandeep-Kumar-Product-Designer.pdf';
  var viewerDownloads = null;
  if (window.claude && typeof window.claude.use === 'function') {
    window.claude.use('downloads').then(function(d) { viewerDownloads = d || null; }).catch(function() {});
  }
  function isResumeLink(a) {
    var href = a && a.getAttribute('href');
    return !!href && /\.pdf($|[?#])/i.test(href) && /miryala|resume/i.test(href);
  }
  function resumeNotice(html) {
    var chat = (dockChat && !$('#chat-dock').hasClass('is-hidden')) ? dockChat : (heroChat || dockChat);
    if (chat && chat.toast) chat.toast(html);
  }
  document.addEventListener('click', function(e) {
    var a = e.target && e.target.closest && e.target.closest('a[href]');
    if (!isResumeLink(a)) return;
    Voice.stopSpeaking();
    if (!viewerDownloads) {
      // Live site: download straight away with a clear file name
      a.setAttribute('download', RESUME_NAME);
      a.removeAttribute('target');
      return;
    }
    e.preventDefault();
    fetch(a.getAttribute('href')).then(function(r) {
      if (!r.ok) throw new Error('missing');
      return r.blob();
    }).then(function(blob) {
      return viewerDownloads.save({ filename: RESUME_NAME, data: blob });
    }).then(function() {
      resumeNotice('<i class="bx bx-download"></i> Resume saved.');
    }, function(err) {
      var code = err && err.code;
      if (code === 'declined') return; // the visitor said no
      if (code === 'rate_limited') return resumeNotice('<i class="bx bx-time"></i> A save is already open. Try again in a moment.');
      // Anything else: open it the ordinary way
      try { window.open(a.href, '_blank', 'noopener'); } catch (x) { /* blocked */ }
    });
  }, true);

  // Wake word left on: start listening quietly again on this page
  $(window).on('load', function() { setTimeout(function() { Voice.resumeWake(); }, 600); });
  // Back on this tab: browsers stop the mic while it is hidden
  document.addEventListener('visibilitychange', function() {
    if (document.visibilityState === 'visible') setTimeout(function() { Voice.resumeWake(); }, 400);
  });

  // Every visit starts clean, including pages restored with Back/Forward:
  // no previous search text, answers, open menus or section panels
  function resetChats() {
    clearAllInputs();
    allChats.forEach(function(chat) {
      clearTimeout(chat.hideTimer);
      chat.reply.hidden = true;
      chat.reply.innerHTML = '';
      chat.currentLinks = [];
    });
    menus.forEach(function(m) { if (!m.menu.hidden) m.set(false); });
    var sub = document.getElementById('prompt-subnav');
    if (sub) {
      sub.hidden = true;
      $('#prompt-sections [aria-expanded]').attr('aria-expanded', 'false');
    }
  }
  window.addEventListener('pageshow', function(e) {
    if (e.persisted) {
      Voice.end();
      resetChats();
    }
  });
  // Browsers may refill text boxes after a reload: empty them once loaded
  $(window).on('load', clearAllInputs);

  window.promptNav = { interpret: interpret, summaryFor: summaryFor, pageSummary: pageSummary, voiceName: Voice.voiceName, voicePauses: Voice.pauses,
    voiceMisses: Voice.misses, voiceJob: Voice.job, voiceRecorded: Voice.recorded };

})(jQuery);
