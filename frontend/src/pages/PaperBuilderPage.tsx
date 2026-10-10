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
              <p className="eyebrow">READY TO PRINT</p>
              <h2>Your paper preview</h2>
              <p>Check the questions and marks before downloading.</p>
            </div>
          </div>
          <div className="panel-scroll-body">
            {!paper ? (
              <div className="empty-panel-state">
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
