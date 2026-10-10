import { useSubjects } from "../hooks/useSubjects";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  approveQuestion,
  getQuestions,
  rejectQuestion,
  updateQuestion,
  type QuestionRecord,
  type QuestionStatus,
} from "../api/questions";

type StatusFilter = QuestionStatus | "all";

interface EditDraft {
  question_text: string;
  marks: number;
  correct_answer: string;
}

const statusTabs: Array<{ value: StatusFilter; label: string }> = [
  { value: "pending", label: "Pending Review" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "duplicate", label: "Duplicates" },
  { value: "all", label: "All" },
];

function readableError(error: unknown): string {
  return error instanceof Error ? error.message : "The question bank could not be loaded.";
}

export function QuestionBankPage({ onReviewed }: { onReviewed?: () => void }) {
  const { subjects, error: subjectError } = useSubjects();
  const [subjectId, setSubjectId] = useState("");
  const [questions, setQuestions] = useState<QuestionRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("pending");
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [draft, setDraft] = useState<EditDraft | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      setQuestions(await getQuestions({ status: statusFilter === "all" ? undefined : statusFilter, subjectId: subjectId ? Number(subjectId) : undefined }));
    } catch (loadError) {
      setError(readableError(loadError));
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, subjectId]);

  useEffect(() => {
    void load();
  }, [load]);

  const visible = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return questions;
    return questions.filter((question) =>
      [question.question_text, question.unit, question.question_type, question.bloom_level]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase()
        .includes(query),
    );
  }, [questions, search]);

  const runReview = async (questionId: number, action: "approve" | "reject") => {
    setBusyId(questionId);
    setError(null);
    try {
      const updated = action === "approve" ? await approveQuestion(questionId) : await rejectQuestion(questionId);
      onReviewed?.();
      // Drop the row when it no longer belongs in the active filter.
      setQuestions((current) =>
        statusFilter === "all" || updated.status === statusFilter
          ? current.map((question) => (question.id === questionId ? updated : question))
          : current.filter((question) => question.id !== questionId),
      );
    } catch (reviewError) {
      setError(readableError(reviewError));
    } finally {
      setBusyId(null);
    }
  };

  const startEditing = (question: QuestionRecord) => {
    setEditingId(question.id);
    setDraft({
      question_text: question.question_text,
      marks: question.marks,
      correct_answer: question.correct_answer ?? "",
    });
  };

  const saveEdit = async (questionId: number) => {
    if (!draft) return;
    setBusyId(questionId);
    setError(null);
    try {
      const updated = await updateQuestion(questionId, {
        question_text: draft.question_text.trim(),
        marks: draft.marks,
        correct_answer: draft.correct_answer.trim() || null,
      });
      setQuestions((current) => current.map((question) => (question.id === questionId ? updated : question)));
      setEditingId(null);
      setDraft(null);
    } catch (saveError) {
      setError(readableError(saveError));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="page-content">
      <section className="content-panel question-bank-panel" aria-labelledby="bank-title">
        <div className="panel-heading panel-heading-inline">
          <div>
            <p className="eyebrow">Question Bank</p>
            <h2 id="bank-title">Check your questions</h2>
            <p>Read each question and its answer. Approve the ones you want to use in a paper.</p>
          </div>
          <div className="bank-heading-actions">
            <span className="badge-counter">{visible.length} shown</span>
            <button className="button button-secondary" type="button" onClick={() => void load()} disabled={isLoading}>
              {isLoading ? "Loading..." : "Refresh"}
            </button>
          </div>
        </div>

        <div className="status-tab-row" role="tablist" aria-label="Filter by review status">
          {statusTabs.map((tab) => (
            <button
              key={tab.value}
              role="tab"
              type="button"
              aria-selected={statusFilter === tab.value}
              className={statusFilter === tab.value ? "status-tab is-active" : "status-tab"}
              onClick={() => setStatusFilter(tab.value)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {subjectError && <p className="form-message is-error" role="alert">{subjectError}</p>}
        <div className="filter-row">
          <select className="filter-select" aria-label="Filter questions by subject" value={subjectId} onChange={(event) => setSubjectId(event.target.value)}><option value="">All subjects</option>{subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}</select>
          <div className="search-field-wrap">
            <svg className="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input
              type="search"
              className="search-input"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Filter by question text, unit, type, or Bloom level..."
            />
          </div>
        </div>

        {error && <p className="form-message is-error">{error}</p>}

        <div className="panel-scroll-body questions-scroll-body">
          {isLoading ? (
            <div className="question-cards-list" aria-busy="true" aria-label="Loading questions">
              {[0, 1, 2].map((row) => (
                <article className="question-review-card skeleton-stack" key={row}>
                  <div className="skeleton-row" style={{ width: "38%" }} />
                  <div className="skeleton-row" />
                  <div className="skeleton-row" />
                  <div className="skeleton-row" />
                </article>
              ))}
            </div>
          ) : visible.length === 0 ? (
            <div className="empty-panel-state">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="1.5">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="16" x2="12" y2="12"></line>
                <line x1="12" y1="8" x2="12.01" y2="8"></line>
              </svg>
              <p>{search ? "No questions match this filter." : `No ${statusFilter === "all" ? "" : statusFilter} questions yet.`}</p>
              <small>Generate questions from the Generate tab, then review them here.</small>
            </div>
          ) : (
            <div className="question-cards-list">
              {visible.map((question) => {
                const isBusy = busyId === question.id;
                const isEditing = editingId === question.id;

                return (
                  <article
                    className={`question-review-card ${question.status === "approved" ? "is-approved" : ""}`}
                    key={question.id}
                  >
                    <div className="question-card-header">
                      <div className="question-tags">
                        <span className={`badge-tag status-tag-${question.status}`}>{question.status}</span>
                        <span className="badge-tag tag-type">{question.question_type.replace(/_/g, " ")}</span>
                        <span className="badge-tag tag-marks">{question.marks} Marks</span>
                        <span className="badge-tag tag-difficulty">{question.difficulty}</span>
                        <span className="badge-tag tag-bloom">{question.bloom_level}</span>
                        {question.unit && <span className="badge-tag tag-chunk">{question.unit}</span>}
                        {question.source_chunk_ids.length > 0 && (
                          <span className="badge-tag tag-chunk" title="Reference to a section of your study material">
                            Source: {question.source_chunk_ids.join(", ")}
                          </span>
                        )}
                      </div>

                      <div className="review-action-group">
                        {isEditing ? (
                          <>
                            <button
                              className="button button-primary btn-approve"
                              type="button"
                              disabled={isBusy || !draft?.question_text.trim()}
                              onClick={() => void saveEdit(question.id)}
                            >
                              {isBusy ? "Saving..." : "Save"}
                            </button>
                            <button
                              className="button button-secondary btn-approve"
                              type="button"
                              onClick={() => {
                                setEditingId(null);
                                setDraft(null);
                              }}
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              className="button button-secondary btn-approve"
                              type="button"
                              disabled={isBusy}
                              onClick={() => startEditing(question)}
                            >
                              Edit
                            </button>
                            <button
                              className="button button-secondary btn-approve"
                              type="button"
                              disabled={isBusy || question.status === "approved"}
                              onClick={() => void runReview(question.id, "approve")}
                            >
                              {isBusy ? "Working..." : "Approve"}
                            </button>
                            <button
                              className="button button-reject btn-approve"
                              type="button"
                              disabled={isBusy || question.status === "rejected"}
                              onClick={() => void runReview(question.id, "reject")}
                            >
                              Reject
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {isEditing && draft ? (
                      <div className="question-edit-form">
                        <label className="field">
                          <span>Question text</span>
                          <textarea
                            aria-label="Question text"
                            className="search-input edit-textarea"
                            rows={3}
                            value={draft.question_text}
                            onChange={(event) => setDraft({ ...draft, question_text: event.target.value })}
                          />
                        </label>
                        <div className="field-grid">
                          <label className="field">
                            <span>Marks</span>
                            <input
                              className="search-input"
                              type="number"
                              min={1}
                              max={100}
                              value={draft.marks}
                              onChange={(event) => setDraft({ ...draft, marks: Number(event.target.value) })}
                            />
                          </label>
                          <label className="field">
                            <span>Model answer (used for the answer key)</span>
                            <input
                              className="search-input"
                              value={draft.correct_answer}
                              onChange={(event) => setDraft({ ...draft, correct_answer: event.target.value })}
                            />
                          </label>
                        </div>
                      </div>
                    ) : (
                      <p className="question-card-text">{question.question_text}</p>
                    )}

                    {!isEditing && question.options && question.options.length > 0 && (
                      <div className="question-options-grid">
                        {question.options.map((option, index) => (
                          <div className="question-option-item" key={index}>
                            <span className="option-label">{String.fromCharCode(65 + index)}.</span>
                            <span className="option-text">{option}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {!isEditing && question.correct_answer && (
                      <div className="question-answer-box">
                        <span className="answer-title">Answer:</span> {question.correct_answer}
                      </div>
                    )}

                    {question.duplicate_of_id !== null && (
                      <p className="duplicate-note">
                        Flagged as a near-duplicate of question #{question.duplicate_of_id}.
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
