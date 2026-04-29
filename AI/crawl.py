#!/usr/bin/env python3
# -*- coding: utf-8 -*-

"""
PMC Case Collector
- Search PubMed Central (PMC) via NCBI Entrez API
- Fetch full-text XML
- Extract likely case-report sections
- Export to JSONL

Example:
    python pmc_case_collector.py \
        --email "your_email@example.com" \
        --query "pneumonia case report" \
        --max-results 50 \
        --output "pmc_cases.jsonl"

Requirements:
    pip install biopython lxml
"""

import argparse
import json
import re
import sys
import time
from typing import Dict, List, Optional
from xml.etree import ElementTree as ET

from Bio import Entrez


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
]

CASE_START_PATTERNS = [
    r"\bA \d{1,3}-year-old\b",
    r"\bAn? \d{1,3}-year-old\b",
    r"\bA male patient\b",
    r"\bA female patient\b",
    r"\bThe patient\b",
    r"\bThis patient\b",
]

WHITESPACE_RE = re.compile(r"\s+")
SECTION_TITLE_RE = re.compile("|".join(SECTION_TITLE_PATTERNS), re.IGNORECASE)
CASE_START_RE = re.compile("|".join(CASE_START_PATTERNS), re.IGNORECASE)


def normalize_text(text: str) -> str:
    return WHITESPACE_RE.sub(" ", text or "").strip()


def safe_text(elem: Optional[ET.Element]) -> str:
    if elem is None:
        return ""
    return normalize_text("".join(elem.itertext()))


def rate_limit_sleep(delay: float) -> None:
    if delay > 0:
        time.sleep(delay)


def entrez_search_pmc(query: str, retmax: int) -> List[str]:
    handle = Entrez.esearch(db="pmc", term=query, retmax=retmax)
    record = Entrez.read(handle)
    handle.close()
    return list(record.get("IdList", []))


def entrez_fetch_pmc_xml(pmc_id: str, retries: int = 3, delay: float = 0.5) -> Optional[str]:
    for attempt in range(1, retries + 1):
        try:
            handle = Entrez.efetch(db="pmc", id=pmc_id, rettype="full", retmode="xml")
            xml_text = handle.read()
            handle.close()

            # Biopython/HTTP layer may return bytes in some environments
            if isinstance(xml_text, bytes):
                xml_text = xml_text.decode("utf-8", errors="ignore")

            rate_limit_sleep(delay)
            return xml_text
        except Exception as exc:
            if attempt == retries:
                print(f"[WARN] Failed to fetch PMC {pmc_id}: {exc}", file=sys.stderr)
                return None
            time.sleep(delay * attempt)


def extract_title(root: ET.Element) -> str:
    # Try article-title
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
        if SECTION_TITLE_RE.search(title) or SECTION_TITLE_RE.search(text[:500]):
            picked.append(sec)
    return picked


def extract_case_paragraphs_from_body(body_text: str, min_chars: int = 300) -> List[str]:
    """
    Fallback heuristic:
    Split body into paragraph-ish chunks and keep chunks likely starting with a patient case.
    """
    if not body_text:
        return []

    chunks = re.split(r"(?<=[\.\?!])\s{2,}|\n{2,}", body_text)
    cleaned = []
    for chunk in chunks:
        chunk = normalize_text(chunk)
        if len(chunk) < min_chars:
            continue
        if CASE_START_RE.search(chunk[:300]):
            cleaned.append(chunk)
    return cleaned


def deduplicate_texts(texts: List[str], min_len: int = 200) -> List[str]:
    seen = set()
    results = []
    for text in texts:
        text = normalize_text(text)
        if len(text) < min_len:
            continue
        key = text[:500].lower()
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

    # Fallback if no clear case section
    if not extracted_cases:
        fallback_cases = extract_case_paragraphs_from_body(body_text)
        for para in fallback_cases:
            extracted_cases.append({
                "source": "fallback_body",
                "section_title": "",
                "text": para,
            })

    # Deduplicate by main text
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
            # Bạn sẽ fill 2 field dưới ở bước chuẩn hóa/gán nhãn
            "instruction": "Hãy tóm tắt bệnh án sau bằng tiếng Việt theo đúng JSON schema.",
            "output": "",
        }
        records.append(record)

    return records


def save_jsonl(records: List[Dict], output_path: str) -> None:
    with open(output_path, "w", encoding="utf-8") as f:
        for record in records:
            f.write(json.dumps(record, ensure_ascii=False) + "\n")


def main() -> None:
    parser = argparse.ArgumentParser(description="Collect case reports from PMC via Entrez API.")
    parser.add_argument("--email", required=True, help="Email for NCBI Entrez")
    parser.add_argument("--api-key", default="", help="Optional NCBI API key")
    parser.add_argument("--query", required=True, help='Search query, e.g. "pneumonia case report"')
    parser.add_argument("--max-results", type=int, default=20, help="Maximum PMC records to search")
    parser.add_argument("--output", required=True, help="Output JSONL path")
    parser.add_argument("--fetch-delay", type=float, default=0.5, help="Delay between fetch calls in seconds")
    args = parser.parse_args()

    Entrez.email = args.email
    if args.api_key:
        Entrez.api_key = args.api_key

    print(f"[INFO] Searching PMC for query: {args.query}")
    pmc_ids = entrez_search_pmc(args.query, args.max_results)
    print(f"[INFO] Found {len(pmc_ids)} PMC IDs")

    all_records = []
    success = 0

    for i, pmc_id in enumerate(pmc_ids, start=1):
        print(f"[INFO] ({i}/{len(pmc_ids)}) Fetching PMC {pmc_id}")
        xml_text = entrez_fetch_pmc_xml(pmc_id, delay=args.fetch_delay)
        if not xml_text:
            continue

        extracted = extract_case_data(xml_text)
        if not extracted:
            print(f"[WARN] Could not parse PMC {pmc_id}", file=sys.stderr)
            continue

        records = build_jsonl_records(pmc_id, extracted, args.query)
        if not records:
            print(f"[WARN] No likely case text found in PMC {pmc_id}", file=sys.stderr)
            continue

        all_records.extend(records)
        success += 1

    save_jsonl(all_records, args.output)

    print(f"[DONE] Parsed {success} articles with usable case content")
    print(f"[DONE] Wrote {len(all_records)} JSONL records to: {args.output}")


if __name__ == "__main__":
    main()