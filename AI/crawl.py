#!/usr/bin/env python3
# -*- coding: utf-8 -*-

"""
PMC Case Collector

Chức năng:
- Search PubMed Central (PMC) qua NCBI Entrez API
- Fetch full-text XML
- Extract các section có khả năng là case report/case presentation
- Export JSONL để dùng cho bài toán tóm tắt bệnh án

Cách chạy đơn giản:
    python pmc_case_collector.py

Cài thư viện:
    pip install biopython lxml

"""

import json
import re
import sys
import time
from pathlib import Path
from typing import Dict, List, Optional
from xml.etree import ElementTree as ET

from Bio import Entrez


# =========================
# CONFIG - SỬA Ở ĐÂY
# =========================

EMAIL = "kiriaanh@gmail.com"
API_KEY = "67abe95d1a68cf77c2ff9b0d792d9a3b8909" 

OUTPUT_PATH = "pmc_cases.jsonl"
MAX_RESULTS_PER_QUERY = 50
FETCH_DELAY = 0.5
RETRIES = 3


QUERIES = [
    # Respiratory / pulmonary
    "pneumonia case report",
    "asthma case report",
    "tuberculosis case report",
    "lung cancer case report",
    "pulmonary embolism case report",
    "acute respiratory distress syndrome case report",
    "chronic obstructive pulmonary disease case report",
    "bronchiectasis case report",
    "pleural effusion case report",
    "hemoptysis case report",

    # Infectious disease
    "sepsis case report",
    "bacteremia case report",
    "meningitis case report",
    "encephalitis case report",
    "COVID-19 case report",
    "influenza case report",
    "dengue case report",
    "malaria case report",
    "fungal infection case report",
    "antimicrobial resistant infection case report",

    # Cardiology / vascular
    "heart failure case report",
    "myocardial infarction case report",
    "arrhythmia case report",
    "cardiomyopathy case report",
    "myocarditis case report",
    "endocarditis case report",
    "aortic dissection case report",
    "deep vein thrombosis case report",

    # Neurology
    "stroke case report",
    "seizure case report",
    "epilepsy case report",
    "myasthenia gravis case report",
    "Guillain-Barre syndrome case report",
    "multiple sclerosis case report",
    "brain tumor case report",
    "intracranial hemorrhage case report",

    # Gastroenterology / hepatology
    "gastrointestinal bleeding case report",
    "appendicitis case report",
    "pancreatitis case report",
    "hepatitis case report",
    "liver failure case report",
    "cirrhosis case report",
    "bowel obstruction case report",
    "inflammatory bowel disease case report",

    # Nephrology / endocrine
    "acute kidney injury case report",
    "chronic kidney disease case report",
    "nephrotic syndrome case report",
    "diabetes case report",
    "diabetic ketoacidosis case report",
    "thyroid storm case report",
    "adrenal insufficiency case report",

    # Oncology / hematology
    "leukemia case report",
    "lymphoma case report",
    "breast cancer case report",
    "gastric cancer case report",
    "colon cancer case report",
    "anemia case report",
    "thrombocytopenia case report",

    # Obstetrics / pediatrics
    "pregnancy case report",
    "postpartum case report",
    "pediatric case report",
    "neonatal case report",
    "congenital disease case report",

    # Surgery / emergency / complications
    "postoperative complication case report",
    "surgical emergency case report",
    "trauma case report",
    "drug adverse reaction case report",
    "rare disease case report",
    "emergency medicine case report",
]


# =========================
# PATTERNS
# =========================

SECTION_TITLE_PATTERNS = [
    r"\bcase\b",
    r"\bcase report\b",
    r"\bcase presentation\b",
    r"\bcase summary\b",
    r"\bpatient\b",
    r"\bpatients\b",
    r"\bpresentation of case\b",
    r"\bclinical presentation\b",
    r"\bcase description\b",
    r"\bcase history\b",
    r"\bhistory/examination\b",
]

CASE_START_PATTERNS = [
    r"\bA \d{1,3}-year-old\b",
    r"\bAn? \d{1,3}-year-old\b",
    r"\bA male patient\b",
    r"\bA female patient\b",
    r"\bThe patient\b",
    r"\bThis patient\b",
    r"\bA man\b",
    r"\bA woman\b",
    r"\bA boy\b",
    r"\bA girl\b",
]

WHITESPACE_RE = re.compile(r"\s+")
SECTION_TITLE_RE = re.compile("|".join(SECTION_TITLE_PATTERNS), re.IGNORECASE)
CASE_START_RE = re.compile("|".join(CASE_START_PATTERNS), re.IGNORECASE)


# =========================
# UTILS
# =========================

def normalize_text(text: str) -> str:
    return WHITESPACE_RE.sub(" ", text or "").strip()


