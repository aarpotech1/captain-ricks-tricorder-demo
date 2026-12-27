# KUJO — the drivers

The drivers are the working parts KUJO loads and checks. Every one of
them reports its true state in the sidebar and in the self-diagnostic.

## Installed and checked

- SERVER DRIVER — Node.js 22, serving KUJO on 0.0.0.0:$PORT.
- LIBRARY DRIVER — reads `chat/knowledge/` and the Captain's house
  papers, 42 files, indexed into passages for grounded answers.
- REASONING DRIVER — Google Gemini REST API, through `GEMINI_API_KEY`.
  It is the model that writes code, designs systems, and reads images.
- OPTIC DRIVER — camera, photo, and image attachments in the browser,
  downscaled and carried to the reasoning driver as image data.
- VOICE DRIVER — browser speech-to-text dictation into the composer;
  the keyboard's dictation key is the fallback everywhere.
- SPEECH DRIVER / KUJO'S OWN VOICE — open-source speech synthesis on
  the server. English uses Piper (Open Home Foundation, GPL-3.0, voice
  en_US-lessac-medium) when its model is present; eSpeak NG (GPL-3.0)
  is the always-there fallback and the voice for Spanish (es) and
  Portuguese (pt-br). The browser's own speech synthesizer is only the
  last fallback.
- LANGUAGE DRIVER — English, Spanish, and Portuguese. The language
  picker in the sidebar sets the reply language and the voice language;
  KUJO answers in the Captain's language and translates file excerpts
  faithfully.
- RUNNER DRIVER — the JavaScript runner: executes a code block on the
  preview server with a five-second limit and returns stdout, stderr,
  and the exit code.
- WORKSPACE DRIVER — collects files saved from code blocks, stores them
  in the browser, builds a `.zip`, and pushes the project to GitHub
  through the GitHub REST API.
- GITHUB DRIVER — reads the signed-in GitHub account through the
  Captain's own token in the Workspace, creates a repository, and
  commits files into it.
- WATCHDOG / SELF-DIAGNOSTIC — checks server, app files, library,
  JavaScript runner, Gemini link, GitHub link, optic, voice, speech,
  and browser storage; it runs on boot and on demand.

## The road ahead

The Computer Update System (the auto-update and driver-update station
from Bench Press 2027) and multi-language compilers beyond JavaScript
are the next drivers on KUJO's roadmap. The old Minty Moe, Sonny 2.7,
Ricky, and Bench Press 2027 files stay intact; KUJO is built beside
them, backwards compatible by design.
