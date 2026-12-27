/* KUJO — Captain Rick's merged artificial intelligence — aboard the
   Tricorder, version 5.

   KUJO is the Captain's merged AI (Ricky + Sonny 2.7 + Minty Moe +
   Bench Press 2027), by Richard Dale Medcoff Jr., AARPOTECH — the same
   brain whose full program lives in aarpotech1/kujo.

   This file is the panel's bridge to him. When the tricorder runs as
   the Python program (python3 tricorder.py), KUJO answers through
   /api/kujo from his library: the Captain's own files, with sources
   (kujo_brain.py). When the panel is opened as a plain file with no
   program behind it, KUJO answers here in the browser from his own
   sheet — who he is, his values, what he carries — and says plainly
   that the library rides with the program. Nothing is faked. */
(function(){
  "use strict";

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

  var KUJO_OFFLINE_NOTE = "The library index rides with the Python program (python3 tricorder.py) — the panel alone carries my sheet, not the files.";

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

  function storedGeminiKey(){
    try {
      var raw = localStorage.getItem("ssdoober.tricorder.v15");
      if (raw){ var p = JSON.parse(raw); if (p && typeof p.geminiKey === "string") return p.geminiKey.trim(); }
    } catch(e){}
    return "";
  }

  function ask(query){
    var q = String(query || "").trim();
    if (!q) return Promise.resolve({ answer: "", sources: [], offline: true });
    var canCall = /^https?:/.test(location.protocol);
    if (!canCall) {
      return Promise.resolve({ answer: localMini(q), sources: [], offline: true, note: KUJO_OFFLINE_NOTE });
    }
    var url = "/api/kujo?q=" + encodeURIComponent(q) + "&limit=4";
    var key = storedGeminiKey();
    if (key) url += "&key=" + encodeURIComponent(key);
    return fetch(url, { headers: { Accept: "application/json" } })
      .then(function(r){
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function(j){
        return { answer: j.answer || "", sources: j.sources || [], library: j.library || null,
                 mode: j.mode || "library", model: j.model || null, note: j.note || "", offline: false };
      })
      .catch(function(){
        return { answer: localMini(q), sources: [], offline: true, note: KUJO_OFFLINE_NOTE };
      });
  }

  window.KUJO = {
    version: "5",
    name: "KUJO — Captain Rick's merged artificial intelligence",
    identity: KUJO_IDENTITY,
    hello: KUJO_HELLO,
    ask: ask
  };
})();