def safe_text(elem: Optional[ET.Element]) -> str:
    if elem is None:
        return ""
    return normalize_text("".join(elem.itertext()))


def rate_limit_sleep(delay: float) -> None:
    if delay > 0:
        time.sleep(delay)


def validate_config() -> None:
    if MAX_RESULTS_PER_QUERY <= 0:
        raise ValueError("MAX_RESULTS_PER_QUERY phải > 0")

    if not QUERIES:
        raise ValueError("QUERIES đang rỗng")


# =========================
# ENTREZ FUNCTIONS
# =========================

def setup_entrez() -> None:
    Entrez.email = EMAIL
    if API_KEY:
        Entrez.api_key = API_KEY


def entrez_search_pmc(query: str, retmax: int) -> List[str]:
    handle = Entrez.esearch(db="pmc", term=query, retmax=retmax)
    record = Entrez.read(handle)
    handle.close()
    return list(record.get("IdList", []))


def entrez_fetch_pmc_xml(
    pmc_id: str,
    retries: int = RETRIES,
    delay: float = FETCH_DELAY,
) -> Optional[str]:
    for attempt in range(1, retries + 1):
        try:
            handle = Entrez.efetch(db="pmc", id=pmc_id, rettype="full", retmode="xml")
            xml_text = handle.read()
            handle.close()

            if isinstance(xml_text, bytes):
                xml_text = xml_text.decode("utf-8", errors="ignore")

            rate_limit_sleep(delay)
            return xml_text
        except Exception as exc:
            if attempt == retries:
                print(f"[WARN] Failed to fetch PMC {pmc_id}: {exc}", file=sys.stderr)
                return None
            time.sleep(delay * attempt)

    return None


# =========================
# XML EXTRACTION
# =========================

def extract_title(root: ET.Element) -> str:
    elem = root.find(".//article-title")
    return safe_text(elem)


def extract_abstract(root: ET.Element) -> str:
    abstract = root.find(".//abstract")
    return safe_text(abstract)


def extract_body_text(root: ET.Element) -> str:
    body = root.find(".//body")
    return safe_text(body)


def extract_article_ids(root: ET.Element) -> Dict[str, str]:
    result = {}
    for elem in root.findall(".//article-id"):
        id_type = elem.attrib.get("pub-id-type", "").strip().lower()
        value = normalize_text(elem.text or "")
        if id_type and value:
            result[id_type] = value
    return result


def iter_secs_with_titles(root: ET.Element) -> List[Dict[str, str]]:
    sections = []
    for sec in root.findall(".//body//sec"):
        title_elem = sec.find("./title")
        title = safe_text(title_elem)
        text = safe_text(sec)
        if text:
            sections.append({
                "title": title,
                "text": text,
            })
    return sections


def select_case_sections(sections: List[Dict[str, str]]) -> List[Dict[str, str]]:
    picked = []
    for sec in sections:
        title = sec["title"]
        text = sec["text"]

        title_match = SECTION_TITLE_RE.search(title)
        early_text_match = SECTION_TITLE_RE.search(text[:600])
        case_start_match = CASE_START_RE.search(text[:600])

        if title_match or early_text_match or case_start_match:
            picked.append(sec)

    return picked


def extract_case_paragraphs_from_body(body_text: str, min_chars: int = 300) -> List[str]:
    if not body_text:
        return []

    chunks = re.split(r"(?<=[\.\?!])\s{2,}|\n{2,}", body_text)
    cleaned = []

    for chunk in chunks:
        chunk = normalize_text(chunk)
        if len(chunk) < min_chars:
            continue
        if CASE_START_RE.search(chunk[:500]):
            cleaned.append(chunk)

    return cleaned


def deduplicate_texts(texts: List[str], min_len: int = 200) -> List[str]:
    seen = set()
    results = []

    for text in texts:
        text = normalize_text(text)
        if len(text) < min_len:
            continue

        key = text[:800].lower()
        if key in seen:
            continue

        seen.add(key)
        results.append(text)

    return results


def extract_case_data(xml_text: str) -> Optional[Dict]:
    try:
        root = ET.fromstring(xml_text)
    except ET.ParseError:
        return None

    title = extract_title(root)
    abstract = extract_abstract(root)
    body_text = extract_body_text(root)
    ids = extract_article_ids(root)

    sections = iter_secs_with_titles(root)
    case_sections = select_case_sections(sections)

    extracted_cases = []

    if case_sections:
        for sec in case_sections:
            extracted_cases.append({
                "source": "section",
                "section_title": sec["title"],
                "text": sec["text"],
            })

    if not extracted_cases:
        fallback_cases = extract_case_paragraphs_from_body(body_text)
        for para in fallback_cases:
            extracted_cases.append({
                "source": "fallback_body",
                "section_title": "",
                "text": para,
            })

    deduped_texts = deduplicate_texts([x["text"] for x in extracted_cases])

    final_cases = []
    for text in deduped_texts:
        matching_title = ""
        matching_source = "fallback_body"

        for item in extracted_cases:
            if normalize_text(item["text"]) == text:
                matching_title = item["section_title"]
                matching_source = item["source"]
                break

        final_cases.append({
            "source_type": matching_source,
            "section_title": matching_title,
            "case_text": text,
        })

    return {
        "title": title,
        "abstract": abstract,
        "body_text": body_text,
        "article_ids": ids,
        "cases": final_cases,
    }


