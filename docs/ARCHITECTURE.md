# Architecture

Reference for the RAG-Based Question Paper Generator. Every algorithm, constant, and
formula below is taken from the code as it stands, not from an intended design.

---

## 1. Design goals

1. **Grounding above fluency.** A generated question must trace back to a specific chunk
   of the lecturer's own material. `source_chunk_ids` is a required field on every
   question, and the OpenAI provider discards any chunk id the model invents.
2. **Human review is mandatory.** Generated questions enter the bank as `pending`. Only
   `approved` questions are eligible for a paper.
3. **Degrade honestly.** Optional dependencies (sentence-transformers, Tesseract, an LLM
   key) may be absent. The system continues with reduced capability and *reports* the
   reduction through the API instead of failing silently.
4. **Replaceable providers.** Embedding, generation, and export back-ends sit behind
   narrow interfaces so one can be swapped without touching the endpoints.

---

## 2. Component overview

| Layer | Responsibility | Key modules |
|---|---|---|
| API | HTTP contract, validation, status codes | `app/api/v1/endpoints/` |
| Schemas | Request/response shapes, field constraints | `app/schemas/` |
| Services | All domain logic; no FastAPI imports | `app/services/` |
| Workers | Work that outlives the request | `app/workers/document_pipeline.py` |
| DB | Engine, session lifecycle, ORM models | `app/db/` |
| Core | Settings and authentication primitives | `app/core/` |

The services layer never imports from the API layer, so every algorithm below is unit
testable without an HTTP client.

---

## 3. Data model

```
Subject 1───* Document 1───* Chunk
                                └─ embedding (JSON vector, nullable)

User (email, password_hash, role)

Question ──* source_chunk_ids (JSON array of Chunk ids)
   │  status: pending | approved | rejected | duplicate
   └─ duplicate_of_id ──▶ Question

Paper 1───* PaperQuestion *───1 Question
   └─ blueprint (JSON), total_marks
```

Notable constraints:

- `uq_chunks_document_index` — a document cannot have two chunks at the same index.
- `uq_paper_question` — a question cannot appear twice in one paper.
- `PaperQuestion.question_id` uses `ON DELETE RESTRICT`, so a question that appears on a
  paper cannot be deleted out from under it.
- `Chunk.embedding` and `Chunk.metadata_` use `JSON(none_as_null=True)`. Without this,
  SQLAlchemy stores Python `None` as the JSON token `null`, and every `IS NOT NULL`
  check would count an unembedded chunk as embedded.

---

## 4. Ingestion

**Validation** (`services/ingestion/service.py`) — the filename must have no path
component, the extension must be `.pdf`, `.docx`, or `.pptx`, and the stream is capped at
25 MB *while being written*, so a lying `Content-Length` cannot fill the disk. The
resolved destination is compared against the resolved upload directory to defeat
traversal.

**Parsing** (`services/ingestion/parsers/`) — dispatch on extension:

| Type | Library | Notes |
|---|---|---|
| PDF | PyMuPDF | Per page; a page with no text layer falls back to OCR. |
| DOCX | python-docx | Paragraphs plus table cells joined with ` \| `. |
| PPTX | python-pptx | Slide shape text plus speaker notes. |
| Scanned PDF page | Pillow + pytesseract | Rendered at 2× scale, then OCR'd. |

OCR failure is recorded as a per-page warning rather than aborting the document.

**Cleaning** (`services/ingestion/cleaning.py`) — deliberately conservative:

- Page numbers matching `^(page )?N( of M)?$` become blank lines.
- A line in the first or last three lines of a page is dropped only if the same
  normalised text appears in the margins of at least three pages (two when the document
  has fewer than four). Short documents therefore lose nothing.
- Wrapped lines are re-joined into paragraphs; a trailing hyphen before a lowercase
  continuation is treated as hyphenation and closed up.

---

## 5. Chunking

`services/chunking/splitter.py`. Defaults: **1600 characters** with **240 characters of
overlap** (15%), approximating a 400-token window for English prose.

The text is first divided into sections at heading lines. `is_heading_line` accepts a
line of at most 120 characters that does not end in `.`, `?`, or `!` **and** either
starts with `#` or a numbered prefix (`1.`, `2.3)`, `A.`), or is at most 12 words and
fully upper-case.

