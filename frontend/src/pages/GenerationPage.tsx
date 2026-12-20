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
  const [unit, setUnit] = useState("");
  const [topic, setTopic] = useState("");
  const [type, setType] = useState("short_answer");
  const [difficulty, setDifficulty] = useState("medium");
  const [bloom, setBloom] = useState("understand");
  const [marks, setMarks] = useState(5);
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
    event.preventDefault();
    setError(null);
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
        topic: topic.trim() || undefined,
        question_type: type,
        difficulty,
        bloom_level: bloom,
        marks,
        count,
      });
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
    } finally {
      setIsSubmitting(false);
    }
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
      );
    } finally {
      setApprovingId(null);
    }
  };

  return (
    <div className="page-content generation-page-content">
      <div className="generation-split-layout">
        {/* Left Form: Generation Parameters */}
        <section className="content-panel upload-panel" aria-labelledby="gen-title">
          <div className="panel-heading">
            <div>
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
              <label className="field">
                <span>Unit <small>Optional</small></span>
                <input
                  value={unit}
                  onChange={(event) => setUnit(event.target.value)}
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
                <input
                  type="number"
                  min="1"
                  max="50"
                  value={marks}
                  onChange={(event) => setMarks(Number(event.target.value))}
                />
              </label>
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
              </button>
            </div>
          </form>
        </section>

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
                      </div>

                      <p className="question-card-text">
                        <strong>Q{idx + 1}.</strong> {question.question_text}
                      </p>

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
              </div>
            )}
            {questionActionError && <p className="form-message is-error" role="alert">{questionActionError}</p>}
          </div>
        </section>
      </div>
    </div>
  );
}
