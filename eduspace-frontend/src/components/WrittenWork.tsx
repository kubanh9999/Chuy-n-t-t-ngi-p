import { useEffect, useState } from "react";
import { FileText, Paperclip, Send } from "lucide-react";
import { RoomSubject } from "./DashboardLayout";
import { fields, useDesk, type Data } from "./desk";

export function EssayForm({roomId}: {roomId:string}) {
  const { run } = useDesk();
  return (
    <form
      onSubmit={async (e) => {
        const form = e.currentTarget;
        const values = fields(e);
        if (
          await run("essay", {
            ...values,
            due: new Date(values.due).toISOString(),
          })
        )
          form.reset();
      }}
    >
      <RoomSubject roomId={roomId} />
      <input name="title" required maxLength={200} placeholder="Tên bài tập" />
      <label>
        Hạn nộp <input name="due" required type="datetime-local" />
      </label>
      <label className="w-full font-semibold">
        Đề bài
        <textarea
          name="prompt"
          rows={5}
          required
          maxLength={10000}
          className="mt-2 font-normal"
          placeholder="Nhập câu hỏi, yêu cầu bài làm và tiêu chí chấm điểm…"
        />
      </label>
      <small>Học sinh có thể nhập nội dung hoặc gửi tệp. Thang điểm 10.</small>
      <button className="flex items-center gap-2">
        <Send size={16} />
        Giao bài
      </button>
    </form>
  );
}

export function WrittenWork({
  assignment,
  submission,
}: {
  assignment: string;
  submission?: Data["submissions"][number];
}) {
  const { data } = useDesk();
  return (
    <>
      <div className="rounded-xl border border-blue-100 bg-blue-50 p-4 my-4">
        <b className="flex items-center gap-2 text-blue-800">
          <FileText size={17} /> Đề bài của giáo viên
        </b>
        <p className="mt-2 whitespace-pre-wrap">
          {data.questions.find((q) => q.assignment === assignment)?.content}
        </p>
      </div>
      {submission && <SubmissionContent submission={submission} />}
    </>
  );
}

export function SubmissionContent({
  submission,
}: {
  submission: Data["submissions"][number];
}) {
  if (!submission.answers_json?.text && !submission.content_url) return null;
  return (
    <div className="my-4">
      <b>Bài làm đã nộp</b>
      <p className="whitespace-pre-wrap mt-2">
        {submission.answers_json?.text}
      </p>
      {submission.content_url?.startsWith("/api/submission-file/") && (
        <Attachment key={submission.id} url={submission.content_url} filename={submission.answers_json.filename}/>
      )}
    </div>
  );
}

function Attachment({url,filename}:{url:string;filename:string}) {
  const [open,setOpen] = useState(false);
  return <div className="mt-2">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <button type="button" className="notice-link inline-flex items-center gap-2 text-left"
        aria-expanded={open} onClick={()=>setOpen(!open)}>
        <Paperclip size={16} className="shrink-0"/>
        <span>{filename} · {open?"Thu gọn":"Xem bài"}</span>
      </button>
      <a href={url} download className="text-sm underline">Tải xuống</a>
    </div>
    {open && <Preview url={url} filename={filename}/>}
  </div>;
}

