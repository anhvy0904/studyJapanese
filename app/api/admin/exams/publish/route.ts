import { NextRequest, NextResponse } from "next/server";
import { examDetailSchema } from "@/lib/validation";
import { verifyAdminRequest } from "@/lib/auth";
import path from "node:path";
import { syncExams } from "@/lib/examFiles";

export async function POST(req: NextRequest) {
  try {
    const authResult = verifyAdminRequest(req);
    if (!authResult.authorized) {
      return NextResponse.json(
        { success: false, error: authResult.error || "Không có quyền Quản trị viên" },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { exam } = body;

    if (!exam) {
      return NextResponse.json(
        { success: false, error: "Thiếu dữ liệu đề thi" },
        { status: 400 }
      );
    }

    const validated = examDetailSchema.parse({ ...exam, status: "published" });
    if (!validated.source.reviewedByHuman || !validated.source.reviewer?.trim() || !validated.source.answerKeySource?.trim()) {
      return NextResponse.json({success:false,error:"Cần xác nhận người duyệt và nguồn đáp án."},{status:400});
    }

    syncExams(path.join(process.cwd(), "public", "data", "exams"), validated);

    return NextResponse.json({
      success: true,
      message: `Đã xuất bản thành công bộ đề ${validated.id}!`,
      examId: validated.id,
    });
  } catch (err: any) {
    console.error("Lỗi xuất bản đề:", err);
    return NextResponse.json(
      {
        success: false,
        error: err.issues?.[0]?.message || err.message || "Lỗi kiểm duyệt hoặc lưu đề",
        issues: err.issues,
      },
      { status: 400 }
    );
  }
}

