#!/usr/bin/env python3
# -*- coding: utf-8 -*-

import json
import re
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parent
INPUT_FILE = BASE_DIR / "pmc_cases1.jsonl"
OUTPUT_FILE = BASE_DIR / "pmc_cases_labeled.jsonl"

SCHEMA_KEYS = {
    "thong_tin_benh_nhan": {
        "tuoi": "",
        "gioi_tinh": "",
        "tien_su": "",
    },
    "trieu_chung_chinh": [],
    "chan_doan": "",
    "can_lam_sang": [],
    "dieu_tri": [],
    "dien_bien": "",
    "ket_qua": "",
    "bai_hoc_lam_sang": "",
}


AGE_GENDER_RE = re.compile(
    r"\b(?:a|an)\s+([0-9]+(?:\.[0-9]+)?(?:\s*[-–]\s*(?:year|month|day|week)s?\s*[-–]\s*old|[-–]year[-–]old|[-–]month[-–]old|[-–]day[-–]old|[-–]week[-–]old|[\s-]+year[\s-]+old|[\s-]+month[\s-]+old))"
    r"(?:\s+[^,.;]{0,60}?)?\s+\b(male|female|man|woman|boy|girl|gentleman|lady|dog|cat|horse|cow|bull|mare|gelding|ewe|ram|calf|bitch)\b",
    re.IGNORECASE,
)

SENTENCE_SPLIT_RE = re.compile(r"(?<=[.!?])\s+(?=[A-Z0-9])")


def empty_label():
    return json.loads(json.dumps(SCHEMA_KEYS, ensure_ascii=False))


def clean_text(text: str) -> str:
    text = text.replace("\r", " ").replace("\n", " ")
    text = re.sub(r"\s+", " ", text)
    return text.strip()


def sentences(text: str):
    parts = SENTENCE_SPLIT_RE.split(clean_text(text))
    return [p.strip() for p in parts if len(p.strip()) >= 12]


def first_matching(sent_list, patterns, max_items=1):
    found = []
    for sent in sent_list:
        lower = sent.lower()
        if any(pattern in lower for pattern in patterns):
            found.append(trim(sent))
            if len(found) >= max_items:
                break
    return found


def trim(text: str, limit: int = 420) -> str:
    text = clean_text(text)
    if len(text) <= limit:
        return text
    return text[:limit].rsplit(" ", 1)[0] + "..."


def extract_patient_info(text: str):
    info = {"tuoi": "", "gioi_tinh": "", "tien_su": ""}
    match = AGE_GENDER_RE.search(text)
    if match:
        info["tuoi"] = match.group(1).replace("–", "-")
        info["gioi_tinh"] = match.group(2)

    sent_list = sentences(text)
    history = first_matching(
        sent_list,
        [
            "history",
            "past medical",
            "previous",
            "underwent",
            "diagnosed with",
            "treated with",
            "was adopted",
            "exposed to",
            "comorbid",
        ],
        max_items=2,
    )
    info["tien_su"] = " ".join(history)
    return info


def extract_symptoms(text: str):
    sent_list = sentences(text)
    symptom_sentences = first_matching(
        sent_list,
        [
            "presented",
            "admitted",
            "complain",
            "symptom",
            "dyspnea",
            "cough",
            "fever",
            "pain",
            "wheezing",
            "vomiting",
            "diarrhea",
            "stridor",
            "haemoptysis",
            "hemoptysis",
        ],
        max_items=3,
    )
    return symptom_sentences


def extract_diagnosis(record, text: str):
    sent_list = sentences(text)
    matches = first_matching(
        sent_list,
        [
            "diagnosis",
            "diagnosed",
            "confirmed",
            "consistent with",
            "interpretation was",
            "final diagnosis",
        ],
        max_items=1,
    )
    if matches:
        return matches[0]

    title = record.get("title", "")
    return trim(title, 220)


def extract_tests(text: str):
    sent_list = sentences(text)
    return first_matching(
        sent_list,
        [
            "ct",
            "computed tomography",
            "radiograph",
            "x-ray",
            "mri",
            "ultrasound",
            "bronchoscopy",
            "biopsy",
            "histopathology",
            "cytology",
            "culture",
            "pcr",
            "laboratory",
            "blood",
            "cbc",
            "serum",
            "imaging",
            "test",
        ],
        max_items=4,
    )


def extract_treatment(text: str):
    sent_list = sentences(text)
    return first_matching(
        sent_list,
        [
            "treated",
            "treatment",
            "therapy",
            "administered",
            "prescribed",
            "surgery",
            "resection",
            "operation",
            "antibiotic",
            "discharged with",
            "started on",
            "received",
        ],
        max_items=4,
    )


def extract_course(text: str):
    sent_list = sentences(text)
    matches = first_matching(
        sent_list,
        [
            "follow-up",
            "follow up",
            "postoperative",
            "after",
            "subsequently",
            "however",
            "improved",
            "worsened",
            "returned",
        ],
        max_items=2,
    )
    return " ".join(matches)


def extract_outcome(record, text: str):
    sent_list = sentences(text)
    matches = first_matching(
        sent_list,
        [
            "outcome",
            "resolved",
            "resolution",
            "recovered",
            "improved",
            "no recurrence",
            "discharged",
            "died",
            "death",
            "asymptomatic",
            "complete symptomatic relief",
        ],
        max_items=2,
    )
    if matches:
        return " ".join(matches)

    abstract = record.get("abstract", "")
    abstract_matches = first_matching(sentences(abstract), ["outcome", "resolved", "improved", "recovered"], max_items=1)
    return abstract_matches[0] if abstract_matches else ""


def extract_lesson(record, text: str):
    sent_list = sentences(record.get("abstract", "") + " " + text)
    matches = first_matching(
        sent_list,
        [
            "lesson",
            "warrant",
            "should be considered",
            "highlight",
            "underscore",
            "important",
            "early",
            "timely",
            "durable outcomes",
        ],
        max_items=1,
    )
    return matches[0] if matches else ""


def label_record(record):
    text = record.get("raw_case_text") or record.get("abstract") or ""
    label = empty_label()
    label["thong_tin_benh_nhan"] = extract_patient_info(text)
    label["trieu_chung_chinh"] = extract_symptoms(text)
    label["chan_doan"] = extract_diagnosis(record, text)
    label["can_lam_sang"] = extract_tests(text)
    label["dieu_tri"] = extract_treatment(text)
    label["dien_bien"] = extract_course(text)
    label["ket_qua"] = extract_outcome(record, text)
    label["bai_hoc_lam_sang"] = extract_lesson(record, text)
    return label


def main():
    count = 0
    with INPUT_FILE.open("r", encoding="utf-8") as src, OUTPUT_FILE.open("w", encoding="utf-8") as dst:
        for line in src:
            if not line.strip():
                continue
            record = json.loads(line)
            record["instruction"] = "Hãy tóm tắt bệnh án sau bằng tiếng Việt theo đúng JSON schema."
            record["output"] = json.dumps(label_record(record), ensure_ascii=False)
            dst.write(json.dumps(record, ensure_ascii=False) + "\n")
            count += 1
    print(f"Wrote {count} records to {OUTPUT_FILE}")


if __name__ == "__main__":
    main()
