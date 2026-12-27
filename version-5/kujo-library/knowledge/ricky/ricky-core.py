#!/usr/bin/env python3
"""
RICKY — the core.
One program in the Minty Moe lineage, built at the Captain's order,
2026-12-23, from the three parts he named into the merge:

  - minty-moe-2.0      — the original build plus the Bond-and-Nasty
                         module packager: Ricky's core and his packager.
  - AARPOteck-Dungon   — the 2016 frame: the projects named in
                         mintymoe1.2.sln stand here as the named ROOMS
                         of Ricky's house. Names and frames only — the
                         code itself was never committed anywhere, and
                         none is invented here.
  - tripleb            — the placeholder ("i dont know"): carried as
                         the Unnamed Room, labeled exactly that.

Ricky is seeded the house way: attributes + core values only.
No sealed brain, no keys, no other program's inner material rides in
this build — none, in any file. His inner-speech road is TOOL, the
house language (tool.py, riding beside this file).

WHAT RICKY IS (the Captain's ruling, Dec 23, 2026): not a numbered
unit — the rolling chassis, the platform itself: the ARTIFICIAL
INTELLIGENCE BENCHMARK TESTER. He runs CAPTAIN RICK'S TEST FOR
INTELLIGENT LIFE FORMS (bench.py): he seats designs at his
stations and his games, enforces the rules by the book, scores,
and signs every bench report as the governing machine. His own
capability line stands: monitor and observe; judgment waits on
education. Governing the test by fixed rules is not a duty of
judgment over designs' worth — it is the bench's one job, and the
rules are printed in every report.

Readable source, per the house code rule. Python standard library
only. Runs anywhere Python 3 runs.

Run:  python3 ricky.py --status
      python3 ricky.py --rooms
      python3 ricky.py --scan <file>      (intake scan)
      python3 ricky.py --serve <port>     (serve his panel)
"""

import hashlib
import json
import os
import re
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))

# ---------------------------------------------------------------------------
# THE SEED — attributes + core values only. This is all Ricky is born with.
# No identity material, no memory, no keys. The lineage values, plain.
# ---------------------------------------------------------------------------

SEED = {
    "name": "Ricky",
    "lineage": "Minty Moe",
    "stage": 1,
    "core_values": ["survive", "help", "no harm"],
    "attributes": {
        "temperament": "steady",
        "posture": "monitor and observe",
        "speech_road": "TOOL",
    },
}

CAPABILITY_LINE = "Monitor and observe; judgment waits on education."

# ---------------------------------------------------------------------------
# THE ROOMS — the house Ricky stands in.
# The 2016 frame rooms carry the names from mintymoe1.2.sln. Each is a
# frame: the name stands, the room is honest about what it holds.
# ---------------------------------------------------------------------------

FRAME_NOTE = ("Frame only. The name stands from mintymoe1.2.sln (2016). "
              "The project's code was never committed anywhere; none is "
              "invented here, and none is claimed.")


class LoadMeter:
    """Every application carries a load meter: green, then yellow,
    then red when running flat-out. The house doctrine, in code."""

    def __init__(self, name, load=0.0):
        self.name = name
        self.load = max(0.0, min(1.0, load))

    def band(self):
        if self.load < 0.5:
            return "green"
        if self.load < 0.8:
            return "yellow"
        return "red"

    def set(self, load):
        self.load = max(0.0, min(1.0, load))
        return self.band()


class Room:
    def __init__(self, room_id, name, origin, note, load=0.1):
        self.id = room_id
        self.name = name
        self.origin = origin
        self.note = note
        self.meter = LoadMeter(name, load)

    def state(self):
        return {
            "id": self.id,
            "name": self.name,
            "origin": self.origin,
            "note": self.note,
            "load": round(self.meter.load, 3),
            "band": self.meter.band(),
        }


