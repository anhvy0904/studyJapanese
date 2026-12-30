import { editionPath, learnerIndex } from './examEditions';
import { loadExam, readLearnerExam } from './learnerExams';
import { ExamDetail, ExamIndexItem } from "./types";

export async function getExamIndex(): Promise<ExamIndexItem[]> {
  if (typeof window === "undefined") {
    try {
      const fs = await import("fs");
      const path = await import("path");
      const filePath = path.join(process.cwd(), "public", "data", "exams", "index.json");
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, "utf8");
        return JSON.parse(raw).map(learnerIndex);
      }
    } catch (err) {
      console.error("Lỗi khi đọc index.json trên server:", err);
    }
    return [];
  }

  try {
    const res = await fetch("/data/exams/index.json", { cache: "no-store" });
    if (!res.ok) throw new Error("Không tải được danh sách đề");
    return (await res.json()).map(learnerIndex);
  } catch (err) {
    console.error("Lỗi khi fetch index.json trên client:", err);
    return [];
  }
}

export async function getExamById(examId: string): Promise<ExamDetail | null> {
  if (typeof window === "undefined") {
    try {
      const fs = await import("fs");
      const path = await import("path");
      const filePath = path.join(process.cwd(), "public", editionPath(examId));
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, "utf8");
        return readLearnerExam(JSON.parse(raw), editionPath(examId));
      }
    } catch (err) {
      console.error(`Lỗi khi đọc file đề ${examId}.json trên server:`, err);
    }
    return null;
  }

  try {
    return await loadExam(examId);
  } catch (err) {
    console.error(`Lỗi khi fetch đề ${examId}:`, err);
    return null;
  }
}

