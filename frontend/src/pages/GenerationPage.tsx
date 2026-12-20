<<<<<<< HEAD
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { ApiError } from "../api/client";
import { generateQuestions } from "../api/generation";
import { approveQuestion, getQuestions, type SavedQuestion } from "../api/questions";
import type { DocumentRecord } from "../types/documents";

interface GenerationPageProps {
  documents: DocumentRecord[];
}

export function GenerationPage({ documents }: GenerationPageProps) {
  const [documentId, setDocumentId] = useState("");
=======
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
>>>>>>> 1a813fb4eaff5c2916cba797b388b19cb15c96ad
  const [unit, setUnit] = useState("");
  const [topic, setTopic] = useState("");
  const [type, setType] = useState("short_answer");
  const [difficulty, setDifficulty] = useState("medium");
  const [bloom, setBloom] = useState("understand");
  const [marks, setMarks] = useState(5);
<<<<<<< HEAD
  const [count, setCount] = useState(3);
  const [questions, setQuestions] = useState<SavedQuestion[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [questionListError, setQuestionListError] = useState<string | null>(null);
  const [questionActionError, setQuestionActionError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(true);
  const [approvingId, setApprovingId] = useState<number | null>(null);
  const [questionFilter, setQuestionFilter] = useState<"all" | "not_approved" | "approved">("all");
  const readyDocuments = documents.filter(
    (document) => document.status === "ready" && /^[1-9]\d*$/.test(document.id),
  );

  const refreshQuestions = useCallback(async () => {
    setIsLoadingQuestions(true);
    setQuestionListError(null);
    try {
      setQuestions(await getQuestions());
    } catch (requestError) {
      setQuestionListError(
        requestError instanceof ApiError ? requestError.message : "Questions could not be loaded.",
      );
    } finally {
      setIsLoadingQuestions(false);
    }
  }, []);

  useEffect(() => {
    void refreshQuestions();
  }, [refreshQuestions]);

  const notApprovedCount = questions.filter((question) => question.status !== "approved").length;
  const approvedCount = questions.length - notApprovedCount;
  const visibleQuestions = useMemo(
    () => questions.filter((question) => {
      if (questionFilter === "approved") {
        return question.status === "approved";
      }
      if (questionFilter === "not_approved") {
        return question.status !== "approved";
      }
      return true;
    }),
    [questionFilter, questions],
  );

  const submit = async (event: FormEvent) => {
=======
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
>>>>>>> 1a813fb4eaff5c2916cba797b388b19cb15c96ad
    event.preventDefault();
    setBusy(true);
    setError(null);
<<<<<<< HEAD
    setSuccessMessage(null);

    const selectedDocument = readyDocuments.find((document) => document.id === documentId);
    if (!selectedDocument) {
      setError("Choose a ready study material first.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await generateQuestions({
        document_id: Number(documentId),
        unit: unit.trim() || undefined,
=======
    try {
      const result = await generateQuestions({
        subject_id: Number(subjectId),
        unit: unit || undefined,
>>>>>>> 1a813fb4eaff5c2916cba797b388b19cb15c96ad
        topic: topic.trim() || undefined,
        question_type: type,
        difficulty,
        bloom_level: bloom,
        marks,
        count,
      });
<<<<<<< HEAD
      if (result.questions.length === 0) {
        setError("No questions were created from this file. Try a different topic.");
      } else {
        setSuccessMessage(
          `${result.questions.length} questions created from ${selectedDocument.filename}.`,
        );
      }
      await refreshQuestions();
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : "Generation failed.");
=======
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
>>>>>>> 1a813fb4eaff5c2916cba797b388b19cb15c96ad
    } finally {
      setBusy(false);
    }
<<<<<<< HEAD
  };

  const approve = async (questionId: number) => {
    setApprovingId(questionId);
    setQuestionActionError(null);
    try {
      const updatedQuestion = await approveQuestion(questionId);
      setQuestions((current) =>
        current.map((question) => question.id === questionId ? updatedQuestion : question),
      );
    } catch (requestError) {
      setQuestionActionError(
        requestError instanceof ApiError ? requestError.message : "Question approval failed.",
=======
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
>>>>>>> 1a813fb4eaff5c2916cba797b388b19cb15c96ad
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
<<<<<<< HEAD
              <p className="eyebrow">Question settings</p>
              <h2 id="gen-title">Create questions</h2>
              <p>Choose a file and question settings.</p>
            </div>
          </div>

          <form className="upload-form" onSubmit={submit}>
            <label className="field">
              <span>Study material</span>
              <select
                value={documentId}
                onChange={(event) => setDocumentId(event.target.value)}
                required
                disabled={readyDocuments.length === 0}
              >
                <option value="">
                  {readyDocuments.length > 0 ? "Choose a ready file" : "No ready files available"}
                </option>
                {readyDocuments.map((document) => (
                  <option value={document.id} key={document.id}>
                    {document.filename}
                  </option>
                ))}
              </select>
              {readyDocuments.length === 0 && (
                <small>Upload a file and wait until its status is Ready.</small>
              )}
            </label>

            <div className="field-grid">
=======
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
>>>>>>> 1a813fb4eaff5c2916cba797b388b19cb15c96ad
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
<<<<<<< HEAD
                  placeholder="e.g. 1 or Unit 1"
                />
              </label>
              <label className="field">
                <span>Question Type</span>
                <select value={type} onChange={(event) => setType(event.target.value)}>
                  <option value="short_answer">Short Answer</option>
                  <option value="mcq">Multiple Choice (MCQ)</option>
                  <option value="long_answer">Long Answer</option>
                  <option value="numerical">Numerical / Problem</option>
                </select>
              </label>
            </div>

            <label className="field">
              <span>Topic <small>Optional</small></span>
              <input
                value={topic}
                onChange={(event) => setTopic(event.target.value)}
                placeholder="e.g. Algorithms or operating systems"
              />
            </label>

            <div className="field-grid">
              <label className="field">
                <span>Difficulty</span>
                <select value={difficulty} onChange={(event) => setDifficulty(event.target.value)}>
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </label>
              <label className="field">
                <span>Learning goal</span>
                <select value={bloom} onChange={(event) => setBloom(event.target.value)}>
                  <option value="remember">Recall</option>
                  <option value="understand">Explain</option>
                  <option value="apply">Apply</option>
                  <option value="analyze">Analyze</option>
                  <option value="evaluate">Evaluate</option>
                  <option value="create">Create</option>
                </select>
              </label>
            </div>

            <div className="field-grid">
              <label className="field">
                <span>Marks each</span>
=======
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
>>>>>>> 1a813fb4eaff5c2916cba797b388b19cb15c96ad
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
<<<<<<< HEAD
              <label className="field">
                <span>Number of questions</span>
                <input
                  type="number"
                  min="1"
                  max="15"
                  value={count}
                  onChange={(event) => setCount(Number(event.target.value))}
                />
              </label>
            </div>

            {error && <p className="form-message is-error" role="alert">{error}</p>}
            {successMessage && <p className="form-message is-success" role="status">{successMessage}</p>}

            <div className="form-actions">
              <button
                className="button button-primary"
                type="submit"
                disabled={isSubmitting || !documentId}
              >
                {isSubmitting ? (
                  <>
                    <svg className="btn-icon is-spinning" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="12" y1="2" x2="12" y2="6"></line>
                      <line x1="12" y1="18" x2="12" y2="22"></line>
                      <line x1="4.93" y1="4.93" x2="7.76" y2="7.76"></line>
                      <line x1="16.24" y1="16.24" x2="19.07" y2="19.07"></line>
                      <line x1="2" y1="12" x2="6" y2="12"></line>
                      <line x1="18" y1="12" x2="22" y2="12"></line>
                      <line x1="4.93" y1="19.07" x2="7.76" y2="16.24"></line>
                      <line x1="16.24" y1="7.76" x2="19.07" y2="4.93"></line>
                    </svg>
                    Creating questions...
                  </>
                ) : (
                  <>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
                    </svg>
                    Create questions
                  </>
                )}
=======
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
>>>>>>> 1a813fb4eaff5c2916cba797b388b19cb15c96ad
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
<<<<<<< HEAD

        {/* Right Column: Saved Questions */}
        <section className="content-panel library-panel review-queue-panel">
          <div className="panel-heading panel-heading-inline">
            <div>
              <p className="eyebrow">Question bank</p>
              <h2>Saved questions</h2>
              <p>Approved questions are ready for Paper Builder.</p>
            </div>
          </div>

          <div className="question-status-filters" role="group" aria-label="Filter questions">
            <button
              className={`question-status-filter ${questionFilter === "all" ? "is-active" : ""}`}
              type="button"
              aria-pressed={questionFilter === "all"}
              onClick={() => setQuestionFilter("all")}
            >
              All ({questions.length})
            </button>
            <button
              className={`question-status-filter ${questionFilter === "not_approved" ? "is-active" : ""}`}
              type="button"
              aria-pressed={questionFilter === "not_approved"}
              onClick={() => setQuestionFilter("not_approved")}
            >
              Not approved ({notApprovedCount})
            </button>
            <button
              className={`question-status-filter ${questionFilter === "approved" ? "is-active" : ""}`}
              type="button"
              aria-pressed={questionFilter === "approved"}
              onClick={() => setQuestionFilter("approved")}
            >
              Approved ({approvedCount})
            </button>
          </div>

          <div className="panel-scroll-body questions-scroll-body">
            {isLoadingQuestions ? (
              <div className="table-placeholder" role="status">Loading questions...</div>
            ) : questionListError ? (
              <div className="table-placeholder is-error" role="alert">
                <p>{questionListError}</p>
                <button className="button button-secondary" type="button" onClick={() => void refreshQuestions()}>
                  Try again
                </button>
              </div>
            ) : visibleQuestions.length === 0 ? (
              <div className="empty-panel-state">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="1.5">
                  <circle cx="12" cy="12" r="10"></circle>
                  <line x1="12" y1="16" x2="12" y2="12"></line>
                  <line x1="12" y1="8" x2="12.01" y2="8"></line>
                </svg>
                <p>{questionFilter === "approved" ? "No approved questions yet." : "No questions to show."}</p>
                <small>Create questions from a file, then approve the ones you need.</small>
              </div>
            ) : (
              <div className="question-cards-list">
                {visibleQuestions.map((question, idx) => {
                  const canApprove = question.status === "pending" || question.status === "rejected";
                  const isPendingApprove = question.id === approvingId;

                  const statusLabel = question.status.replace(/_/g, " ");
                  return (
                    <article className={`question-review-card ${question.status === "approved" ? "is-approved" : ""}`} key={question.id}>
                      <div className="question-card-header">
                        <div className="question-tags">
                          <span className="badge-tag tag-type">{question.question_type.replace(/_/g, " ")}</span>
                          <span className="badge-tag tag-marks">{question.marks} Marks</span>
                          <span className="badge-tag tag-difficulty">{question.difficulty}</span>
                          <span className="badge-tag tag-bloom">{question.bloom_level}</span>
                          <span className={`badge-tag tag-status-${question.status}`}>{statusLabel}</span>
                          {question.source_chunk_ids && question.source_chunk_ids.length > 0 && (
                            <span className="badge-tag tag-chunk" title="Source Chunk Reference ID">
                              Source #{question.source_chunk_ids.join(", ")}
                            </span>
                          )}
                        </div>

                        {canApprove && (
                          <button
                            className="button button-secondary btn-approve"
                            type="button"
                            disabled={isPendingApprove}
                            onClick={() => void approve(question.id)}
                          >
                            {isPendingApprove ? "Saving..." : "Approve"}
                          </button>
                        )}
=======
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
>>>>>>> 1a813fb4eaff5c2916cba797b388b19cb15c96ad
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
<<<<<<< HEAD

                      {question.options && question.options.length > 0 && (
                        <div className="question-options-grid">
                          {question.options.map((opt, optIdx) => (
                            <div className="question-option-item" key={optIdx}>
                              <span className="option-label">{String.fromCharCode(65 + optIdx)}.</span>
                              <span className="option-text">{opt}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {question.correct_answer && (
                        <div className="question-answer-box">
                          <span className="answer-title">Suggested answer:</span> {question.correct_answer}
                        </div>
                      )}
                    </article>
                  );
                })}
=======
                    </details>
                  </article>
                ))}
                <button
                  className="button button-primary"
                  onClick={() => onNavigate("review")}
                >
                  Continue to review →
                </button>
>>>>>>> 1a813fb4eaff5c2916cba797b388b19cb15c96ad
              </div>
            )}
            {questionActionError && <p className="form-message is-error" role="alert">{questionActionError}</p>}
          </div>
        </section>
      </div>
    </div>
  );
}