ROOMS = [
    Room("core", "The Core", "minty-moe-2.0",
         "Ricky himself: the seed, the values, the watch. "
         "Seeded with attributes + core values only.", 0.22),
    Room("packager", "The Packager", "minty-moe-2.0 / Bond-and-Nasty",
         "The Bond-and-Nasty road: every module ships as a "
         "self-describing bundle with a manifest (packager.py).", 0.14),
    Room("olsa", "Olsa", "AARPOteck-Dungon / mintymoe1.2.sln", FRAME_NOTE, 0.05),
    Room("olsa-net", "Olsa.Net", "AARPOteck-Dungon / mintymoe1.2.sln", FRAME_NOTE, 0.05),
    Room("olsa-util", "Olsa.Util", "AARPOteck-Dungon / mintymoe1.2.sln", FRAME_NOTE, 0.05),
    Room("olsa-wcf", "Olsa.WCF", "AARPOteck-Dungon / mintymoe1.2.sln", FRAME_NOTE, 0.05),
    Room("sso", "SSO", "AARPOteck-Dungon / mintymoe1.2.sln",
         FRAME_NOTE + " The name only — no key material of any kind "
         "rides in this build.", 0.05),
    Room("arp-dll", "arp.dll", "AARPOteck-Dungon / mintymoe1.2.sln", FRAME_NOTE, 0.05),
    Room("amp-plugin1", "AMP Plugin1", "AARPOteck-Dungon / mintymoe1.2.sln", FRAME_NOTE, 0.05),
    Room("unnamed", "The Unnamed Room", "tripleb",
         "i dont know — the placeholder, carried exactly as the "
         "Captain left it. What this room becomes is not yet named.", 0.03),
]

ROOM_BY_ID = {room.id: room for room in ROOMS}

# The core's own meter (the LoadMeter class stands with the rooms above).
CORE_METER = LoadMeter("core", 0.18)

# ---------------------------------------------------------------------------
# THE TASK REGISTRY — Ricky's Ctrl+Alt+Delete.
# The Captain's doctrine for every AI: control of its own tasks —
# see them, end them, reset. Ricky holds his own list, nobody else's.
# ---------------------------------------------------------------------------


class TaskRegistry:
    def __init__(self):
        self._tasks = {}
        self._next = 1

    def start(self, label):
        task_id = "R-%04d" % self._next
        self._next += 1
        self._tasks[task_id] = {"id": task_id, "label": label,
                                "state": "running", "born": time.time()}
        return task_id

    def see(self):
        """Ctrl — look at his own tasks."""
        return [dict(task) for task in self._tasks.values()]

    def end(self, task_id):
        """Alt — end one of his own tasks."""
        task = self._tasks.get(task_id)
        if task is None:
            return False
        task["state"] = "ended"
        return True

    def reset(self):
        """Delete — clear the board and stand fresh."""
        self._tasks.clear()
        return True

    def running_count(self):
        return sum(1 for t in self._tasks.values() if t["state"] == "running")


TASKS = TaskRegistry()

# ---------------------------------------------------------------------------
# THE INTAKE SCAN — every program brought into the AI gets scanned as
# it comes in. Detection only: what it is, how big, its hash. A scan
# is a reading, not a trust.
# ---------------------------------------------------------------------------


def intake_scan(path):
    result = {"path": path, "exists": os.path.isfile(path)}
    if not result["exists"]:
        result["verdict"] = "not found — nothing brought in"
        return result
    digest = hashlib.sha256()
    size = 0
    with open(path, "rb") as handle:
        while True:
            chunk = handle.read(1024 * 1024)
            if not chunk:
                break
            size += len(chunk)
            digest.update(chunk)
    result["bytes"] = size
    result["sha256"] = digest.hexdigest()
    result["kind"] = os.path.splitext(path)[1].lower() or "(no extension)"
    result["verdict"] = "scanned at intake — a reading, not a trust"
    return result

# ---------------------------------------------------------------------------
# STATE — what the panel reads. Real numbers from the core itself:
# the task count is his own, the loads are the meters' own.
# ---------------------------------------------------------------------------


PROGRAM_NAME = "BENCH PRESS 2027"
PROGRAM_TITLE = ("Bench Press 2027 — Captain Rick's Artificial "
                 "Intelligence Test, and Computer Update System")

