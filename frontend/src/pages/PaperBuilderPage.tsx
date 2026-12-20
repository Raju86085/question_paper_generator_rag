import { type FormEvent, useEffect, useState } from "react";
import { assemblePaper, paperExportUrl, type PaperResult } from "../api/papers";
import { getQuestions, type QuestionRecord } from "../api/questions";
import { useSubjects } from "../hooks/useSubjects";
interface Props {
  onOpenQuestionBank?: () => void;
}
export function PaperBuilderPage({ onOpenQuestionBank }: Props) {
  const { subjects, error: subjectError } = useSubjects();
  const [subjectId, setSubjectId] = useState("");
  const [unit, setUnit] = useState("");
  const [totalMarks, setTotalMarks] = useState(25);
  const [questions, setQuestions] = useState<QuestionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [counts, setCounts] = useState<Record<string, number>>({
    mcq: 0,
    short_answer: 0,
    long_answer: 0,
    numerical: 0,
  });
  const [customMix, setCustomMix] = useState(false);
  const [answerKey, setAnswerKey] = useState(false);
  const [paper, setPaper] = useState<PaperResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    getQuestions({ status: "approved" })
      .then((items) => {
        if (active) setQuestions(items);
      })
      .catch((reason: unknown) => {
        if (active)
          setError(
            reason instanceof Error
              ? reason.message
              : "Unable to load approved questions.",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  const subjectQuestions = questions.filter(
    (question) => String(question.subject_id) === subjectId,
  );
  const units = [
    ...new Set(
      subjectQuestions
        .map((question) => question.unit)
        .filter((value): value is string => Boolean(value)),
    ),
  ];
  const eligible = subjectQuestions.filter(
    (question) => !unit || question.unit === unit,
  );
  const availableMarks = eligible.reduce(
    (sum, question) => sum + question.marks,
    0,
  );
  const labels: Record<string, string> = {
    mcq: "Multiple choice",
    short_answer: "Short answer",
    long_answer: "Long answer",
    numerical: "Numerical problem",
  };
  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setPaper(null);
    try {
      const typeMix = customMix
        ? Object.fromEntries(
            Object.entries(counts).filter(([, value]) => value > 0),
          )
        : {};
      if (customMix && !Object.keys(typeMix).length) {
        setError(
          "Choose at least one question in the question mix, or use automatic selection.",
        );
        return;
      }
      setPaper(
        await assemblePaper({
          subject_id: Number(subjectId),
          total_marks: totalMarks,
          type_mix: typeMix,
          unit_weightage: unit ? { [unit]: totalMarks } : {},
        }),
      );
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to build your paper.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="page-content">
      <div className="paper-split-layout">
        <section className="content-panel">
          <div className="panel-heading">
            <div>
<<<<<<< HEAD
              <p className="eyebrow">Paper settings</p>
              <h2 id="blueprint-title">Paper details</h2>
              <p>Choose a unit, marks, and question types.</p>
            </div>
          </div>

          <form className="upload-form" onSubmit={submit}>
            <label className="field">
              <span>Unit</span>
              <input
                value={unit}
                onChange={(event) => setUnit(event.target.value)}
                placeholder="e.g. Unit 1"
                required
              />
            </label>

            <label className="field">
              <span>Total marks</span>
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
              <span className="box-title">Questions by type</span>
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
                <span>Long answer</span>
=======
              <p className="eyebrow">STEP 4</p>
              <h2>Make it your paper</h2>
              <p>We’ll select from the questions you’ve approved.</p>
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
                  required
                  value={subjectId}
                  onChange={(event) => {
                    setSubjectId(event.target.value);
                    setUnit("");
                    setPaper(null);
                  }}
                >
                  <option value="">Choose a subject</option>
                  {subjects.map((subject) => (
                    <option value={subject.id} key={subject.id}>
                      {subject.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Unit or chapter</span>
                <select
                  value={unit}
                  onChange={(event) => {
                    setUnit(event.target.value);
                    setPaper(null);
                  }}
                >
                  <option value="">All units in this subject</option>
                  {units.map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              {subjectId && (
                <div className="inventory-note">
                  <strong>{eligible.length} approved questions</strong>
                  <span>
                    {availableMarks} marks available in this selection
                  </span>
                </div>
              )}
              <label className="field">
                <span>Total marks</span>
>>>>>>> 1a813fb4eaff5c2916cba797b388b19cb15c96ad
                <input
                  type="number"
                  min={1}
                  max={1000}
                  required
                  aria-label="Total marks"
                  value={totalMarks}
                  onChange={(event) => {
                    setTotalMarks(Number(event.target.value));
                    setPaper(null);
                  }}
                />
                <small>
                  We’ll aim for this total. Any shortage will be shown in the
                  preview.
                </small>
              </label>
<<<<<<< HEAD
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
                    Preparing preview...
                  </>
                ) : (
                  <>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="6 9 6 2 18 2 18 9"></polyline>
                      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path>
                      <rect x="6" y="14" width="12" height="8"></rect>
                    </svg>
                    Preview question paper
                  </>
                )}
=======
              {subjectId && totalMarks > availableMarks && (
                <p className="help-note">
                  You need more approved questions to reach {totalMarks} marks.
                  You can still preview a shorter paper.
                </p>
              )}
              <label className="field">
                <span>How should we choose questions?</span>
                <select
                  value={customMix ? "custom" : "auto"}
                  onChange={(event) => {
                    setCustomMix(event.target.value === "custom");
                    setPaper(null);
                  }}
                >
                  <option value="auto">Automatically choose a mix</option>
                  <option value="custom">
                    Let me set the number of each type
                  </option>
                </select>
              </label>
              {customMix && (
                <div className="field-grid">
                  {Object.entries(labels).map(([type, label]) => (
                    <label className="field" key={type}>
                      <span>
                        {label}{" "}
                        <small>
                          {
                            eligible.filter(
                              (question) => question.question_type === type,
                            ).length
                          }{" "}
                          available
                        </small>
                      </span>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={counts[type]}
                        required
                        onChange={(event) => {
                          setCounts({
                            ...counts,
                            [type]: Number(event.target.value),
                          });
                          setPaper(null);
                        }}
                      />
                    </label>
                  ))}
                </div>
              )}
              <button
                className="button button-primary"
                type="submit"
                disabled={!subjectId || !eligible.length}
              >
                {busy ? "Building your paper…" : "Preview question paper →"}
>>>>>>> 1a813fb4eaff5c2916cba797b388b19cb15c96ad
              </button>
            </fieldset>
            <button
              className="text-button"
              type="button"
              onClick={onOpenQuestionBank}
            >
              Review or approve more questions →
            </button>
          </form>
        </section>
        <section className="content-panel">
          <div className="panel-heading">
            <div>
<<<<<<< HEAD
              <p className="eyebrow">Preview</p>
              <h2>{paper ? `Question paper #${paper.paper_id}` : "Your paper"}</h2>
              <p>
                {paper
                  ? `${paper.total_marks} Total Marks • ${paper.questions.length} Questions Selected`
                  : "Build a paper to preview or download."}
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
                  Download PDF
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
                  Download Word
                </a>
              </div>
            )}
=======
              <p className="eyebrow">READY TO PRINT</p>
              <h2>Your paper preview</h2>
              <p>Check the questions and marks before downloading.</p>
            </div>
>>>>>>> 1a813fb4eaff5c2916cba797b388b19cb15c96ad
          </div>
          <div className="panel-scroll-body">
            {!paper ? (
              <div className="empty-panel-state">
<<<<<<< HEAD
                <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="1.5">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                  <polyline points="14 2 14 8 20 8"></polyline>
                  <line x1="16" y1="13" x2="8" y2="13"></line>
                  <line x1="16" y1="17" x2="8" y2="17"></line>
                </svg>
                <p>No paper yet.</p>
                <small>Create and approve questions first.</small>
                {onOpenQuestionBank && (
                  <button className="button button-secondary" type="button" onClick={onOpenQuestionBank}>
                    Review questions
                  </button>
                )}
              </div>
            ) : (
              <div className="assembled-paper-sheet">
                {paper.warnings && paper.warnings.length > 0 && (
                  <div className="paper-warnings-box">
                    <strong>Note:</strong>
                    <ul>
                      {paper.warnings.map((warning, idx) => (
                        <li key={idx}>{warning}</li>
                      ))}
                    </ul>
=======
                <div className="empty-icon" aria-hidden="true">
                  ▤
                </div>
                <h3>Your paper is one step away</h3>
                <p>
                  Choose a subject and total marks, then preview your question
                  paper.
                </p>
              </div>
            ) : (
              <>
                {paper.warnings.length > 0 && (
                  <div className="paper-warnings-box" role="status">
                    <strong>This paper needs a few more questions</strong>
                    {paper.warnings.map((warning) => (
                      <p key={warning}>{warning}</p>
                    ))}
>>>>>>> 1a813fb4eaff5c2916cba797b388b19cb15c96ad
                  </div>
                )}
                <div className="download-toolbar">
                  <label className="settings-checkbox">
                    <input
                      type="checkbox"
                      checked={answerKey}
                      onChange={(event) => setAnswerKey(event.target.checked)}
                    />{" "}
                    Include answer key
                  </label>
                  <div className="download-actions">
                    <a
                      className="button button-primary"
                      href={paperExportUrl(paper.paper_id, "pdf", answerKey)}
                      download
                    >
                      Download PDF
                    </a>
                    <a
                      className="button button-secondary"
                      href={paperExportUrl(paper.paper_id, "docx", answerKey)}
                      download
                    >
                      Download Word
                    </a>
                  </div>
                </div>
                <div className="assembled-paper-sheet">
                  <div className="paper-sheet-header">
                    <p className="eyebrow">QUESTION PAPER</p>
                    <h3>
                      {
                        subjects.find(
                          (subject) => String(subject.id) === subjectId,
                        )?.name
                      }
                    </h3>
                    <p>
                      {unit || "All units"} · {paper.total_marks} marks ·{" "}
                      {paper.questions.length} questions
                    </p>
                  </div>
                  {paper.questions.map((question) => (
                    <article
                      className="paper-question-block"
                      key={question.question_id}
                    >
                      <div className="paper-question-row">
                        <p>
                          <strong>{question.position}.</strong>{" "}
                          {question.question_text}
                        </p>
                        <strong className="paper-marks">
                          [{question.marks}]
                        </strong>
                      </div>
                      {question.options && (
                        <div className="paper-options">
                          {question.options.map((option, index) => (
                            <p key={index}>
                              {String.fromCharCode(65 + index)}. {option}
                            </p>
                          ))}
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
