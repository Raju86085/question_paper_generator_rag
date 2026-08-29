import { FormEvent, useState } from "react";
import { ApiError } from "../api/client";
import { generateQuestions, type GeneratedQuestion, approveQuestion } from "../api/generation";

interface GenerationPageProps {
  /** Notifies the shell that the pending-review count has changed. */
  onReviewed?: () => void;
}

export function GenerationPage({ onReviewed }: GenerationPageProps) {
  const [unit, setUnit] = useState("");
  const [topic, setTopic] = useState("");
  const [type, setType] = useState("short_answer");
  const [difficulty, setDifficulty] = useState("medium");
  const [bloom, setBloom] = useState("understand");
  const [marks, setMarks] = useState(5);
  const [count, setCount] = useState(3);
  const [questions, setQuestions] = useState<GeneratedQuestion[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [approvedIds, setApprovedIds] = useState<Set<number>>(new Set());
  const [approvingId, setApprovingId] = useState<number | null>(null);
  const [provider, setProvider] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const result = await generateQuestions({
        unit: unit.trim() || undefined,
        topic: topic.trim() || undefined,
        question_type: type,
        difficulty,
        bloom_level: bloom,
        marks,
        count,
      });
      setQuestions(result.questions);
      setProvider(result.provider);
      onReviewed?.();
      if (result.questions.length === 0) {
        setError("No questions could be generated from the indexed chunks. Try broadening your topic query or uploading more lecture materials.");
      }
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : "Generation failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const approve = async (questionId: number | null) => {
    if (questionId === null) return;
    setApprovingId(questionId);
    try {
      await approveQuestion(questionId);
      setApprovedIds((current) => new Set(current).add(questionId));
      onReviewed?.();
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : "Question approval failed.");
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
              <p className="eyebrow">Generation Parameters</p>
              <h2 id="gen-title">Configure Blueprint</h2>
              <p>Generate grounded questions directly from indexed chunks.</p>
            </div>
          </div>

          <form className="upload-form" onSubmit={submit}>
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
              <span>Topic / Subject Domain <small>Optional if Unit is set</small></span>
              <input
                value={topic}
                onChange={(event) => setTopic(event.target.value)}
                placeholder="e.g. Lead Generation, Processes, or Algorithms"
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
                <span>Bloom's Level</span>
                <select value={bloom} onChange={(event) => setBloom(event.target.value)}>
                  <option value="remember">Remember</option>
                  <option value="understand">Understand</option>
                  <option value="apply">Apply</option>
                  <option value="analyze">Analyze</option>
                  <option value="evaluate">Evaluate</option>
                  <option value="create">Create</option>
                </select>
              </label>
            </div>

            <div className="field-grid">
              <label className="field">
                <span>Marks / Question</span>
                <input
                  type="number"
                  min="1"
                  max="50"
                  value={marks}
                  onChange={(event) => setMarks(Number(event.target.value))}
                />
              </label>
              <label className="field">
                <span>Count</span>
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

            <div className="form-actions">
              <button className="button button-primary" type="submit" disabled={isSubmitting}>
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
                    Generating Questions...
                  </>
                ) : (
                  <>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
                    </svg>
                    Generate Grounded Questions
                  </>
                )}
              </button>
            </div>
          </form>
        </section>

        {/* Right Column: Review Queue */}
        <section className="content-panel library-panel review-queue-panel">
          <div className="panel-heading panel-heading-inline">
            <div>
              <p className="eyebrow">Review & Validation</p>
              <h2>{questions.length ? `${questions.length} Questions Generated` : "Review Queue"}</h2>
              {provider && (
                <p className={provider === "template" ? "provider-note is-offline" : "provider-note"}>
                  {provider === "template"
                    ? "Generated offline by the built-in template engine. Set LLM_PROVIDER=openai in backend/.env to use the LLM."
                    : `Generated by the ${provider} model.`}
                </p>
              )}
              <p>Approve valid questions to include them in the paper builder pool.</p>
            </div>
            {questions.length > 0 && (
              <span className="badge-counter">
                {Array.from(approvedIds).filter((id) => questions.some((q) => q.id === id)).length} / {questions.length} Approved
              </span>
            )}
          </div>

          <div className="panel-scroll-body questions-scroll-body">
            {questions.length === 0 ? (
              <div className="empty-panel-state">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="1.5">
                  <circle cx="12" cy="12" r="10"></circle>
                  <line x1="12" y1="16" x2="12" y2="12"></line>
                  <line x1="12" y1="8" x2="12.01" y2="8"></line>
                </svg>
                <p>No questions generated in this session yet.</p>
                <small>Fill in the blueprint parameters on the left and click "Generate Grounded Questions".</small>
              </div>
            ) : (
              <div className="question-cards-list">
                {questions.map((question, idx) => {
                  const isApproved = question.id !== null && approvedIds.has(question.id);
                  const isPendingApprove = question.id === approvingId;

                  return (
                    <article className={`question-review-card ${isApproved ? "is-approved" : ""}`} key={question.id ?? idx}>
                      <div className="question-card-header">
                        <div className="question-tags">
                          <span className="badge-tag tag-type">{question.type.replace(/_/g, " ")}</span>
                          <span className="badge-tag tag-marks">{question.marks} Marks</span>
                          <span className="badge-tag tag-difficulty">{question.difficulty}</span>
                          <span className="badge-tag tag-bloom">{question.bloom_level}</span>
                          {question.source_chunk_ids && question.source_chunk_ids.length > 0 && (
                            <span className="badge-tag tag-chunk" title="Source Chunk Reference ID">
                              Chunk #{question.source_chunk_ids.join(", ")}
                            </span>
                          )}
                        </div>

                        <button
                          className={`button ${isApproved ? "button-approved" : "button-secondary"} btn-approve`}
                          type="button"
                          disabled={question.id === null || isApproved || isPendingApprove}
                          onClick={() => void approve(question.id)}
                        >
                          {isApproved ? (
                            <>
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                <polyline points="20 6 9 17 4 12"></polyline>
                              </svg>
                              Approved
                            </>
                          ) : isPendingApprove ? (
                            "Approving..."
                          ) : (
                            <>
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <polyline points="20 6 9 17 4 12"></polyline>
                              </svg>
                              Approve
                            </>
                          )}
                        </button>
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
                          <span className="answer-title">Answer Key / Solution:</span> {question.correct_answer}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