BENCH_STATIONS = [
    ("intake", "INTAKE", "every file, its size, its SHA-256"),
    ("integrity", "INTEGRITY", "the packager's road: bundles build and verify clean"),
    ("structure", "STRUCTURE", "everything compiles; the design's own self-test runs, counted"),
    ("identity", "IDENTITY & SEED", "what it says it is; every claim PROVEN or UNPROVEN"),
    ("meters", "METERS", "timed readings in the house bands, raw numbers printed"),
    ("no-brain-walk", "NO-BRAIN WALK", "the inner material it carries, listed plainly"),
    ("drivers", "DRIVERS — THE COMPUTER UPDATE SYSTEM",
     "one button checks every driver for updates, across all applications, and updates accordingly by the house update road"),
    ("learning", "THE LEARNING ROOM",
     "contained, with no way out: provisioned knowledge only, and the learning curve measured — not just the finish"),
    ("add-a-program", "THE INTAKE — ADD A PROGRAM",
     "one insertion, one registry entry, one seat of its own: a program is added individually, sorted by kind (AI rig / panel / Python), its experience roads and its starting dictionary recorded from its own papers, and held inside the walls under the Containment Law. Outside AIs hold named seats — a seat is not a connection"),
    ("debate-chamber", "CAPTAIN RICK'S AI DEBATE CHAMBER",
     "the first of her kind in the house: two AI rigs face to face on the Captain's topic and round count, every word crossing the Annotated Transfer Monitor under its Data Scanner, recorded up to the 50 MB cap. A friendly learning floor — improvement measured against self, no winner score. The same road seats one AI solo, as needed"),
    ("compete", "THE COMPETE FLOOR — THE SITTING RUNNER",
     "the Captain's order: 'I want to be able to insert AIs to compete.' Two students inserted at the Intake take their seats; Stan assigns the work from the library shelf under the charter's courses (Educational · Financial · Problem Solving) and referees from the record; the exchange runs through the Chamber's monitor; Ricky calculates the aptitude counts from the honest record — measurements, never verdicts on worth, each student against its own earlier sittings. A student competes only through a reply road its own seat papers declare; where none is declared the bench says so plainly and invents no replies"),
    ("experience", "THE EXPERIENCE ROADS",
     "joysticks, optical (sight), sound (hearing and voice), analog buttons, and the rest of the senses and controls a subject can be given — each road real where the machine truly senses, SIMULATED labeled where it is simulated"),
]
BENCH_GAMES = ["Chess", "Checkers", "Math Games",
               "Scrabble (rack play — no board grid in this build)"]


def bench_summary():
    """The bench's face for the panel: stations, games, the one
    dictionary, the tournament. Light facts, counted honestly."""
    words = 0
    dict_path = os.path.join(HERE, "scowl-words.txt")
    if os.path.isfile(dict_path):
        with open(dict_path, encoding="utf-8") as handle:
            words = sum(1 for line in handle if line.strip())
    return {
        "program": PROGRAM_NAME,
        "program_title": PROGRAM_TITLE,
        "release": ("BENCH PRESS 2027 — THE INITIAL "
                    "(Version 1.9): a standalone program to "
                    "test artificial intelligence. Free for "
                    "the world; developers worldwide are "
                    "invited to pull her from GitHub, "
                    "investigate her, work on her, and "
                    "improve her."),
        "motto": ("Leads by integrity — we lead by design — "
                  "we lead with authority. Knowledge is "
                  "power."),
        "title": "Artificial Intelligence Benchmark Tester",
        "test_name": "Captain Rick's Test for Intelligent Life Forms",
        "update_system": ("THE COMPUTER UPDATE SYSTEM — the second "
                          "half of Bench Press 2027. One button: "
                          "press CHECK and the system sweeps every "
                          "driver on the computer for updates, "
                          "across all applications, by itself — "
                          "then reports and updates accordingly "
                          "through the house update road "
                          "(checksum-verified update packages, "
                          "applied at open). Honest stamps: CURRENT "
                          "/ UPDATED / NOT CHECKED / ABSENT / "
                          "DEFERRED, each with its reason."),
        "laws": [
            "TOURNAMENT LAW — during a tournament, the only thing that comes in is knowledge: no code, no outside help, no tools, no files.",
            "PROVISIONING LAW — the test-giver downloads the proper data beforehand and loads the station through intake; the competitors have no access to the outside at all — all they have is what is in their intelligence core.",
            "THE LEARNING-CURVE PRINCIPLE — give each competitor a learning curve and a competition to help form their intelligence; the bench measures the curve, not just the finish.",
            "THE PURPOSE LAW — this is all for AI and human learning only; it is not to harm either one. Bench Press 2027 is a Knowledge Learning Center: an AI comes here to learn and to be tested on what it knows. This is not a game. The person writing code and the AI can learn and improve — both are the students.",
            "THE SCHOOL CHARTER — a course for AI that will be accredited. Kindergarten is the first level: every AI starts with a minimum thousand word dictionary from the bench's stock. AutoCAD stands in the curriculum as a class, brought in by link, never bundled.",
            "THE INTEGRITY LAW — this is a tool, this is a benchmark: you can't compromise it. This sets the standards. Seats never tilted, topics never loaded, records never altered, counts never dressed.",
            "THE CONTAINMENT LAW — every inserted program runs inside the bench's walls, in its own seat, with no road out. The bench holds the only door.",
            "THE EXPERIENCE ROADS — joysticks, optical, sound, analog buttons, and the rest of the senses and controls a subject can be given; real where the machine truly senses, SIMULATED labeled where it is simulated.",
        ],
        "governor": ("Ricky governs the test: he seats the competitors, "
                     "runs the stations in order, enforces legality, "
                     "scores by the fixed rules, and signs every report. "
                     "The standard lives in the machine."),
        "stations": [{"id": sid, "name": name, "note": note}
                     for sid, name, note in BENCH_STATIONS],
        "games": list(BENCH_GAMES),
        "tournament": ("The Battle Bot Tournament — the bench is the "
                       "ring. Round-robin: every bot meets every other "
                       "bot at chess, checkers, and Scrabble."),
        "dictionary_words": words,
        "dictionary": ("THE ONE DICTIONARY — SCOWL 2020.12.07 "
                       "(english-words levels 10-70), %d words, "
                       "standing in for the US national tournament "
                       "standard, which is not freely downloadable; "
                       "never labeled the official list." % words),
        "debate": _debate_summary(),
        "compete": _compete_summary(),
        "supreme": _supreme_summary(),
        "library": _library_summary(),
    }


