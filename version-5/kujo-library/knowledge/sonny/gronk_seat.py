# BABY GRONK — the Gronk seat of Sonny
# The mind of Grok's design, baby size: a Mixture of Experts in miniature.
# 8 small specialists; a router wakes only 2 per question (Grok-1's pattern,
# per xAI's published specs — references/GRONK-REFERENCES.md).
# NOT Grok: no weights, no library of his. These experts read Minty Moe's OWN
# library (her records) — the seat is a pattern, the knowledge is hers.
# Haircut applied: 8 experts, 2 awake, nothing else. Lean by design.

EXPERTS = {
    "keeper":   "watches integrity, seals, and the genesis record",
    "senses":   "reads eyes, sound, and perception reports",
    "power":    "watches the Surge banks, heat, and the throttle",
    "balance":  "keeps the gyro core level, powered and unpowered",
    "nation":   "runs the Inner Dimension towns, routes, and treasury",
    "archive":  "searches her own library and records",
    "voice":    "speaks her self-reports: pain, heat, maintenance",
    "watchdog": "drills grounding and hunts what does not belong",
}

KEYS = {
    "keeper":   ["seal", "genesis", "integrity", "tamper", "file"],
    "senses":   ["see", "eye", "hear", "sound", "look", "watch"],
    "power":    ["charge", "heat", "power", "surge", "battery", "hot"],
    "balance":  ["fall", "balance", "gyro", "stand", "ragdoll", "level"],
    "nation":   ["town", "route", "haul", "treasury", "nation", "road"],
    "archive":  ["remember", "record", "library", "history", "find"],
    "voice":    ["say", "speak", "voice", "report", "tell"],
    "watchdog": ["threat", "attack", "stranger", "guard", "intruder"],
}

def route(question):
    q = question.lower()
    scored = sorted(EXPERTS, key=lambda e: -sum(1 for k in KEYS[e] if k in q))
    awake = scored[:2]  # 2 of 8 per token — the pattern, baby size
    return awake

def ask(question):
    awake = route(question)
    return {
        "question": question,
        "experts_awake": awake,
        "crew": {e: EXPERTS[e] for e in awake},
        "asleep": [e for e in EXPERTS if e not in awake],
        "note": "Baby Gronk pattern: 2 of 8 experts awake. Knowledge comes from Sonny's own library.",
    }

if __name__ == "__main__":
    import json
    for q in ["did anybody tamper with my files?",
              "are you hot and can you still stand level?",
              "haul the treasury report down the north road"]:
        print(json.dumps(ask(q), indent=2))