# =========================
# JSONL BUILDING
# =========================

def build_jsonl_records(pmc_id: str, extracted: Dict, query: str) -> List[Dict]:
    records = []
    article_ids = extracted.get("article_ids", {})
    title = extracted.get("title", "")
    abstract = extracted.get("abstract", "")

    for idx, case in enumerate(extracted.get("cases", []), start=1):
        case_text = case.get("case_text", "")
        section_title = case.get("section_title", "")
        source_type = case.get("source_type", "")

        record = {
            "query": query,
            "pmc_id": pmc_id,
            "pmid": article_ids.get("pmid", ""),
            "doi": article_ids.get("doi", ""),
            "title": title,
            "abstract": abstract,
            "section_title": section_title,
            "source_type": source_type,
            "case_index": idx,
            "raw_case_text": case_text,
            "instruction": "Hãy tóm tắt bệnh án sau bằng tiếng Việt theo đúng JSON schema.",
            "output": "",
        }
        records.append(record)

    return records


def append_jsonl(records: List[Dict], output_path: str) -> None:
    with open(output_path, "a", encoding="utf-8") as f:
        for record in records:
            f.write(json.dumps(record, ensure_ascii=False) + "\n")


def save_progress(progress_path: str, seen_pmc_ids: set) -> None:
    with open(progress_path, "w", encoding="utf-8") as f:
        json.dump(sorted(seen_pmc_ids), f, ensure_ascii=False, indent=2)


def load_progress(progress_path: str) -> set:
    path = Path(progress_path)
    if not path.exists():
        return set()

    try:
        with open(path, "r", encoding="utf-8") as f:
            return set(json.load(f))
    except Exception:
        return set()


# =========================
# MAIN
# =========================

def main() -> None:
    validate_config()
    setup_entrez()

    output_path = OUTPUT_PATH
    progress_path = f"{OUTPUT_PATH}.progress.json"

    seen_pmc_ids = load_progress(progress_path)
    total_records = 0
    parsed_articles = 0

    print("[INFO] PMC Case Collector started")
    print(f"[INFO] Number of queries: {len(QUERIES)}")
    print(f"[INFO] Max results per query: {MAX_RESULTS_PER_QUERY}")
    print(f"[INFO] Output: {output_path}")

    for query_idx, query in enumerate(QUERIES, start=1):
        print("=" * 80)
        print(f"[INFO] Query {query_idx}/{len(QUERIES)}: {query}")

        try:
            pmc_ids = entrez_search_pmc(query, MAX_RESULTS_PER_QUERY)
        except Exception as exc:
            print(f"[WARN] Search failed for query '{query}': {exc}", file=sys.stderr)
            continue

        print(f"[INFO] Found {len(pmc_ids)} PMC IDs")

        for i, pmc_id in enumerate(pmc_ids, start=1):
            if pmc_id in seen_pmc_ids:
                print(f"[INFO] ({i}/{len(pmc_ids)}) Skip duplicated PMC {pmc_id}")
                continue

            print(f"[INFO] ({i}/{len(pmc_ids)}) Fetching PMC {pmc_id}")
            xml_text = entrez_fetch_pmc_xml(pmc_id)

            seen_pmc_ids.add(pmc_id)
            save_progress(progress_path, seen_pmc_ids)

            if not xml_text:
                continue

            extracted = extract_case_data(xml_text)
            if not extracted:
                print(f"[WARN] Could not parse PMC {pmc_id}", file=sys.stderr)
                continue

            records = build_jsonl_records(pmc_id, extracted, query)
            if not records:
                print(f"[WARN] No likely case text found in PMC {pmc_id}", file=sys.stderr)
                continue

            append_jsonl(records, output_path)
            total_records += len(records)
            parsed_articles += 1

            print(f"[OK] PMC {pmc_id}: wrote {len(records)} record(s)")

    print("=" * 80)
    print(f"[DONE] Parsed articles with usable case content: {parsed_articles}")
    print(f"[DONE] Wrote JSONL records in this run: {total_records}")
    print(f"[DONE] Output file: {output_path}")
    print(f"[DONE] Progress file: {progress_path}")


if __name__ == "__main__":
    main()