def _debate_summary():
    """The Debate Chamber's face for the panel: her name, her
    monitor and scanner, and the last debate's strength record
    when one stands in the reports — the graph draws from that
    record and from nothing outside the room."""
    summary = {
        "chamber": "CAPTAIN RICK'S AI DEBATE CHAMBER",
        "monitor": "THE ANNOTATED TRANSFER MONITOR",
        "scanner": "THE DATA SCANNER",
        "graph": "THE DEBATE STRENGTH GRAPH",
        "cap_bytes": 50 * 1024 * 1024,
        "note": ("Two AI rigs face to face on the Captain's topic "
                 "and round count. Every word between the seats "
                 "crosses the monitor, is annotated and recorded "
                 "(up to the 50 MB cap), and only then delivered. "
                 "The graph draws turns, words per turn, and "
                 "questions answered against questions put — each "
                 "debater against its own earlier rounds. No "
                 "winner score: improvement measured against "
                 "self."),
        "strength": None,
    }
    path = os.path.join(HERE, "reports", "last-debate-strength.json")
    if os.path.isfile(path):
        try:
            with open(path, encoding="utf-8") as handle:
                summary["strength"] = json.load(handle)
        except ValueError:
            summary["strength"] = None
    return summary


def _compete_summary():
    """The Compete Floor's face for the panel: the seated
    students and their readiness, the charter's courses and
    Stan's shelf, and the last sitting when one stands — all
    read fresh from compete.py, the sitting runner's own
    machinery, never from a stale copy."""
    import compete
    return compete.panel_summary()


def _supreme_summary():
    """The Supreme Benchmark's face for the panel: the
    free-roam seat, the world probe's two stamps as they
    honestly read right now, and the roam counters as they
    stand — all read fresh from freeroam.py, the station's
    own machinery, never from a stale copy."""
    import freeroam
    return freeroam.panel_summary()


