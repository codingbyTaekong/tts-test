"use client"
import React, { useRef, useState } from "react";

const THRESHOLD = 10; // 볼륨 임계값(실험적으로 조정 필요)

export default function Voice() {
    const [recording, setRecording] = useState(false);
    const [text, setText] = useState("");
    const [loading, setLoading] = useState(false);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioChunks = useRef<Blob[]>([]);
    const silenceTimer = useRef<number | null>(null);
    const analyserRef = useRef<AnalyserNode | null>(null);
    const audioContextRef = useRef<AudioContext | null>(null);

    // 실제 녹음 시작 함수
    const beginRecording = (stream: MediaStream) => {
        audioChunks.current = [];
        const mediaRecorder = new window.MediaRecorder(stream);
        mediaRecorderRef.current = mediaRecorder;
        mediaRecorder.ondataavailable = (event) => {
            if (event.data.size > 0) {
                audioChunks.current.push(event.data);
            }
        };
        mediaRecorder.onstop = async () => {
            setLoading(true);
            const audioBlob = new Blob(audioChunks.current, { type: "audio/webm" });
            const formData = new FormData();
            formData.append("audio", audioBlob, "audio.webm");
            try {
                const res = await fetch("/api/whisper", {
                    method: "POST",
                    body: formData,
                });
                if (!res.body) return;
                // 스트림을 Blob으로 변환
                const reader = res.body.getReader();
                const chunks = [];
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    chunks.push(value);
                }
                const audioBlob = new Blob(chunks, { type: "audio/mpeg" });
                const audioUrl = URL.createObjectURL(audioBlob);

                // 오디오 재생
                const audio = new Audio(audioUrl);
                audio.play();
            } catch (e) {
                // setText("오류: 서버 통신 실패");
            }
            setLoading(false);
        };
        mediaRecorder.start();
        setRecording(true);
    };

    const startVoiceDetection = async () => {
        setText("");
        setRecording(false);
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const audioContext = new window.AudioContext();
        audioContextRef.current = audioContext;
        const source = audioContext.createMediaStreamSource(stream);
        const analyser = audioContext.createAnalyser();
        analyser.fftSize = 2048;
        analyserRef.current = analyser;
        source.connect(analyser);

        let isRecording = false;

        const detectVoice = () => {
            if (!analyserRef.current) return;
            const data = new Uint8Array(analyserRef.current.fftSize);
            analyserRef.current.getByteTimeDomainData(data);
            const rms = Math.sqrt(data.reduce((sum, v) => sum + (v - 128) ** 2, 0) / data.length);

            if (rms > THRESHOLD) {
                if (!isRecording) {
                    beginRecording(stream);
                    isRecording = true;
                }
                if (silenceTimer.current) {
                    clearTimeout(silenceTimer.current);
                    silenceTimer.current = null;
                }
            } else if (isRecording) {
                if (!silenceTimer.current) {
                    silenceTimer.current = window.setTimeout(() => {
                        stopRecording();
                        isRecording = false;
                    }, 1000);
                }
            }
            requestAnimationFrame(detectVoice);
        };
        detectVoice();
    };

    const stopRecording = () => {
        setRecording(false);
        mediaRecorderRef.current?.stop();
        mediaRecorderRef.current?.stream.getTracks().forEach((track) => track.stop());
        if (audioContextRef.current) {
            audioContextRef.current.close();
            audioContextRef.current = null;
        }
        if (silenceTimer.current) {
            clearTimeout(silenceTimer.current);
            silenceTimer.current = null;
        }
    };

    return (
        <div style={{ maxWidth: 400, margin: "40px auto", textAlign: "center" }}>
            <h2>음성 → 텍스트 변환 (OpenAI Whisper)</h2>
            <button onClick={recording ? stopRecording : startVoiceDetection} disabled={loading}>
                {recording ? "녹음 중지" : "대화를 시작하기"}
            </button>
            {loading && <div>변환 중...</div>}
            {text && (
                <div style={{ marginTop: 20 }}>
                    <b>결과:</b>
                    <div style={{ whiteSpace: "pre-wrap", marginTop: 8 }}>{text}</div>
                </div>
            )}
        </div>
    );
}