Each section is then packed into chunks along sentence boundaries — never mid-sentence —
and every chunk is prefixed with its heading so a retrieved chunk carries its own
context. Overlap is applied by rewinding whole sentences until at least 240 characters
are covered, so an idea spanning a chunk boundary appears intact in one of them.

Each chunk stores `char_start` and `char_end` against the cleaned document text, which is
what makes citation back to the source possible.

---

## 6. Embedding

`sentence-transformers/all-MiniLM-L6-v2` (384 dimensions, CPU-friendly), loaded lazily on
first use and normalised at encode time so cosine similarity is a dot product.

The document pipeline embeds all chunks of a document in one batch. If the library is not
importable it logs a warning, stores `None` vectors, and still marks the document `ready`
— the document remains fully usable through keyword retrieval. `embeddings_available()`
probes importability via `find_spec` without paying the cost of loading the model.

---

## 7. Hybrid retrieval

`services/retrieval/hybrid.py`. Metadata filtering happens in SQL first
(`services/retrieval/context.py`): status must be `ready`, and subject and unit narrow the
candidate set. The unit filter matches `Unit 1`, `unit-1`, and `1` against however the
unit was recorded, and returns no matches when that unit has no material. It never falls back to another unit.

Each surviving candidate is scored:

```
vector_score  = max(cosine(query_vec, chunk_vec), 0)

                 Σ  (tf_t / |terms|) · idf_t
                t∈Q∩D
keyword_score = ───────────────────────────── × 4     (capped at 1.0)
                 Σ  idf_t
                t∈Q

where idf_t = ln((N + 1) / (df_t + 1)) + 1

score = w · vector_score + (1 − w) · keyword_score,   w = 0.7
```

`w` collapses to 0 when no candidate carries a vector of matching length, making the
ranker pure-lexical rather than silently scoring everything zero. Candidates below
`minimum_score` are dropped and the top *k* are returned.

Both `/api/retrieve` and `/api/generate` call the same function. This matters: an earlier
revision embedded the query only on the `/retrieve` path, so the endpoint that actually
mattered ranked by keywords alone.

---

## 8. Generation

`services/generation/` dispatches on `LLM_PROVIDER`.

### Prompt construction (`prompts.py`)

The system prompt states the grounding rules first and gives them explicit precedence,
then translates the request into instructions:

