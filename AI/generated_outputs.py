#!/usr/bin/env python3
# -*- coding: utf-8 -*-

import json
import re
import time
from copy import deepcopy
from pathlib import Path
from typing import Dict, Optional, Any

import requests
from tqdm import tqdm


# =========================
# CONFIG
# =========================

MODEL = "llama3.2:3b"
OLLAMA_URL = "http://localhost:11434/api/generate"

INPUT_FILE = "pmc_cases1.jsonl"
OUTPUT_FILE = "pmc_cases_labeled.jsonl"
FAILED_FILE = "pmc_cases_failed.jsonl"
SKIPPED_FILE = "pmc_cases_skipped.jsonl"

PROMPT_FILE = "prompt.txt"

MAX_INPUT_CHARS = 5000
MAX_RETRIES = 3
SLEEP = 0.2
REQUEST_TIMEOUT = 180


# =========================
# SCHEMA
# =========================

EMPTY_LABEL = {
    "thong_tin_benh_nhan": {
        "tuoi": "",
        "gioi_tinh": "",
        "tien_su": ""
    },
    "trieu_chung_chinh": [],
    "chan_doan": "",
    "can_lam_sang": [],
    "dieu_tri": [],
    "dien_bien": "",
    "ket_qua": "",
    "bai_hoc_lam_sang": ""
}

LIST_FIELDS = ["trieu_chung_chinh", "can_lam_sang", "dieu_tri"]
STRING_FIELDS = ["chan_doan", "dien_bien", "ket_qua", "bai_hoc_lam_sang"]
PATIENT_FIELDS = ["tuoi", "gioi_tinh", "tien_su"]


# =========================
# LOAD PROMPT
# =========================

def load_prompt_template() -> str:
    path = Path(PROMPT_FILE)

    if not path.exists():
        raise FileNotFoundError(f"Prompt file not found: {PROMPT_FILE}")

    return path.read_text(encoding="utf-8")


PROMPT_TEMPLATE = load_prompt_template()


# =========================
# FILTER
# =========================

BAD_SECTIONS = [
    "introduction",
    "background",
    "methods",
    "materials and methods",
    "discussion",
    "conclusion",
    "author",
    "references",
    "funding",
    "conflict",
    "data availability",
    "ethics",
    "acknowledgement",
]

GOOD_SECTIONS = [
    "case",
    "clinical report",
    "case presentation",
    "clinical presentation",
    "patient",
]


def is_valid_case(record: Dict[str, Any]) -> bool:
    section = str(record.get("section_title", "")).lower()
    text = str(record.get("raw_case_text", "")).lower()

    if any(key in section for key in BAD_SECTIONS):
        return False

    joined = section + " " + text[:1000]

    return any(key in joined for key in GOOD_SECTIONS)


# =========================
# PROMPT
# =========================

def truncate_text(text: str) -> str:
    text = str(text).strip()

    if len(text) <= MAX_INPUT_CHARS:
        return text

    head = text[: int(MAX_INPUT_CHARS * 0.75)]
    tail = text[-int(MAX_INPUT_CHARS * 0.25):]

    return head + "\n\n...[ĐÃ CẮT BỚT PHẦN GIỮA]...\n\n" + tail


def build_prompt(record: Dict[str, Any]) -> str:
    raw_text = truncate_text(record.get("raw_case_text", ""))
    return PROMPT_TEMPLATE.replace("{raw_case_text}", raw_text)


# =========================
# JSON PARSE
# =========================

def extract_json(text: str) -> Optional[str]:
    text = str(text).strip()

    text = re.sub(r"^```(?:json)?\s*", "", text, flags=re.IGNORECASE)
    text = re.sub(r"\s*```$", "", text)

    start = text.find("{")
    end = text.rfind("}")

    if start == -1 or end == -1 or end <= start:
        return None

    return text[start:end + 1]


def safe_parse(text: str) -> Optional[Dict[str, Any]]:
    json_text = extract_json(text)

    if not json_text:
        return None

    try:
        parsed = json.loads(json_text)
    except json.JSONDecodeError:
        return None

    if not isinstance(parsed, dict):
        return None

    return parsed


# =========================
# NORMALIZE
# =========================

def to_clean_string(value: Any) -> str:
    if value is None:
        return ""

    if isinstance(value, str):
        return value.strip()

    if isinstance(value, (int, float, bool)):
        return str(value).strip()

    if isinstance(value, dict):
        parts = []
        for v in value.values():
            s = to_clean_string(v)
            if s:
                parts.append(s)
        return ", ".join(parts)

    if isinstance(value, list):
        parts = [to_clean_string(item) for item in value]
        parts = [item for item in parts if item]
        return ", ".join(parts)

    return str(value).strip()


def to_clean_list(value: Any) -> list[str]:
    if value is None or value == "":
        return []

    items = value if isinstance(value, list) else [value]
    result = []

    for item in items:
        if isinstance(item, dict):
            for v in item.values():
                s = to_clean_string(v)
                if s:
                    result.append(s)
        else:
            s = to_clean_string(item)
            if s:
                result.append(s)

    cleaned = []
    seen = set()

    for item in result:
        item = item.strip()
        if not item:
            continue
        key = item.lower()
        if key not in seen:
            seen.add(key)
            cleaned.append(item)

    return cleaned


