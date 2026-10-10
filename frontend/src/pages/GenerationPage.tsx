import { type FormEvent, useEffect, useState } from "react";
import {
  generateQuestions,
  approveQuestion,
  type GeneratedQuestion,
} from "../api/generation";
import { getDocuments } from "../api/documents";
import { useSubjects } from "../hooks/useSubjects";
import type { DocumentRecord } from "../types/documents";
import type { AppView } from "../components/layout/AppShell";

interface Props {
  onReviewed?: () => void;
  onNavigate: (view: AppView) => void;
}
export function GenerationPage({ onReviewed, onNavigate }: Props) {
  const { subjects, error: subjectError } = useSubjects();
  const [subjectId, setSubjectId] = useState("");
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [unit, setUnit] = useState("");
  const [topic, setTopic] = useState("");
  const [type, setType] = useState("short_answer");
  const [difficulty, setDifficulty] = useState("medium");
  const [bloom, setBloom] = useState("understand");
  const [marks, setMarks] = useState(5);
  const [count, setCount] = useState(5);
  const [questions, setQuestions] = useState<GeneratedQuestion[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [approved, setApproved] = useState<Set<number>>(new Set());
  const [approvingId, setApprovingId] = useState<number | null>(null);
  const [provider, setProvider] = useState("");
  useEffect(() => {
    let active = true;
    getDocuments()
      .then((items) => {
        if (active) setDocuments(items);
      })
      .catch((reason: unknown) => {
        if (active)
          setError(
            reason instanceof Error
              ? reason.message
              : "Unable to load materials.",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  const materials = documents.filter(
    (document) =>
      document.status === "ready" && document.subjectId === subjectId,
  );
  const units = [
    ...new Set(
      materials
        .map((document) => document.unit)
        .filter((value): value is string => Boolean(value)),
    ),
  ];
  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const result = await generateQuestions({
        subject_id: Number(subjectId),
        unit: unit || undefined,
        topic: topic.trim() || undefined,
        question_type: type,
        difficulty,
        bloom_level: bloom,
        marks,
        count,
      });
      setQuestions(result.questions);
      setApproved(new Set());
      setProvider(result.provider);
      onReviewed?.();
      if (result.questions.length < count)
        setError(
          `Created ${result.questions.length} of ${count} questions. Try a broader topic or add more materials for the rest.`,
        );
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to create questions.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function approve(id: number | null) {
    if (id === null) return;
    setApprovingId(id);
    setError(null);
    try {
      await approveQuestion(id);
      setApproved((current) => new Set(current).add(id));
      onReviewed?.();
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to approve question.",
      );
    } finally {
      setApprovingId(null);
    }
  }
  return (
    <div className="page-content">
      <div className="generation-split-layout">
        <section className="content-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">STEP 2</p>
              <h2>What would you like to ask?</h2>
              <p>Start with a subject. The rest is up to you.</p>
            </div>
          </div>
          <form
            className="upload-form"
            onSubmit={(event) => void submit(event)}
          >
            {(error || subjectError) && (
              <p className="form-message is-error" role="alert">
                {error || subjectError}
              </p>
            )}
            <fieldset className="settings-fields" disabled={busy || loading}>
              <label className="field">
                <span>Subject</span>
                <select
                  aria-label="Subject"
                  value={subjectId}
                  required
                  onChange={(event) => {
                    setSubjectId(event.target.value);
                    setUnit("");
                  }}
                >
                  <option value="">Choose a subject</option>
                  {subjects.map((subject) => (
                    <option key={subject.id} value={subject.id}>
                      {subject.name}
                    </option>
                  ))}
                </select>
              </label>
              {subjectId && (
                <p className="help-note">
                  {materials.length
                    ? `${materials.length} material${materials.length === 1 ? "" : "s"} ready for this subject.`
                    : "No ready materials yet. Upload notes for this subject first."}
                </p>
              )}
              <label className="field">
                <span>Unit or chapter</span>
                <select
                  value={unit}
                  onChange={(event) => setUnit(event.target.value)}
                >
                  <option value="">All units in this subject</option>
                  {units.map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>
                  Focus on a topic <small>Optional</small>
                </span>
                <input
                  value={topic}
                  minLength={2}
                  maxLength={500}
                  onChange={(event) => setTopic(event.target.value)}
                  placeholder="e.g. Photosynthesis"
                />
                <small>
                  Leave blank to use all material in your selection.
                </small>
              </label>
              <div className="field-grid">
                <label className="field">
                  <span>Question style</span>
                  <select
                    value={type}
                    onChange={(event) => {
                      setType(event.target.value);
                      setMarks(
                        event.target.value === "mcq"
                          ? 1
                          : event.target.value === "long_answer"
                            ? 10
                            : 5,
                      );
                    }}
                  >
                    <option value="short_answer">Short answer</option>
                    <option value="mcq">Multiple choice</option>
                    <option value="long_answer">Long answer</option>
                    <option value="numerical">Numerical problem</option>
                  </select>
                </label>
                <label className="field">
                  <span>Difficulty</span>
                  <select
                    value={difficulty}
                    onChange={(event) => setDifficulty(event.target.value)}
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </label>
              </div>
              <div className="field-grid">
                <label className="field">
                  <span>Number of questions</span>
                  <input
                    type="number"
                    value={count}
                    min={1}
                    max={20}
                    required
                    onChange={(event) => setCount(Number(event.target.value))}
                  />
                </label>
                <label className="field">
                  <span>Marks per question</span>
                  <input
                    type="number"
                    value={marks}
                    min={1}
                    max={100}
                    required
                    onChange={(event) => setMarks(Number(event.target.value))}
                  />
                </label>
              </div>
              <details className="advanced-options">
                <summary>More options</summary>
                <label className="field">
                  <span>Learning goal</span>
                  <select
                    value={bloom}
                    onChange={(event) => setBloom(event.target.value)}
                  >
                    <option value="remember">Recall facts</option>
                    <option value="understand">Explain a concept</option>
                    <option value="apply">Apply knowledge</option>
                    <option value="analyze">Compare and analyze</option>
                    <option value="evaluate">Evaluate an idea</option>
                    <option value="create">Create something new</option>
                  </select>
                </label>
              </details>
              <button
                className="button button-primary"
                disabled={!materials.length || !subjectId}
                type="submit"
              >
                {busy ? "Creating your questions…" : "Create questions →"}
              </button>
            </fieldset>
            {!loading && !materials.length && (
              <button
                type="button"
                className="text-button"
                onClick={() => onNavigate("documents")}
              >
                Upload study materials →
              </button>
            )}
          </form>
        </section>
        <section className="content-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">YOUR DRAFTS</p>
              <h2>
                {questions.length
                  ? `${questions.length} questions ready to check`
                  : "Questions will appear here"}
              </h2>
              <p>
                Check the answers before approving. You can edit questions in
                Review.
              </p>
            </div>
          </div>
          <div className="panel-scroll-body">
            {busy && (
              <p className="help-note" role="status">
                We’re reading your materials and drafting questions. This may
                take a moment.
              </p>
            )}
            {provider === "template" && (
              <div className="help-note">
                You’re using offline templates. For AI-written questions,{" "}
                <button
                  className="text-button"
                  onClick={() => onNavigate("settings")}
                >
                  add your credentials in Settings
                </button>
                .
              </div>
            )}
            {!questions.length ? (
              <div className="empty-panel-state">
                <div className="empty-icon" aria-hidden="true">
                  ✦
                </div>
                <h3>Let’s create your first questions</h3>
                <p>
                  Choose your subject and question style, then select Create
                  questions.
                </p>
              </div>
            ) : (
              <div className="question-cards-list">
                {questions.map((question, index) => (
                  <article
                    className={`question-review-card ${question.id !== null && approved.has(question.id) ? "is-approved" : ""}`}
                    key={question.id ?? index}
                  >
                    <div className="question-card-header">
                      <span className="badge-tag tag-marks">
                        {question.marks} marks · {question.difficulty}
                      </span>
                      <button
                        className="button button-secondary"
                        type="button"
                        disabled={
                          approvingId !== null ||
                          question.id === null ||
                          approved.has(question.id)
                        }
                        onClick={() => void approve(question.id)}
                      >
                        {question.id !== null && approved.has(question.id)
                          ? "✓ Approved"
                          : approvingId === question.id
                            ? "Approving…"
                            : "Approve"}
                      </button>
                    </div>
                    <p className="question-card-text">
                      <strong>{index + 1}.</strong> {question.question_text}
                    </p>
                    {question.options && (
                      <div className="question-options-grid">
                        {question.options.map((option, i) => (
                          <div className="question-option-item" key={i}>
                            <strong>{String.fromCharCode(65 + i)}.</strong>{" "}
                            {option}
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="question-answer-box">
                      <strong>Answer: </strong>
                      {question.correct_answer ||
                        "No answer provided. Add one in Review."}
                    </div>
                    <details className="source-details">
                      <summary>Source references</summary>
                      <p>
                        Material sections:{" "}
                        {question.source_chunk_ids.join(", ")}
                      </p>
                    </details>
                  </article>
                ))}
                <button
                  className="button button-primary"
                  onClick={() => onNavigate("review")}
                >
                  Continue to review →
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
