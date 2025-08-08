import { vectorDBList } from "./db";
import { Pinecone } from '@pinecone-database/pinecone'
import { OpenAIEmbeddings } from "@langchain/openai"; // 예시: 임베딩 생성

export async function upsert() {
    const pinecone = new Pinecone({
        apiKey: process.env.PINECONE_API_KEY || '',
    })

    const index = pinecone.Index(process.env.PINECONE_INDEX_NAME || '')

    // 1. content를 임베딩 벡터로 변환
    const embeddings = new OpenAIEmbeddings({ model: "text-embedding-3-large", apiKey: process.env.OPENAI_API_KEY || '' });
    const vectorDB = await Promise.all(
        vectorDBList.map(async (item) => {
            const values = await embeddings.embedQuery(item.content); // content → 임베딩 벡터
            return {
                id: item._id,
                values, // 필수: 임베딩 벡터
                metadata: {
                    content: item.content,
                    ...item.metadata,
                }, // content를 metadata에 넣고 싶으면: { ...item.metadata, content: item.content }
            }
        })
    );

    const upsertResponse = await index.upsert(vectorDB)
    console.log(upsertResponse)
}