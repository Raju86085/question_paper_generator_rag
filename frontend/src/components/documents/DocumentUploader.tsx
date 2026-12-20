import { type ChangeEvent, type DragEvent, type FormEvent, useRef, useState } from "react";
import { useSubjects } from "../../hooks/useSubjects";
import { ApiError } from "../../api/client";
import { uploadDocument } from "../../api/documents";
import type { UploadDocumentResult } from "../../types/documents";

interface DocumentUploaderProps {
  onUploaded: (result: UploadDocumentResult) => Promise<void> | void;
}

const MAX_FILE_SIZE = 25 * 1024 * 1024;
const supportedExtensions = [".pdf", ".docx", ".pptx"];

function isSupportedFile(file: File): boolean {
  const fileName = file.name.toLowerCase();
  return supportedExtensions.some((extension) => fileName.endsWith(extension));
}

function validateFile(file: File): string | null {
  if (!isSupportedFile(file)) {
    return "Please choose a PDF, DOCX, or PPTX file.";
  }

  if (file.size > MAX_FILE_SIZE) {
    return "The selected file exceeds the 25 MB size limit.";
  }

  return null;
}

function formatFileSize(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(bytes >= 10 * 1024 * 1024 ? 0 : 1)} MB`;
}

export function DocumentUploader({ onUploaded }: DocumentUploaderProps) {
  const { subjects } = useSubjects();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [subjectId, setSubjectId] = useState("");
  const [unit, setUnit] = useState("");
  const [sourceType, setSourceType] = useState("notes");
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const chooseFile = (nextFile: File | null) => {
    setSuccess(null);

    if (!nextFile) {
      return;
    }

    const validationError = validateFile(nextFile);
    if (validationError) {
      setFile(null);
      setError(validationError);
      return;
    }

    setFile(nextFile);
    setError(null);
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    chooseFile(event.target.files?.[0] || null);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    chooseFile(event.dataTransfer.files?.[0] || null);
  };

  const removeFile = () => {
    setFile(null);
    setError(null);
    setSuccess(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSuccess(null);

    if (!file) {
      setError("Please select a study material file before uploading.");
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const result = await uploadDocument({ file, subjectId, unit, sourceType });
      await onUploaded(result);
      setSuccess(
<<<<<<< HEAD
        result.status === "processing"
          ? "Upload complete. Your file is being prepared."
          : "Study material uploaded and ready to use.",
=======
        "File uploaded. We’re preparing it now; the status will update automatically.",
>>>>>>> 1a813fb4eaff5c2916cba797b388b19cb15c96ad
      );
      setFile(null);

      if (inputRef.current) {
        inputRef.current.value = "";
      }
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : "Upload could not be completed. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="content-panel upload-panel" aria-labelledby="upload-title">
      <div className="panel-heading">
        <div>
<<<<<<< HEAD
          <p className="eyebrow">Add a file</p>
          <h2 id="upload-title">Upload study material</h2>
          <p>Add notes, books, or a syllabus.</p>
=======
          <p className="eyebrow">STEP 1</p>
          <h2 id="upload-title">Add Study Material</h2>
          <p>Choose a file and tell us which subject it belongs to.</p>
>>>>>>> 1a813fb4eaff5c2916cba797b388b19cb15c96ad
        </div>
      </div>

      <form className="upload-form" onSubmit={handleSubmit}>
        {/* Hidden File Input */}
        <input
          ref={inputRef}
          id="study-material-file"
          type="file"
          accept=".pdf,.docx,.pptx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.presentationml.presentation"
          onChange={handleFileChange}
          style={{ display: "none" }}
        />

        {/* Styled Dropzone */}
        <div
          className={`drop-zone ${isDragging ? "is-dragging" : ""}`}
          onDragEnter={(event) => {
            event.preventDefault();
            setIsDragging(true);
          }}
          onDragOver={(event) => event.preventDefault()}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          role="button"
          tabIndex={file ? -1 : 0}
          aria-label="Choose a study material file"
          onKeyDown={(event) => { if (!file && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); inputRef.current?.click(); } }}
          onClick={() => {
            if (!file && inputRef.current) {
              inputRef.current.click();
            }
          }}
          style={{ cursor: file ? "default" : "pointer" }}
        >
          {file ? (
            <div className="selected-file" onClick={(e) => e.stopPropagation()}>
              <div>
                <strong>{file.name}</strong>
                <span>{formatFileSize(file.size)}</span>
              </div>
              <button className="text-button" type="button" onClick={removeFile}>
                Remove
              </button>
            </div>
          ) : (
            <>
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#6366f1" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                <polyline points="17 8 12 3 7 8"></polyline>
                <line x1="12" y1="3" x2="12" y2="15"></line>
              </svg>
              <strong>Drop a file here or browse</strong>
              <span>PDF, Word, or PowerPoint · up to 25 MB</span>
              <button
                className="button button-secondary"
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  inputRef.current?.click();
                }}
              >
                Browse File
              </button>
            </>
          )}
        </div>

        <datalist id="existing-subjects">{subjects.map((subject) => <option key={subject.id} value={subject.name} />)}</datalist>
        <div className="field-grid">
          <label className="field">
            <span>Subject name</span>
            <input
              type="text"
              value={subjectId}
              onChange={(event) => setSubjectId(event.target.value)}
              placeholder="e.g. Biology or Computer Science"
              list="existing-subjects"
              required
              maxLength={255}
            />
          </label>
          <label className="field">
            <span>Unit or chapter <small>Optional</small></span>
            <input
              type="text"
              value={unit}
              onChange={(event) => setUnit(event.target.value)}
              placeholder="e.g. Unit 2"
            />
          </label>
        </div>

        <label className="field">
          <span>Material type</span>
          <select value={sourceType} onChange={(event) => setSourceType(event.target.value)}>
            <option value="notes">Class notes</option>
            <option value="textbook">Textbook</option>
            <option value="syllabus">Syllabus</option>
            <option value="previous_paper">Previous paper</option>
            <option value="other">Other</option>
          </select>
        </label>

        {error && <p className="form-message is-error" role="alert">{error}</p>}
        {success && <p className="form-message is-success" role="status">{success}</p>}

        <div className="form-actions">
          <button className="button button-primary" type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <svg className="btn-icon is-spinning" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="12" y1="2" x2="12" y2="6"></line>
                  <line x1="12" y1="18" x2="12" y2="22"></line>
                  <line x1="4.93" y1="4.93" x2="7.76" y2="7.76"></line>
                  <line x1="16.24" y1="16.24" x2="19.07" y2="19.07"></line>
                </svg>
                Uploading...
              </>
            ) : (
              "Upload Material"
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