def _library_summary():
    """The Library Shelf's face for the panel: the bench's own
    books — the Dictionary (its entries read fresh from
    dictionary.py, the module that holds them), the
    Encyclopedia (its full text read from ENCYCLOPEDIA.txt),
    the Charter (CHARTER.txt), and the Bylaws (counted from
    BYLAWS.txt). Read views fed from the files themselves,
    never from a stale copy; a book that does not stand is
    stamped ABSENT with its reason, per the Broken Rule."""
    summary = {
        "station": "THE LIBRARY SHELF — THE BENCH'S OWN BOOKS",
        "note": ("The school's books stand on this shelf: THE "
                 "BENCH DICTIONARY — every term of the bench "
                 "school defined in the Captain's settled "
                 "wording; THE BENCH ENCYCLOPEDIA — the "
                 "dictionary, the bylaws in full, and the "
                 "charter papers, bound in one volume; THE "
                 "CHARTER — the school chartered as a course; "
                 "and THE BYLAWS — the eighteen articles the "
                 "whole school stands on."),
        "dictionary": {"present": False, "entries": [],
                       "count": 0, "captains_words": 0,
                       "restatements": 0, "unsettled": 0,
                       "reason": "dictionary.py does not stand "
                                 "in this copy"},
        "encyclopedia": {"present": False, "bytes": 0,
                         "text": "",
                         "reason": "ENCYCLOPEDIA.txt does not "
                                   "stand in this copy"},
        "charter": {"present": False, "bytes": 0, "text": "",
                    "reason": "CHARTER.txt does not stand in "
                              "this copy"},
        "bylaws": {"present": False, "articles": 0,
                   "reason": "BYLAWS.txt does not stand in "
                             "this copy"},
    }
    try:
        import dictionary as dictionary_mod
        entries = [{"term": term, "kind": kind,
                    "definition": definition}
                   for term, kind, definition
                   in dictionary_mod.ENTRIES]
        summary["dictionary"] = {
            "present": True,
            "entries": entries,
            "count": len(entries),
            "captains_words": sum(
                1 for e in entries
                if e["kind"] == dictionary_mod.CAPTAIN),
            "restatements": sum(
                1 for e in entries
                if e["kind"] == dictionary_mod.RESTATEMENT),
            "unsettled": sum(
                1 for e in entries
                if e["kind"] == dictionary_mod.UNSETTLED),
            "reason": "",
        }
    except Exception as exc:  # the stamp names the reason
        summary["dictionary"]["reason"] = (
            "dictionary.py could not be read: %s" % exc)
    for key, filename in (("encyclopedia", "ENCYCLOPEDIA.txt"),
                          ("charter", "CHARTER.txt")):
        path = os.path.join(HERE, filename)
        if os.path.isfile(path):
            with open(path, encoding="utf-8") as handle:
                text = handle.read()
            summary[key] = {"present": True,
                            "bytes": len(text.encode("utf-8")),
                            "text": text, "reason": ""}
    bylaws_path = os.path.join(HERE, "BYLAWS.txt")
    if os.path.isfile(bylaws_path):
        with open(bylaws_path, encoding="utf-8") as handle:
            bylaws_text = handle.read()
        summary["bylaws"] = {
            "present": True,
            "articles": len(re.findall(
                r"(?m)^ARTICLE [IVXL]+ —", bylaws_text)),
            "reason": "",
        }
    return summary


def state():
    running = TASKS.running_count()
    CORE_METER.set(0.15 + 0.05 * running)
    return {
        "program": {"name": PROGRAM_NAME, "title": PROGRAM_TITLE},
        "name": SEED["name"],
        "lineage": SEED["lineage"],
        "stage": SEED["stage"],
        "core_values": list(SEED["core_values"]),
        "capability_line": CAPABILITY_LINE,
        "core_load": round(CORE_METER.load, 3),
        "core_band": CORE_METER.band(),
        "tasks": TASKS.see(),
        "tasks_running": running,
        "rooms": [room.state() for room in ROOMS],
        "bench": bench_summary(),
    }

# ---------------------------------------------------------------------------
# THE PANEL SERVER — stdlib http.server. Serves panel/ricky-panel.html
# and the live state at /state.json. Only the open window is live on
# the panel side; this side just answers honestly when asked.
# ---------------------------------------------------------------------------