def normalize(data: Dict[str, Any]) -> Dict[str, Any]:
    result = deepcopy(EMPTY_LABEL)

    patient = data.get("thong_tin_benh_nhan", {})
    if isinstance(patient, dict):
        for field in PATIENT_FIELDS:
            result["thong_tin_benh_nhan"][field] = to_clean_string(patient.get(field, ""))

    for field in LIST_FIELDS:
        result[field] = to_clean_list(data.get(field, []))

    for field in STRING_FIELDS:
        result[field] = to_clean_string(data.get(field, ""))

    return result


# =========================
# BASIC VALIDATION
# =========================

def has_wrong_schema(label: Dict[str, Any]) -> bool:
    if not isinstance(label.get("thong_tin_benh_nhan"), dict):
        return True

    for field in PATIENT_FIELDS:
        if not isinstance(label["thong_tin_benh_nhan"].get(field, ""), str):
            return True

    for field in LIST_FIELDS:
        if not isinstance(label.get(field), list):
            return True
        if any(not isinstance(item, str) for item in label[field]):
            return True

    for field in STRING_FIELDS:
        if not isinstance(label.get(field, ""), str):
            return True

    return False


def looks_empty(label: Dict[str, Any]) -> bool:
    return (
        not any(label["thong_tin_benh_nhan"].values())
        and not label["trieu_chung_chinh"]
        and not label["chan_doan"]
        and not label["can_lam_sang"]
        and not label["dieu_tri"]
        and not label["dien_bien"]
        and not label["ket_qua"]
        and not label["bai_hoc_lam_sang"]
    )


# =========================
# OLLAMA
# =========================

def call_ollama(prompt: str) -> str:
    response = requests.post(
        OLLAMA_URL,
        json={
            "model": MODEL,
            "prompt": prompt,
            "stream": False,
            "options": {
                "temperature": 0.0,
                "top_p": 0.9,
                "repeat_penalty": 1.1
            }
        },
        timeout=REQUEST_TIMEOUT
    )

    response.raise_for_status()
    payload = response.json()

    return payload.get("response", "")


def generate(record: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    prompt = build_prompt(record)

    for attempt in range(1, MAX_RETRIES + 1):
        try:
            raw_output = call_ollama(prompt)
            parsed = safe_parse(raw_output)

            if not parsed:
                print(f"[WARN] Invalid JSON attempt={attempt}")
                time.sleep(2 * attempt)
                continue

            label = normalize(parsed)

            if has_wrong_schema(label):
                print(f"[WARN] Wrong schema attempt={attempt}")
                time.sleep(2 * attempt)
                continue

            if looks_empty(label):
                print(f"[WARN] Empty output attempt={attempt}")
                time.sleep(2 * attempt)
                continue

            return label

        except Exception as exc:
            print(f"[ERROR] attempt={attempt}: {exc}")
            time.sleep(2 * attempt)

    return None


# =========================
# FILE UTILS
# =========================

def make_key(record: Dict[str, Any]) -> str:
    return "|".join(
        str(record.get(key, ""))
        for key in ["pmc_id", "case_index", "section_title"]
    )


def load_done_keys(path: Path) -> set[str]:
    done = set()

    if not path.exists():
        return done

    with path.open("r", encoding="utf-8") as f:
        for line in f:
            if not line.strip():
                continue

            try:
                record = json.loads(line)
            except json.JSONDecodeError:
                continue

            done.add(make_key(record))

    return done


def write_jsonl(path: str, record: Dict[str, Any]) -> None:
    with open(path, "a", encoding="utf-8") as f:
        f.write(json.dumps(record, ensure_ascii=False) + "\n")


# =========================
# MAIN
# =========================

def main() -> None:
    input_path = Path(INPUT_FILE)
    output_path = Path(OUTPUT_FILE)

    if not input_path.exists():
        raise FileNotFoundError(f"Input file not found: {INPUT_FILE}")

    done_keys = load_done_keys(output_path)

    total = 0
    ok = 0
    failed = 0
    skipped = 0
    duplicated = 0

    with input_path.open("r", encoding="utf-8") as f:
        for line in tqdm(f, desc="Generating labels"):
            if not line.strip():
                continue

            total += 1

            try:
                record = json.loads(line)
            except json.JSONDecodeError:
                failed += 1
                continue

            key = make_key(record)

            if key in done_keys:
                duplicated += 1
                continue

            if not is_valid_case(record):
                write_jsonl(SKIPPED_FILE, record)
                skipped += 1
                continue

            label = generate(record)

            if label:
                record["output"] = json.dumps(label, ensure_ascii=False)
                write_jsonl(OUTPUT_FILE, record)
                done_keys.add(key)
                ok += 1
            else:
                write_jsonl(FAILED_FILE, record)
                failed += 1

            time.sleep(SLEEP)

    print("[DONE]")
    print(f"Total: {total}")
    print(f"OK: {ok}")
    print(f"Skipped: {skipped}")
    print(f"Failed: {failed}")
    print(f"Duplicated: {duplicated}")


if __name__ == "__main__":
    main()