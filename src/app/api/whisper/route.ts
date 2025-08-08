import { NextRequest, NextResponse } from "next/server";
import Whisper from "@/langgraph/whisperNode";
import { text2Query } from "@/langgraph/text2Query";
import { retriever } from "@/langgraph/retriever";
import { ChatOpenAI, OpenAIEmbeddings } from "@langchain/openai";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import OpenAI from "openai";
import { playAudio } from "openai/helpers/audio";
import { getOrCreateCollection } from "@/utils/chroma";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
    console.log(new Date().toISOString())
    const formData = await req.formData();
    const speech2txt = await Whisper(formData);

    if (!speech2txt.ok) {
        const err = await speech2txt.text();
        return NextResponse.json({ error: err }, { status: 500 });
    }
    const data = await speech2txt.json();
    console.log("speech2txt", new Date().toISOString())
    // const query = await text2Query(data.text)
    // console.log("text2Query", new Date().toISOString())
    // const json = JSON.parse(query.content as string);
    // const ragResult = await retriever(data.text)

    const collection = await getOrCreateCollection('tts-collection');
    const embeddings = new OpenAIEmbeddings({ model: "text-embedding-3-large", apiKey: process.env.OPENAI_API_KEY || '' });
    const queryEmbedding = await embeddings.embedQuery(data.text || '');
    const results = await collection.query({
        queryEmbeddings: [queryEmbedding],
        nResults: 4,
        include: ["documents", "metadatas", "distances"]
    });
    console.log("retriever", new Date().toISOString())
    const prompt = ChatPromptTemplate.fromTemplate(
        `
        당신은 어린이들에게 쉽고 친근하게 설명해주는 선생님이에요.

        주어진 검색 결과를 바탕으로 사용자의 질문에 대해 알기 쉽게 답변해주세요.

        **답변 규칙:**
        1. 어린이도 이해할 수 있는 쉬운 단어를 사용하세요
        2. 어미는 항상 "요", "해요", "이에요", "예요" 등 부드럽고 친근한 말투를 사용하세요
        3. 복잡한 개념은 비유나 예시를 들어 쉽게 설명하세요
        4. 검색 결과에 없는 내용을 만들어내지 말고, 주어진 정보만 활용하세요
        5. 검색 결과가 부족하면 솔직히 인정하고 다른 질문을 할 수 있도록 유도하세요
        6. 3-5문장 정도로 간결하게 답변하되, 핵심 내용은 빠뜨리지 마세요
        7. 답변 마지막에는 반드시 "나의 답변이 도움이 되었으면 좋겠어요. 또 다른 질문이 있다면 대화 시작하기 버튼을 눌러서 말을 걸어주세요!"를 추가하세요

        **사용자 질문:** {question}

        **검색 결과:**
        {search_results}

        **답변:**
        위의 검색 결과를 바탕으로 사용자의 질문에 대해 어린이가 이해하기 쉽게 답변해주세요.
        `
    )
    const model = new ChatOpenAI({
        model: "gpt-4o-mini",
        temperature: 0,
        apiKey: process.env.OPENAI_API_KEY,
    })
    const result = await prompt.pipe(model).invoke({ question: data.text, search_results: results.documents })
    console.log("generateAnswer", new Date().toISOString())
    console.log(result.content)
    const response = await fetch("https://api.openai.com/v1/audio/speech", {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            model: "tts-1", // 또는 tts-1-hd
            input: result.content,
            voice: "alloy", // shimmer, nova 등 선택 가능
            response_format: "mp3"
        })
    });
    console.log("tts", new Date().toISOString())

    // 스트리밍으로 바로 전달
    return new NextResponse(response.body, {
        headers: {
            "Content-Type": "audio/mpeg"
        }
    });
} 