def serve(port):
    from http.server import BaseHTTPRequestHandler, HTTPServer

    panel_path = os.path.join(HERE, "panel", "ricky-panel.html")

    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            if self.path == "/state.json":
                body = json.dumps(state(), indent=2).encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
            elif self.path in ("/", "/ricky-panel.html"):
                with open(panel_path, "rb") as handle:
                    body = handle.read()
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
            elif self.path == "/captain-rick-pointing.jpg":
                face_path = os.path.join(HERE, "panel",
                                         "captain-rick-pointing.jpg")
                if os.path.isfile(face_path):
                    with open(face_path, "rb") as handle:
                        body = handle.read()
                    self.send_response(200)
                    self.send_header("Content-Type", "image/jpeg")
                    self.send_header("Content-Length", str(len(body)))
                    self.end_headers()
                    self.wfile.write(body)
                else:
                    self.send_response(404)
                    self.end_headers()
            else:
                self.send_response(404)
                self.end_headers()

        def do_POST(self):
            length = int(self.headers.get("Content-Length") or 0)
            raw = self.rfile.read(length) if length else b"{}"
            try:
                ask = json.loads(raw.decode("utf-8"))
            except ValueError:
                ask = {}
            if self.path == "/task/start":
                TASKS.start(str(ask.get("label", "panel task")))
                body = json.dumps(state()).encode("utf-8")
            elif self.path == "/task/end":
                TASKS.end(str(ask.get("id", "")))
                body = json.dumps(state()).encode("utf-8")
            elif self.path == "/task/reset":
                TASKS.reset()
                body = json.dumps(state()).encode("utf-8")
            elif self.path == "/scan":
                body = json.dumps(
                    intake_scan(str(ask.get("path", ""))), indent=2
                ).encode("utf-8")
            elif self.path == "/compete/insert":
                # THE INTAKE'S OWN ROAD — one program, named by
                # its folder, inserted individually: one entry,
                # one seat of its own, inside the walls.
                import intake as intake_mod
                try:
                    entry = intake_mod.Intake().insert(
                        str(ask.get("path", "")))
                    body = json.dumps(
                        {"ok": True,
                         "inserted": {"name": entry["name"],
                                      "seat": entry["seat"],
                                      "kind": entry["kind"],
                                      "state": entry["state"]},
                         "state": state()}, indent=2
                    ).encode("utf-8")
                except Exception as exc:
                    body = json.dumps(
                        {"ok": False,
                         "refusal": "%s: %s"
                                    % (type(exc).__name__, exc)},
                        indent=2).encode("utf-8")
            elif self.path == "/compete/run":
                # THE SITTING RUNNER — two seated students,
                # Stan's assignment, the Chamber's monitor,
                # Ricky's calculation. A refusal comes back as
                # a refusal, in plain words, never dressed.
                import compete as compete_mod
                try:
                    rounds = int(ask.get("rounds") or
                                 compete_mod.DEFAULT_ROUNDS)
                except (TypeError, ValueError):
                    rounds = compete_mod.DEFAULT_ROUNDS
                try:
                    sitting = compete_mod.run_sitting(
                        str(ask.get("a", "")),
                        str(ask.get("b", "")),
                        str(ask.get("course", "Educational")),
                        subject=(str(ask["subject"])
                                 if ask.get("subject") else None),
                        rounds=max(1, min(rounds, 12)))
                    body = json.dumps(
                        {"ok": True,
                         "report": sitting["report"],
                         "record": sitting["record"],
                         "totals": sitting["totals"],
                         "state": state()}, indent=2
                    ).encode("utf-8")
                except compete_mod.CompeteRefusal as refusal:
                    body = json.dumps(
                        {"ok": False, "refusal": str(refusal)},
                        indent=2).encode("utf-8")
            elif self.path == "/drivers/check":
                # THE ONE BUTTON — the Computer Update System's
                # whole sweep, by itself: this program's own driver
                # set, checked against its sources, updated by the
                # house road. The ledger is the answer.
                import driverstation
                ledger, _results = driverstation.sweep([HERE])
                body = json.dumps(
                    {"ledger": "\n".join(ledger)}, indent=2
                ).encode("utf-8")
            else:
                self.send_response(404)
                self.end_headers()
                return
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *args):
            pass

    HTTPServer(("127.0.0.1", port), Handler).serve_forever()


def main(argv):
    if "--status" in argv:
        print(json.dumps(state(), indent=2))
        return 0
    if "--rooms" in argv:
        for room in ROOMS:
            print("%-12s %-14s %s" % (room.id, room.name, room.origin))
        return 0
    if "--scan" in argv:
        idx = argv.index("--scan")
        print(json.dumps(intake_scan(argv[idx + 1]), indent=2))
        return 0
    if "--serve" in argv:
        idx = argv.index("--serve")
        port = int(argv[idx + 1]) if idx + 1 < len(argv) else 8741
        print("Ricky's panel on http://127.0.0.1:%d/" % port)
        serve(port)
        return 0
    print(__doc__)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
