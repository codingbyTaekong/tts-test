import { vectorDBList } from "./db";
import { getOrCreateCollection } from "@/utils/chroma";
import { OpenAIEmbeddings } from "@langchain/openai"; // 예시: 임베딩 생성

export async function upsertToChroma() {
    const collection = await getOrCreateCollection('tts-collection');
    const embeddingModel = new OpenAIEmbeddings({ model: "text-embedding-3-large", apiKey: process.env.OPENAI_API_KEY || '' });

    const embeddings = await Promise.all(vectorDBList.map(async (item) => {
        const embedding = await embeddingModel.embedQuery(item.content);
        return embedding;
    }));

    const documents = vectorDBList.map((item) => item.content);

    const metadatas = vectorDBList.map((item) => ({
        content: item.content,
        ...item.metadata,
        keyword: item.metadata.keyword.join(','), // 배열 → 문자열
    }));

    const ids = vectorDBList.map((item) => item._id);
    await collection.add({
        embeddings,
        documents,
        metadatas,
        ids,
    });
}