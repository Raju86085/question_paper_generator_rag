"""Comprehensive end-to-end scenario verification suite for the RAG Question Paper Generator."""

import io
from fastapi.testclient import TestClient
import pytest
from sqlalchemy.orm import Session

from app.db.models import Document, DocumentStatus, Chunk, Subject, UserRole
from app.services.ingestion.cleaning import clean_text


def test_complete_project_lifecycle_scenario(client: TestClient, db_session: Session) -> None:
    # -------------------------------------------------------------
    # 1. Health Checks
    # -------------------------------------------------------------
    health_resp = client.get("/health")
    assert health_resp.status_code == 200
    assert health_resp.json()["status"] == "ok"

    api_health_resp = client.get("/api/health")
    assert api_health_resp.status_code == 200
    assert api_health_resp.json()["status"] == "ok"

    # -------------------------------------------------------------
    # 2. Authentication & Roles
    # -------------------------------------------------------------
    # Sign up faculty user
    signup_fac = client.post(
        "/api/auth/signup",
        json={"email": "prof.sharma@university.edu", "password": "securepassword123", "role": "faculty"},
    )
    assert signup_fac.status_code == 201
    faculty_token = signup_fac.json()["access_token"]
    assert faculty_token

    # Sign up reviewer user
    signup_rev = client.post(
        "/api/auth/signup",
        json={"email": "dean.reviewer@university.edu", "password": "securepassword123", "role": "reviewer"},
    )
    assert signup_rev.status_code == 201
    reviewer_token = signup_rev.json()["access_token"]
    assert reviewer_token

    # Verify duplicate signup rejected
    dup_signup = client.post(
        "/api/auth/signup",
        json={"email": "prof.sharma@university.edu", "password": "anotherpassword", "role": "faculty"},
    )
    assert dup_signup.status_code == 409

    # Login faculty user
    login_fac = client.post(
        "/api/auth/login",
        json={"email": "prof.sharma@university.edu", "password": "securepassword123"},
    )
    assert login_fac.status_code == 200
    assert login_fac.json()["access_token"]

    # Verify /me endpoint
    me_resp = client.get("/api/auth/me", headers={"Authorization": f"Bearer {faculty_token}"})
    assert me_resp.status_code == 200
    assert me_resp.json()["email"] == "prof.sharma@university.edu"
    assert me_resp.json()["role"] == "faculty"

    # -------------------------------------------------------------
    # 3. Subject Management
    # -------------------------------------------------------------
    sub_resp = client.post(
        "/api/subjects",
        json={"name": "Operating Systems", "code": "CS401", "description": "Core OS concepts, scheduling, memory, synchronization."},
    )
    assert sub_resp.status_code == 201
    subject = sub_resp.json()
    subject_id = subject["id"]
    assert subject["name"] == "Operating Systems"

    # List subjects
    sub_list = client.get("/api/subjects")
    assert sub_list.status_code == 200
    assert any(s["id"] == subject_id for s in sub_list.json()["items"])

    # -------------------------------------------------------------
    # 4. Document Ingestion & Chunking
    # -------------------------------------------------------------
    # We create a processed document with realistic study material chunks
    study_content = (
        "Operating System Process Scheduling\n\n"
        "A process is a program in execution. The process control block contains process state, program counter, and CPU registers.\n\n"
        "CPU Scheduling Algorithms\n\n"
        "First-Come First-Served scheduling is non-preemptive. Round Robin scheduling assigns a fixed time quantum to each process.\n\n"
        "Deadlocks and Resource Allocation\n\n"
        "A deadlock occurs when a set of processes are blocked because each process is holding a resource and waiting for another resource.\n"
    )

    doc = Document(
        filename="operating_systems_unit1.pdf",
        content_type="application/pdf",
        subject_id=subject_id,
        unit="Unit 1",
        source_type="notes",
        raw_text=study_content,
        status=DocumentStatus.READY,
    )
    db_session.add(doc)
    db_session.commit()
    db_session.refresh(doc)

    # Add chunks
    chunks_text = [
        "A process is a program in execution. The process control block contains process state, program counter, and CPU registers.",
        "First-Come First-Served scheduling is non-preemptive. Round Robin scheduling assigns a fixed time quantum to each process.",
        "A deadlock occurs when a set of processes are blocked because each process is holding a resource and waiting for another resource.",
    ]
    for idx, text in enumerate(chunks_text):
        chunk = Chunk(
            document_id=doc.id,
            index=idx,
            text=text,
            metadata_={"heading": f"Section {idx+1}"},
            embedding=[0.1 * (idx + 1)] * 8,
        )
        db_session.add(chunk)
    db_session.commit()

    # Verify document detail endpoint
    doc_detail = client.get(f"/api/documents/{doc.id}")
    assert doc_detail.status_code == 200
    assert doc_detail.json()["has_extracted_text"] is True
    assert doc_detail.json()["chunk_count"] == 3

    # -------------------------------------------------------------
    # 5. Retrieval
    # -------------------------------------------------------------
    retrieval_resp = client.post(
        "/api/retrieve",
        json={"subject_id": subject_id, "unit": "Unit 1", "topic": "process scheduling", "top_k": 3},
    )
    assert retrieval_resp.status_code == 200
    retrieved = retrieval_resp.json()["chunks"]
    assert len(retrieved) > 0
    assert "process" in retrieved[0]["text"].lower() or "scheduling" in retrieved[0]["text"].lower()

    # -------------------------------------------------------------
    # 6. Question Generation (Multiple Question Types & Bloom Levels)
    # -------------------------------------------------------------
    # MCQ
    gen_mcq = client.post(
        "/api/generate",
        json={
            "subject_id": subject_id,
            "unit": "Unit 1",
            "topic": "Process Control Block",
            "question_type": "mcq",
            "difficulty": "easy",
            "bloom_level": "remember",
            "marks": 2,
            "count": 2,
        },
    )
    assert gen_mcq.status_code == 200
    mcq_questions = gen_mcq.json()["questions"]
    assert len(mcq_questions) == 2
    assert mcq_questions[0]["type"] == "mcq"
    assert mcq_questions[0]["marks"] == 2
    assert mcq_questions[0]["options"] is not None
    assert len(mcq_questions[0]["options"]) == 4

    # Short Answer
    gen_sa = client.post(
        "/api/generate",
        json={
            "subject_id": subject_id,
            "unit": "Unit 1",
            "topic": "CPU Scheduling Algorithms",
            "question_type": "short_answer",
            "difficulty": "medium",
            "bloom_level": "understand",
            "marks": 5,
            "count": 2,
        },
    )
    assert gen_sa.status_code == 200
    sa_questions = gen_sa.json()["questions"]
    assert len(sa_questions) == 2
    assert sa_questions[0]["type"] == "short_answer"
    assert sa_questions[0]["marks"] == 5

    # Long Answer
    gen_la = client.post(
        "/api/generate",
        json={
            "subject_id": subject_id,
            "unit": "Unit 1",
            "topic": "Deadlocks and Resource Allocation",
            "question_type": "long_answer",
            "difficulty": "hard",
            "bloom_level": "analyze",
            "marks": 10,
            "count": 1,
        },
    )
    assert gen_la.status_code == 200
    la_questions = gen_la.json()["questions"]
    assert len(la_questions) == 1
    assert la_questions[0]["type"] == "long_answer"
    assert la_questions[0]["marks"] == 10

    # -------------------------------------------------------------
    # 7. Question Bank Review & Deduplication
    # -------------------------------------------------------------
    # List questions
    q_list = client.get("/api/questions")
    assert q_list.status_code == 200
    all_questions = q_list.json()
    assert len(all_questions) >= 5

    # Unauthenticated user cannot approve (requires authentication)
    q_to_approve = mcq_questions[0]["id"]
    unauth_approve = client.post(
        f"/api/questions/{q_to_approve}/approve",
    )
    assert unauth_approve.status_code == 401

    # Reviewer approves questions
    for q in [mcq_questions[0], mcq_questions[1], sa_questions[0], sa_questions[1], la_questions[0]]:
        app_resp = client.post(
            f"/api/questions/{q['id']}/approve",
            headers={"Authorization": f"Bearer {reviewer_token}"},
        )
        assert app_resp.status_code == 200
        assert app_resp.json()["status"] == "approved"

    # Verify status in question bank
    approved_list = client.get("/api/questions?status=approved")
    assert approved_list.status_code == 200
    assert len(approved_list.json()) >= 5

    # -------------------------------------------------------------
    # 8. Paper Blueprint Assembly
    # -------------------------------------------------------------
    blueprint = {
        "subject_id": subject_id,
        "blueprint": {
            "total_marks": 24,
            "type_mix": {
                "mcq": 2,          # 2 * 2 = 4 marks
                "short_answer": 2, # 2 * 5 = 10 marks
                "long_answer": 1,  # 1 * 10 = 10 marks -> total 24
            },
            "unit_weightage": {
                "Unit 1": 24,
            },
        },
    }
    assemble_resp = client.post("/api/papers/assemble", json=blueprint)
    assert assemble_resp.status_code == 200
    paper_data = assemble_resp.json()
    paper_id = paper_data["paper_id"]
    assert paper_data["total_marks"] == 24
    assert len(paper_data["questions"]) == 5

    # Fetch paper details
    get_paper_resp = client.get(f"/api/papers/{paper_id}")
    assert get_paper_resp.status_code == 200
    assert get_paper_resp.json()["paper_id"] == paper_id
    assert len(get_paper_resp.json()["questions"]) == 5

    # -------------------------------------------------------------
    # 9. Document Exports (PDF and DOCX)
    # -------------------------------------------------------------
    # PDF export
    pdf_resp = client.get(f"/api/papers/{paper_id}/export?format=pdf")
    assert pdf_resp.status_code == 200
    assert pdf_resp.headers["content-type"] == "application/pdf"
    assert pdf_resp.content.startswith(b"%PDF")

    # DOCX export
    docx_resp = client.get(f"/api/papers/{paper_id}/export?format=docx")
    assert docx_resp.status_code == 200
    assert "wordprocessingml.document" in docx_resp.headers["content-type"]
    assert docx_resp.content.startswith(b"PK\x03\x04")

    # -------------------------------------------------------------
    # 10. Analytics Dashboard
    # -------------------------------------------------------------
    analytics_resp = client.get("/api/analytics/dashboard")
    assert analytics_resp.status_code == 200
    stats = analytics_resp.json()
    assert stats["documents_uploaded"] >= 1
    assert stats["documents_ready"] >= 1
    assert stats["questions_generated"] >= 5
    assert stats["questions_approved"] >= 5
    assert stats["papers_generated"] >= 1
