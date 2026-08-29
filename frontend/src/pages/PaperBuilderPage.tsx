import { FormEvent, useState } from "react";
import { ApiError } from "../api/client";
import { assemblePaper, paperExportUrl, type PaperResult } from "../api/papers";

interface PaperBuilderPageProps {
  onOpenQuestionBank?: () => void;
}

export function PaperBuilderPage({ onOpenQuestionBank }: PaperBuilderPageProps) {
  const [unit, setUnit] = useState("Unit 1");
  const [totalMarks, setTotalMarks] = useState(25);
  const [mcqCount, setMcqCount] = useState(5);
  const [shortCount, setShortCount] = useState(2);
  const [longCount, setLongCount] = useState(1);
  const [paper, setPaper] = useState<PaperResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const typeMix: Record<string, number> = {};
      if (mcqCount > 0) typeMix["mcq"] = mcqCount;
      if (shortCount > 0) typeMix["short_answer"] = shortCount;
      if (longCount > 0) typeMix["long_answer"] = longCount;

      const result = await assemblePaper({
        total_marks: totalMarks,
        type_mix: typeMix,
        unit_weightage: { [unit]: totalMarks },
      });
      setPaper(result);
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : "Paper assembly failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="page-content paper-builder-page-content">
      <div className="paper-split-layout">
        {/* Left Column: Blueprint Builder */}
        <section className="content-panel upload-panel" aria-labelledby="blueprint-title">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Assessment Design</p>
              <h2 id="blueprint-title">Paper Blueprint Constraints</h2>
              <p>Configure marks, question type distribution, and syllabus unit weightage.</p>
            </div>
          </div>

          <form className="upload-form" onSubmit={submit}>
            <label className="field">
              <span>Target Unit</span>
              <input
                value={unit}
                onChange={(event) => setUnit(event.target.value)}
                placeholder="e.g. Unit 1"
                required
              />
            </label>

            <label className="field">
              <span>Total Marks Target</span>
              <input
                type="number"
                min="1"
                max="100"
                value={totalMarks}
                onChange={(event) => setTotalMarks(Number(event.target.value))}
                required
              />
            </label>

            <div className="blueprint-distribution-box">
              <span className="box-title">Question Type Counts</span>
              <div className="field-grid">
                <label className="field">
                  <span>MCQ Questions</span>
                  <input
                    type="number"
                    min="0"
                    max="20"
                    value={mcqCount}
                    onChange={(event) => setMcqCount(Number(event.target.value))}
                  />
                </label>
                <label className="field">
                  <span>Short Answer</span>
                  <input
                    type="number"
                    min="0"
                    max="20"
                    value={shortCount}
                    onChange={(event) => setShortCount(Number(event.target.value))}
                  />
                </label>
              </div>

              <label className="field" style={{ marginTop: "12px" }}>
                <span>Long Answer / Essay</span>
                <input
                  type="number"
                  min="0"
                  max="10"
                  value={longCount}
                  onChange={(event) => setLongCount(Number(event.target.value))}
                />
              </label>
            </div>

            {error && <p className="form-message is-error" role="alert">{error}</p>}

            <div className="form-actions">
              <button className="button button-primary" type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <svg className="btn-icon is-spinning" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="10"></circle>
                      <polyline points="12 6 12 12 16 14"></polyline>
                    </svg>
                    Solving Blueprint...
                  </>
                ) : (
                  <>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="6 9 6 2 18 2 18 9"></polyline>
                      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path>
                      <rect x="6" y="14" width="12" height="8"></rect>
                    </svg>
                    Assemble Question Paper
                  </>
                )}
              </button>
            </div>
          </form>
        </section>

        {/* Right Column: Output Paper Preview & Export */}
        <section className="content-panel library-panel assembled-paper-panel">
          <div className="panel-heading panel-heading-inline">
            <div>
              <p className="eyebrow">Exam Output</p>
              <h2>{paper ? `Exam Paper #${paper.paper_id}` : "Assembled Paper Preview"}</h2>
              <p>
                {paper
                  ? `${paper.total_marks} Total Marks • ${paper.questions.length} Questions Selected`
                  : "Assemble a blueprint to generate a preview and export."}
              </p>
            </div>
            {paper && (
              <div className="export-btn-group">
                <a
                  className="button button-export-pdf"
                  href={paperExportUrl(paper.paper_id, "pdf")}
                  target="_blank"
                  rel="noreferrer"
                  title="Download PDF format"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                    <polyline points="7 10 12 15 17 10"></polyline>
                    <line x1="12" y1="15" x2="12" y2="3"></line>
                  </svg>
                  Export PDF
                </a>
                <a
                  className="button button-export-docx"
                  href={paperExportUrl(paper.paper_id, "docx")}
                  target="_blank"
                  rel="noreferrer"
                  title="Download Microsoft Word format"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                    <polyline points="7 10 12 15 17 10"></polyline>
                    <line x1="12" y1="15" x2="12" y2="3"></line>
                  </svg>
                  Export DOCX
                </a>
              </div>
            )}
          </div>

          <div className="panel-scroll-body paper-scroll-body">
            {!paper ? (
              <div className="empty-panel-state">
                <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="1.5">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                  <polyline points="14 2 14 8 20 8"></polyline>
                  <line x1="16" y1="13" x2="8" y2="13"></line>
                  <line x1="16" y1="17" x2="8" y2="17"></line>
                </svg>
                <p>No paper assembled yet.</p>
                <small>Requires approved questions in the question bank pool.</small>
                {onOpenQuestionBank && (
                  <button className="button button-secondary" type="button" onClick={onOpenQuestionBank}>
                    Open Question Bank
                  </button>
                )}
              </div>
            ) : (
              <div className="assembled-paper-sheet">
                {paper.warnings && paper.warnings.length > 0 && (
                  <div className="paper-warnings-box">
                    <strong>Blueprint Notice:</strong>
                    <ul>
                      {paper.warnings.map((warning, idx) => (
                        <li key={idx}>{warning}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="paper-exam-header">
                  <h3>FINAL EXAMINATION QUESTION PAPER</h3>
                  <div className="exam-meta-row">
                    <span><strong>Unit:</strong> {unit}</span>
                    <span><strong>Max Marks:</strong> {paper.total_marks}</span>
                    <span><strong>Time:</strong> 2 Hours</span>
                  </div>
                </div>

                <div className="paper-questions-list">
                  {paper.questions.map((question) => (
                    <article className="paper-question-entry" key={question.question_id}>
                      <div className="paper-q-header">
                        <span className="paper-q-num">Q{question.position}</span>
                        <span className="paper-q-marks">[{question.marks} Marks]</span>
                      </div>
                      <p className="paper-q-text">{question.question_text}</p>
                      {question.options && question.options.length > 0 && (
                        <div className="paper-q-options">
                          {question.options.map((opt, optIdx) => (
                            <span key={optIdx} className="paper-opt-item">
                              ({String.fromCharCode(97 + optIdx)}) {opt}
                            </span>
                          ))}
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
