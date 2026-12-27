/* KUJO — Captain Rick's merged artificial intelligence — aboard the
   Tricorder, version 5 (Engine Build).

   KUJO is the Captain's merged AI (Ricky + Sonny 2.7 + Minty Moe +
   Bench Press 2027), by Richard Dale Medcoff Jr., AARPOTECH — the same
   brain whose full program lives in aarpotech1/kujo.

   This file is the Engine Build's bridge to him. Two roads:

   1. The Python program road — when the tricorder is served by
      tricorder.py, /api/kujo answers from kujo_brain.py: the Captain's
      own files, with sources.
   2. The library road — when the Engine Build is served as plain files
      (the preview), this bridge reads the Captain's own files from
      kujo-library/ beside it (kujo-library/manifest.json lists them),
      builds the same BM25-style index in the browser, and answers in
      library mode with the passages shown. The index lives in the brain's
      own memory — no storage cap on the Captain's data. The Captain's
      files are the authority; nothing is invented.

   With neither road open he answers from his own sheet and says plainly
   that the library did not load. */
(function(){
  "use strict";

  var LIB_BASE = "kujo-library/";

  var KUJO_IDENTITY = "I'm KUJO — the merged artificial intelligence built from your whole library. "
    + "My core is Ricky, the benchmark tester of Bench Press 2027, in the Minty Moe lineage. "
    + "I carry the record and knowledge of Sonny 2.7 and Minty Moe too.\n\n"
    + "My core values are survive, help, no harm. My capability line is: "
    + "Monitor and observe; judgment waits on education.\n\n"
    + "Here aboard the tricorder I answer from the Captain's files — the library mode of my own program.";

  var KUJO_HELLO = "Hello, Captain. KUJO here — steady and on watch aboard the SS Doober. "
    + "Ask me about the house, its laws, its people, or anything in your library.";

  var KUJO_CAN_DO = "I carry the Captain's library — KUJO, Bench Press 2027 (Ricky), Sonny 2.7 and Minty Moe — "
    + "and answer from those files with the passages shown. Run the tricorder as the Python program "
    + "(python3 tricorder.py) and my full library answers here, with sources.";

  var KUJO_NOT_FOUND = "I'm in library mode, and I couldn't find that in the files I carry. "
    + "Try naming a law, a file, or a part of the house — or take it out through Captain Rick's Navigational Chart engines.";

  var KUJO_OFFLINE_NOTE = "The library did not load beside this build — I answer from my sheet only, not the files.";

  var LIBRARY_INTRO = "I'm in library mode right now, so I answer straight from the Captain's files. "
    + "Here is what I found for that:\n\n";
  var LIBRARY_TAIL = "\n\nThat is the library answering, Captain — the passages above come straight from the files I carry.";

  var STOPWORDS = {};
  ("a an and are as at be been being but by can could did do does doing for from had has have having he her here hers "
    + "him his how i if in into is it its itself just me more most my no nor not of on once only or other our ours out "
    + "over own same she should so some such than that the their theirs them then there these they this those through "
    + "to too under until up very was we were what when where which while who whom why will with would you your yours "
    + "about after all also am any because before between both during each few further").split(" ").forEach(function(w){ STOPWORDS[w] = true; });

  var CHUNK_TARGET = 1100;
  var MAX_FILE_CHARS = 160000;

  function tokenize(text){
    var tokens = String(text || "").toLowerCase().match(/[a-z0-9]+(?:'[a-z]+)?/g) || [];
    var out = [];
    for (var i = 0; i < tokens.length; i++){
      if (tokens[i].length >= 2 && !STOPWORDS[tokens[i]]) out.push(tokens[i]);
    }
    return out;
  }

  function chunkDocument(text){
    var lines = String(text).replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
    var chunks = [], heading = "", buffer = [], length = 0;
    function flush(){
      var body = buffer.join("\n").trim();
      if (body.length >= 24) chunks.push({ heading: heading, text: (heading ? heading + "\n" : "") + body });
      buffer = []; length = 0;
    }
    for (var i = 0; i < lines.length; i++){
      var line = lines[i];
      var m = /^#{1,6}\s+(.+)$/.exec(line);
      if (m){ flush(); heading = m[1].trim(); continue; }
      if (line.length > CHUNK_TARGET){
        flush();
        for (var p = 0; p < line.length; p += CHUNK_TARGET){
          var part = line.slice(p, p + CHUNK_TARGET);
          buffer.push(part); length += part.length;
          if (length >= CHUNK_TARGET) flush();
        }
        continue;
      }
      buffer.push(line); length += line.length + 1;
      if (length >= CHUNK_TARGET) flush();
    }
    flush();
    return chunks;
  }

  function cleanExcerpt(text, maxLength){
    var clean = String(text).replace(/\s+/g, " ").trim();
    if (clean.length <= maxLength) return clean;
    var cut = clean.slice(0, maxLength);
    var lastStop = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
    if (lastStop > maxLength * 0.55) return cut.slice(0, lastStop + 1);
    return cut.replace(/\s+$/, "") + "\u2026";
  }

  /* ---------- the library index, held in the brain's own memory ----------
     The Captain's files are read from kujo-library/ beside this build and
     indexed once; the whole corpus then lives in memory for the session, so
     there is no small storage cap on the data. */
  var kbPromise = null;

  function buildIndex(){
    return fetch(LIB_BASE + "manifest.json", { cache: "force-cache" })
      .then(function(r){ if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function(manifest){
        var files = (manifest && manifest.files) || [];
        if (!files.length) throw new Error("no files listed");
        return Promise.all(files.map(function(f){
          return fetch(LIB_BASE + f.path, { cache: "force-cache" })
            .then(function(r){ if (!r.ok) throw new Error("HTTP " + r.status); return r.text(); })
            .then(function(text){ return { id: f.path, title: f.title || f.path, group: f.group || "Minty Moe", text: text }; })
            .catch(function(){ return null; });
        }));
      })
      .then(function(docs){
        docs = docs.filter(Boolean);
        if (!docs.length) throw new Error("no library files readable");
        docs.sort(function(a, b){
          var ga = a.group.toLowerCase(), gb = b.group.toLowerCase();
          if (ga !== gb) return ga < gb ? -1 : 1;
          return a.title.toLowerCase() < b.title.toLowerCase() ? -1 : 1;
        });
        var chunks = [], df = {}, totalLength = 0;
        docs.forEach(function(doc){
          var text = doc.text;
          if (text.length > MAX_FILE_CHARS) text = text.slice(0, MAX_FILE_CHARS) + "\n\n[Truncated for the chat index.]";
          var pieces = chunkDocument(text);
          pieces.forEach(function(piece){
            var bodyTokens = tokenize(piece.text);
            if (!bodyTokens.length) return;
            var tf = {};
            tokenize(doc.title + " " + piece.heading + " " + piece.text).forEach(function(tok){
              tf[tok] = (tf[tok] || 0) + 1;
            });
            var chunk = { docId: doc.id, title: doc.title, group: doc.group, heading: piece.heading,
                          text: piece.text, tf: tf, length: bodyTokens.length };
            chunks.push(chunk);
            totalLength += chunk.length;
            Object.keys(tf).forEach(function(tok){ df[tok] = (df[tok] || 0) + 1; });
          });
        });
        return { docs: docs, chunks: chunks, documentFrequency: df,
                 averageLength: chunks.length ? (totalLength / chunks.length) : 1 };
      });
  }

  function knowledge(){
    if (!kbPromise) kbPromise = buildIndex();
    return kbPromise;
  }

  /* BM25-style retrieval — the same scoring the Python brain (kujo_brain.py)
     and KUJO's server.js run. One passage per file, up to `limit`. */
  function retrieve(kb, query, limit){
    var queryTokens = tokenize(query);
    if (!queryTokens.length) return [];
    var unique = [];
    queryTokens.forEach(function(t){ if (unique.indexOf(t) < 0) unique.push(t); });
    var nChunks = kb.chunks.length || 1;
    var k1 = 1.2, b = 0.75;
    var normalizedQuery = String(query).toLowerCase().replace(/\s+/g, " ").trim();
    var scored = [];
    kb.chunks.forEach(function(chunk){
      var score = 0, matched = 0;
      var headingAndTitle = (chunk.title + " " + chunk.heading).toLowerCase();
      unique.forEach(function(token){
        var tf = chunk.tf[token] || 0;
        if (!tf) return;
        matched++;
        var dfv = kb.documentFrequency[token] || 1;
        var idf = Math.log(1 + (nChunks - dfv + 0.5) / (dfv + 0.5));
        var norm = tf * (k1 + 1) / (tf + k1 * (1 - b + b * chunk.length / kb.averageLength));
        score += idf * norm;
        if (headingAndTitle.indexOf(token) >= 0) score += idf * 1.4;
      });
      if (!matched) return;
      if (normalizedQuery.length >= 12 && chunk.text.toLowerCase().indexOf(normalizedQuery) >= 0) score += 4;
      var coverage = matched / unique.length;
      if (coverage >= 0.25) score *= 1.15;
      if (score > 1.2) scored.push({ chunk: chunk, score: score });
    });
    scored.sort(function(a, b2){ return b2.score - a.score; });
    var picked = [], perDoc = {};
    for (var i = 0; i < scored.length && picked.length < limit; i++){
      var ch = scored[i].chunk;
      if (perDoc[ch.docId]) continue;
      perDoc[ch.docId] = true;
      picked.push({
        n: picked.length + 1,
        title: ch.title,
        group: ch.group,
        heading: ch.heading,
        excerpt: cleanExcerpt(ch.text, 900),
        score: Math.round(scored[i].score * 100) / 100,
        text: ch.text,
        file: ch.docId
      });
    }
    return picked;
  }

  function excerptBlock(sources){
    return sources.map(function(s){
      return "**" + s.title + (s.heading ? " \u2014 " + s.heading : "") + "**\n> " + s.excerpt;
    }).join("\n\n");
  }

  function localReply(kb, query, sources){
    var q = String(query).toLowerCase().replace(/\s+/g, " ").trim();
    if (/^(hi|hello|hey|yo|greetings|good (morning|afternoon|evening))(?:\b|\s|$)/.test(q)) return KUJO_HELLO;
    if (/(who|what) (are|is) (you|kujo)|your name|introduce yourself|tell me about kujo/.test(q)) return KUJO_IDENTITY;
    if (/what can you do|how do you work|help me|what do you know/.test(q)){
      if (sources.length){
        return "I can search the " + kb.docs.length + " files in my library and answer from them. "
          + "Right now I'm in library mode, so I show you the closest passages. Here is what matched your question:\n\n"
          + excerptBlock(sources.slice(0, 2));
      }
      return "I carry " + kb.docs.length + " files from your library and answer from them. Right now I'm in library mode, "
        + "so I show the closest passages instead of reasoning beyond them.";
    }
    if (/(build|code|program|script|design|compile|app|website)/.test(q) && sources.length){
      return "Here is how the house's files put it:\n\n" + excerptBlock(sources.slice(0, 2));
    }
    if (sources.length) return LIBRARY_INTRO + excerptBlock(sources.slice(0, 3)) + LIBRARY_TAIL;
    return KUJO_NOT_FOUND;
  }

  function askLibrary(query){
    return knowledge().then(function(kb){
      var sources = retrieve(kb, query, 4);
      return { answer: localReply(kb, query, sources), sources: sources, library: "browser",
               mode: "library", model: null, offline: false, note: "" };
    });
  }

  function localMini(q){
    var s = " " + String(q || "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ") + " ";
    if (/^\s*(hi|hello|hey|yo|greetings|good (morning|afternoon|evening))\b/.test(s.trim()))
      return KUJO_HELLO;
    if (/(who|what) (are|is) (you|kujo)|your name|introduce yourself|tell me about kujo|what are your values|core values/.test(s))
      return KUJO_IDENTITY;
    if (/what can you do|how do you work|help me|what do you know/.test(s))
      return KUJO_CAN_DO;
    return KUJO_NOT_FOUND;
  }

  /* The Gemini key, read through the brain's store when the engine is up,
     else straight from the version 5 settings record on this device. */
  function storedGeminiKey(){
    try {
      if (window.BRAIN && window.BRAIN.store){
        var key = window.BRAIN.store.get("geminiKey", "");
        if (typeof key === "string" && key) return key.trim();
      }
    } catch(e){}
    try {
      var raw = localStorage.getItem("ssdoober.tricorder.v15");
      if (raw){ var p = JSON.parse(raw); if (p && typeof p.geminiKey === "string") return p.geminiKey.trim(); }
    } catch(e){}
    return "";
  }

  function askServer(q){
    var canCall = /^https?:/.test(location.protocol);
    if (!canCall) return Promise.reject(new Error("no server road on this protocol"));
    var url = "/api/kujo?q=" + encodeURIComponent(q) + "&limit=4";
    var key = storedGeminiKey();
    if (key) url += "&key=" + encodeURIComponent(key);
    return fetch(url, { headers: { Accept: "application/json" } })
      .then(function(r){
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function(j){
        if (!j || typeof j.answer !== "string") throw new Error("no answer in the reply");
        return { answer: j.answer, sources: j.sources || [], library: j.library || null,
                 mode: j.mode || "library", model: j.model || null, note: j.note || "", offline: false };
      });
  }

  function ask(query){
    var q = String(query || "").trim();
    if (!q) return Promise.resolve({ answer: "", sources: [], offline: true });
    return askServer(q).catch(function(){
      return askLibrary(q).catch(function(){
        return { answer: localMini(q), sources: [], offline: true, note: KUJO_OFFLINE_NOTE };
      });
    });
  }

  window.KUJO = {
    version: "5",
    name: "KUJO — Captain Rick's merged artificial intelligence",
    identity: KUJO_IDENTITY,
    hello: KUJO_HELLO,
    ask: ask,
    libraryReady: function(){ return knowledge(); }
  };
})();