function Preview({url,filename}:{url:string;filename:string}) {
  const [preview,setPreview] = useState<{text?:string;src?:string;error?:string}>({});
  const ext = filename.split(".").pop()?.toLowerCase();
  useEffect(()=>{
    const controller=new AbortController();
    let src="";
    async function load(){
      const response=await fetch(url+(ext==="docx"?"?preview=docx":""),{signal:controller.signal});
      if(!response.ok) throw new Error();
      if(ext==="txt" || ext==="docx"){
        const text = ext==="docx" ? (await response.json()).text : await response.text();
        if(typeof text!=="string") throw new Error();
        setPreview({text});
        return;
      }
      const mime=ext==="pdf"?"application/pdf":ext==="png"?"image/png":
        ext==="jpg"||ext==="jpeg"?"image/jpeg":null;
      if(!mime) throw new Error();
      const bytes=await response.arrayBuffer();
      if(controller.signal.aborted) return;
      src=URL.createObjectURL(new Blob([bytes],{type:mime}));
      setPreview({src});
    }
    load().catch(()=>{
      if(!controller.signal.aborted) setPreview({error:"Không thể xem trước. Bạn có thể tải tệp gốc xuống."});
    });
    return ()=>{controller.abort();if(src) URL.revokeObjectURL(src);};
  },[url,ext]);
  return <div className="mt-2 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
    {preview.error ? <p role="alert" className="p-4">{preview.error}</p> :
      preview.text!==undefined ? <div className="max-h-[60vh] overflow-auto p-4">
        {ext==="docx" && <small>Word · Chỉ hiển thị nội dung văn bản</small>}
        <p className="whitespace-pre-wrap leading-7">{preview.text || "Tệp không có văn bản."}</p>
      </div> : preview.src ? ext==="pdf" ?
        <iframe className="h-[65vh] w-full" title={filename} src={preview.src}/> :
        <img className="mx-auto max-h-[65vh] object-contain" alt={filename} src={preview.src}
          onError={()=>setPreview({error:"Không đọc được ảnh. Bạn có thể tải tệp gốc xuống."})}/> :
      <p role="status" className="p-4">Đang mở bài làm…</p>}
  </div>;
}

export function SubmitWork({
  assignment,
  essay,
  paper,
}: {
  assignment: string;
  essay: boolean;
  paper?: Data["questions"];
}) {
  const { run, data } = useDesk();
  const questions = paper ?? data.questions.filter((q) => q.assignment === assignment);
  const [error, setError] = useState("");
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const body = new FormData(e.currentTarget);
        const file = body.get("file") as File;
        if (!essay) {
          const answers = Object.fromEntries(
            questions.map((q) => [q.id, body.get(q.id)]),
          );
          questions.forEach((q) => body.delete(q.id));
          body.set("answers", JSON.stringify(answers));
        }
        if (essay && !file.size && !String(body.get("text")).trim())
          return setError("Hãy nhập bài làm hoặc chọn tệp để nộp.");
        if (file.size > 10 * 1024 * 1024)
          return setError("Tệp vượt quá 10 MB.");
        if (!file.size) body.delete("file");
        setError("");
        body.set("id", assignment);
        if (confirm("Nộp bài cho giáo viên? Mỗi bài chỉ được nộp một lần."))
          await run("submit", body);
      }}
    >
      {!essay &&
        questions.map((q, i) => (
          <fieldset key={q.id} className="w-full">
            <legend className="font-semibold">
              {i + 1}. {q.content}
            </legend>
            {Object.entries(q.options_json || {}).map(([k, v]) => (
              <label key={k} className="block py-2 cursor-pointer">
                <input type="radio" required name={q.id} value={k} /> {k}. {v}
              </label>
            ))}
          </fieldset>
        ))}
      <div className="w-full border-t border-slate-200 pt-4">
        <b className="text-blue-800">Bài nộp của em</b>
        <small>
          {essay
            ? "Nhập bài làm hoặc đính kèm tệp bên dưới."
            : "Chọn đáp án cho từng câu. Em có thể gửi kèm lời giải hoặc tệp."}
        </small>
      </div>
      <label className="w-full font-semibold">
        {essay ? "Nội dung bài làm" : "Lời giải (không bắt buộc)"}
        <textarea
          className="font-normal mt-2"
          name="text"
          rows={essay ? 5 : 2}
          maxLength={20000}
          placeholder="Viết câu trả lời tại đây hoặc đính kèm bài làm bên dưới…"
        />
      </label>
      <label className="w-full">
        Đính kèm bài làm
        <input
          className="block mt-2 w-full file:bg-blue-50 file:text-blue-800 file:rounded-lg file:px-3 file:py-1 file:mr-3"
          name="file"
          type="file"
          accept=".pdf,.docx,.txt,.png,.jpg,.jpeg"
        />
        <small>PDF, DOCX, TXT, PNG hoặc JPG · Tối đa 10 MB</small>
      </label>
      {error && (
        <p className="w-full text-red-700" role="alert">
          {error}
        </p>
      )}
      <button className="flex items-center gap-2">
        <Send size={16} />
        Nộp bài
      </button>
      <small>Mỗi bài chỉ được nộp một lần.</small>
    </form>
  );
}