- **Bloom level** → what cognitive act to demand (`analyze` → "compare, contrast, or break
  down the relationships").
- **Difficulty** → how much of the context the answer must span (`hard` → "reasoning
  across the whole context, or a non-obvious implication").
- **Question type** → structural requirements (an MCQ must have exactly four options,
  one correct, with the answer given as a letter).
- **Marks** → scope the question to that weight.

The user message supplies each chunk under a `[chunk_id: N]` label so the model can cite
its sources, and the response format is pinned to a JSON object.

### Response validation (`openai_provider.py`)

Nothing from the model is trusted:

| Check | Failure handling |
|---|---|
| Response shape / empty content | `GenerationProviderError` |
| JSON parse | `GenerationProviderError` |
| Missing `questions` array | `GenerationProviderError` (a bare array is tolerated) |
| Question text shorter than 10 characters | Item dropped |
| MCQ with fewer than 4 options | Item dropped |
| MCQ answer given as option text | Normalised to the matching letter |
| `source_chunk_ids` not in the supplied context | Filtered out; falls back to the first real chunk |
| Fewer usable questions than requested | Logged; the usable ones are returned |
| No usable questions at all | `GenerationProviderError` → HTTP 502 |

The client is injectable, so the whole path is tested against a fake client with no
network call and no API key.

### Offline provider (`template_provider.py`)

Used when `LLM_PROVIDER=template`. Each Bloom level has a frame that introduces the
grounding sentence after a colon, so the source sentence is quoted verbatim rather than
re-cased. Difficulty appends an instruction ("Answer briefly" / "Support your answer with
reasoning throughout"), suppressed where it would contradict the question type. When more
questions are requested than there are distinct chunks, each reuse of a chunk advances to
its next sentence instead of repeating one question.

---

## 9. Question bank

Near-duplicate detection uses `difflib.SequenceMatcher` at a **0.9** ratio threshold over
a normalised signature. The signature includes the options, because MCQ stems are
routinely identical ("Which of the following statements is correct?") and comparing stems
alone would collapse every MCQ into one.

A candidate is compared against the approved pool *and* against questions already
persisted earlier in the same request, so one call cannot queue the same question twice.
Matches are stored with status `duplicate` and `duplicate_of_id` pointing at the original,
rather than being discarded — the reviewer decides.

---

## 10. Paper assembly

`services/assembly/selector.py` is a greedy selector over approved questions, ordered by
`(marks, id)` so smaller questions are placed first and the mark budget is used precisely.

A question is skipped when:

- its type is absent from a non-empty `type_mix` (an unrequested type must not pad the paper);
- its type has already met its requested count;
- its unit is absent from a non-empty `unit_weightage`, or adding its marks would exceed that unit’s cap;
- adding it would exceed `total_marks`.

Selection stops once the total is met exactly. Any shortfall is reported in `warnings`
instead of being hidden, so the reviewer learns the bank is too thin rather than
receiving a short paper silently.

---

## 11. Export

`services/exports/layout.py` builds the presentation model once — consecutive questions of
the same type become lettered sections ("Section A — Multiple Choice Questions (4 marks)")
with continuous numbering across the paper — and both writers consume it, so PDF and DOCX
cannot drift apart.

The PDF writer uses ReportLab **Platypus flowables**, not raw canvas drawing. An earlier
revision drew each question as a single canvas string truncated to 115 characters, which
silently cut every long question mid-sentence. Flowables wrap and paginate.

The answer key is optional (`include_answer_key`), rendered on its own page, and expands
an MCQ letter into the full option text. The filename changes with the flag so a keyed
paper cannot be mistaken for a clean one.

---

## 12. Authentication

Deliberately dependency-free rather than a JWT library.

- **Passwords**: PBKDF2-HMAC-SHA256, 120,000 iterations, 16-byte random salt, stored as
  `salt_hex$digest_hex`. Verification uses `hmac.compare_digest`.
- **Tokens**: `base64url(payload) + "." + base64url(HMAC-SHA256(payload, AUTH_SECRET))`
  where the payload carries `sub`, `role`, and an 8-hour `exp`. Signature comparison is
  constant-time; an invalid signature and an unknown user produce the same 401.

Only `POST /api/questions/{id}/approve` and `/reject` are protected. See the README's
Known limitations.

---

## 13. Testing strategy

53 tests, no network access required.

| Level | Coverage |
|---|---|
| Unit | Cleaning, chunking, template provider, deduplication, blueprint selection |
| Integration | Every endpoint through FastAPI's `TestClient` against in-memory SQLite |
| Scenario | `test_full_scenario.py` walks signup → upload → retrieve → generate → review → assemble → export → analytics |
| Provider | The OpenAI path against a fake client: valid output, malformed JSON, missing array, bad MCQ, hallucinated chunk ids, missing key → 502 |
| Regression | PDF truncation, JSON-null embedding counting, in-batch duplicates, unrequested types padding a paper |

Each fixture builds a fresh in-memory database, so tests are order-independent.

---

## 14. Future work

1. **Vector store adapter** — move embeddings into FAISS or Chroma behind the existing
   retrieval interface; `data/vector_db/` is reserved for it.
2. **Alembic migrations** — required before any deployment holding real data.
3. **Uniform authorisation** — protect generation, assembly, and export; separate
   `faculty` from `reviewer` so an author cannot approve their own question.
4. **Retrieval evaluation** — build a labelled query/chunk set and report precision@k and
   recall@k to justify the 0.7 vector weighting empirically.
5. **Answer-quality evaluation** — sample generated questions and score them for
   groundedness, Bloom-level fidelity, and language quality against a human baseline.

## 15. Saved AI settings and usability

The authenticated `/api/settings/ai` endpoints store one shared workspace configuration
in the new `ai_settings` table. Environment values are used until the first save.
Requests resolve configuration through their database session, so a saved provider,
model, or key takes effect immediately without changing process-wide settings.
Responses expose only `api_key_configured`; blank key input preserves the saved key.
Keys are stored in plaintext in the backend database, which must be access-controlled.

The UI follows Upload → Create → Review → Build. Creation and assembly select a
subject explicitly. Upload status polls every three seconds while files are pending.
Advanced generation controls stay in More options. Paper creation shows approved
inventory and supports automatic or custom question mixes and answer-key downloads.
Difficulty-ratio selection remains unimplemented.
