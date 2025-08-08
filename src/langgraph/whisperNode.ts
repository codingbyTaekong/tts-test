import { NextResponse } from "next/server";

export default async function Whisper(formData: FormData) {
    const audio = formData.get("audio");
    if (!audio || !(audio instanceof Blob)) {
        return NextResponse.json({ error: "No audio file" }, { status: 400 });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
        return NextResponse.json({ error: "No OpenAI API key" }, { status: 500 });
    }

    // Blob을 ArrayBuffer로 변환
    const buffer = Buffer.from(await audio.arrayBuffer());

    // Whisper API로 전송
    const openaiRes = await fetch("https://api.openai.com/v1/audio/transcriptions", {
        method: "POST",
        headers: {
            Authorization: `Bearer ${apiKey}`,
        },
        body: (() => {
            const fd = new FormData();
            fd.append("file", new Blob([buffer], { type: "audio/webm" }), "audio.webm");
            fd.append("model", "gpt-4o-transcribe");
            fd.append("language", "ko"); // 한국어로 인식
            return fd;
        })(),
    });

    return openaiRes;
}