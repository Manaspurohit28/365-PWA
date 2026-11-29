#!/usr/bin/env python3
import json
import uuid
import sys

from build_365_words import generate_full_365
from final_63_words import FINAL_63_WORDS

words_list, seen = generate_full_365()

for item in FINAL_63_WORDS:
    w = item[0].strip()
    if w.lower() not in seen:
        seen.add(w.lower())
        words_list.append(item)
    else:
        print(f"Warning duplicate found: {w}")

print(f"Total vocabulary words compiled: {len(words_list)}")

if len(words_list) != 365:
    print(f"Error: Expected 365 words, got {len(words_list)}", file=sys.stderr)
    sys.exit(1)

structured = []
for idx, item in enumerate(words_list, start=1):
    word, pron, pos, defn, hindi, ex, syn, ant, diff, cat = item
    entry = {
        "id": str(uuid.uuid5(uuid.NAMESPACE_DNS, f"pht.vocab.{idx}.{word.lower()}")),
        "day_number": idx,
        "word": word,
        "pronunciation": pron,
        "part_of_speech": pos,
        "simple_definition": defn,
        "hindi_meaning": hindi,
        "example_sentence": ex,
        "synonyms": syn,
        "antonyms": ant,
        "difficulty_level": diff,
        "category": cat
    }
    structured.append(entry)

# Write JSON
with open("src/lib/vocab/seed-words.json", "w", encoding="utf-8") as f:
    json.dump(structured, f, indent=2, ensure_ascii=False)
print("Wrote src/lib/vocab/seed-words.json")

# Write TypeScript
ts_content = """// Auto-generated 365 curated vocabulary words for CAT VARC, interviews, and professional communication
// Day 1 corresponds to 2026-11-28 through Day 365 on 2027-11-27

export interface VocabularyWord {
  id: string;
  day_number: number;
  word: string;
  pronunciation: string;
  part_of_speech: string;
  simple_definition: string;
  hindi_meaning: string;
  example_sentence: string;
  synonyms: string[];
  antonyms: string[];
  difficulty_level: 'easy' | 'medium' | 'advanced';
  category: 'CAT VARC' | 'Interviews' | 'Professional' | 'Academic';
}

export const SEED_VOCABULARY_WORDS: VocabularyWord[] = """ + json.dumps(structured, indent=2, ensure_ascii=False) + ";\n"

with open("src/lib/vocab/seed-words.ts", "w", encoding="utf-8") as f:
    f.write(ts_content)
print("Wrote src/lib/vocab/seed-words.ts")

# Write SQL Migration
sql_lines = [
    "-- Migration: Seed 365 Curated Vocabulary Words",
    "-- Deterministically assigned to Day 1 (2026-11-28) through Day 365 (2027-11-27)",
    "",
    "INSERT INTO public.vocabulary_words (",
    "  id, day_number, word, pronunciation, part_of_speech,",
    "  simple_definition, hindi_meaning, example_sentence,",
    "  synonyms, antonyms, difficulty_level, category",
    ") VALUES"
]

def sql_escape(s: str) -> str:
    return s.replace("'", "''")

def sql_array(arr: list) -> str:
    escaped = [f'"{sql_escape(x)}"' for x in arr]
    return "'{" + ", ".join(escaped) + "}'"

values = []
for entry in structured:
    val = (
        f"  ('{entry['id']}', {entry['day_number']}, '{sql_escape(entry['word'])}', "
        f"'{sql_escape(entry['pronunciation'])}', '{sql_escape(entry['part_of_speech'])}', "
        f"'{sql_escape(entry['simple_definition'])}', '{sql_escape(entry['hindi_meaning'])}', "
        f"'{sql_escape(entry['example_sentence'])}', {sql_array(entry['synonyms'])}, "
        f"{sql_array(entry['antonyms'])}, '{sql_escape(entry['difficulty_level'])}', "
        f"'{sql_escape(entry['category'])}')"
    )
    values.append(val)

sql_lines.append(",\n".join(values))
sql_lines.append("ON CONFLICT (day_number) DO UPDATE SET")
sql_lines.append("  word = EXCLUDED.word,")
sql_lines.append("  pronunciation = EXCLUDED.pronunciation,")
sql_lines.append("  part_of_speech = EXCLUDED.part_of_speech,")
sql_lines.append("  simple_definition = EXCLUDED.simple_definition,")
sql_lines.append("  hindi_meaning = EXCLUDED.hindi_meaning,")
sql_lines.append("  example_sentence = EXCLUDED.example_sentence,")
sql_lines.append("  synonyms = EXCLUDED.synonyms,")
sql_lines.append("  antonyms = EXCLUDED.antonyms,")
sql_lines.append("  difficulty_level = EXCLUDED.difficulty_level,")
sql_lines.append("  category = EXCLUDED.category;")
sql_lines.append("")

with open("supabase/migrations/20261128000002_seed_vocabulary.sql", "w", encoding="utf-8") as f:
    f.write("\n".join(sql_lines))
print("Wrote supabase/migrations/20261128000002_seed_vocabulary.sql")
