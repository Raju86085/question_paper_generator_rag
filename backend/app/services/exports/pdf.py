from pathlib import Path

from app.db.models import Paper


def export_pdf(paper: Paper, directory: Path) -> Path:
    from reportlab.lib.pagesizes import A4
    from reportlab.pdfgen.canvas import Canvas

    path = directory / f"paper-{paper.id}.pdf"
    canvas = Canvas(str(path), pagesize=A4)
    width, height = A4
    y = height - 60
    canvas.setFont("Helvetica-Bold", 16)
    canvas.drawString(50, y, "Question Paper")
    y -= 30
    canvas.setFont("Helvetica", 11)
    canvas.drawString(50, y, f"Total marks: {paper.total_marks}")
    y -= 30
    for position, link in enumerate(sorted(paper.questions, key=lambda item: item.position), start=1):
        lines = [f"{position}. [{link.question.marks} marks] {link.question.question_text}"]
        lines.extend(f"    {chr(65 + index)}. {option}" for index, option in enumerate(link.question.options or []))
        for line in lines:
            if y < 55:
                canvas.showPage()
                y = height - 55
            canvas.drawString(50, y, line[:115])
            y -= 16
        y -= 8
    canvas.save()
    return path
