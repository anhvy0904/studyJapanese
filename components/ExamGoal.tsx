'use client';
import Link from 'next/link';
import {dayKey,updateStudy,type StudyData} from '@/lib/study';
import {skills,weeklyReport} from '@/lib/studyCoach';

export function ExamGoal({data}:{data:StudyData}){
  const goal=data.examGoal;
  const days=goal?Math.ceil((Date.parse(goal.date)-Date.parse(dayKey()))/86400000):0;
  const report=goal&&skills.includes(goal.skill)?weeklyReport(data,goal.skill):undefined;
  return <section className="study-surface space-y-3">
    <h2>Kế hoạch thi N3</h2>
    {goal&&report&&<>
      <p>{days<0?'Đã qua ngày thi':days?'Còn '+days+' ngày':'Hôm nay là ngày thi'} · {goal.days} buổi/tuần · {goal.skill}</p>
      {days>0&&<p>Khoảng {Math.ceil(days*goal.days/7)} buổi trước kỳ thi.</p>}
      <p className="text-sm">7 ngày qua · {report.sample} lượt trả lời đã ghi nhận · {report.wrong} sai.
        {report.sample<5&&' Chưa đủ dữ liệu để đánh giá. Gợi ý dựa vào kỹ năng bạn chọn.'}</p>
      <Link className="study-back" href={report.href}>Tuần này · {report.target} →</Link>
    </>}
    <details open={!goal}><summary>{goal?'Đổi kế hoạch':'Chọn ngày thi và kỹ năng cần luyện'}</summary>
      <form className="grid gap-3 mt-3 sm:grid-cols-2" onSubmit={event=>{
        event.preventDefault();const fields=new FormData(event.currentTarget);
        updateStudy(d=>{d.examGoal={date:String(fields.get('date')),days:Number(fields.get('days')),skill:String(fields.get('skill'))};});
      }}>
        <label>Ngày thi<input name="date" required type="date" className="study-select min-w-0" min={dayKey()} defaultValue={goal?.date}/></label>
        <label>Số buổi mỗi tuần<input name="days" required type="number" className="study-select" min={1} max={7} defaultValue={goal?.days||5}/></label>
        <label>Kỹ năng cần luyện<select name="skill" className="study-select" defaultValue={goal?.skill}>{skills.map(s=><option key={s}>{s}</option>)}</select></label>
        <button className="study-primary self-end">Lưu kế hoạch</button>
      </form>
    </details>
  </section>;
}
