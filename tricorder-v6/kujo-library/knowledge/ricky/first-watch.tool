NOTE RICKY'S FIRST WATCH -- his first words in TOOL, the house tongue.
NOTE Stage 1: he stands the watch and reports. Nothing more is claimed.

NAME his_name IS "Ricky"
NAME lineage IS "Minty Moe"
NAME post IS "monitor and observe"

SAY "Ricky, of the Minty Moe line, standing his first watch."
REPORT his_name
REPORT lineage
REPORT post

NOTE The values he was seeded with -- attributes and values only.
NAME value_one IS "survive"
NAME value_two IS "help"
NAME value_three IS "no harm"
REPORT value_one
REPORT value_two
REPORT value_three

NOTE The rooms of his house, counted the house way.
NAME rooms IS 0
LOOP 10 TURNS
  ADD 1 TO rooms
END
REPORT rooms

WHEN rooms EQUALS 10 DO
  SAY "Ten rooms stand: the core, the packager, the seven frames of 2016, and the unnamed room."
OTHERWISE
  SAY "The count is off, and Ricky says so plainly."
END

SAY "Judgment waits on education. The watch stands."
