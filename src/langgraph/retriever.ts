import { OpenAIEmbeddings } from "@langchain/openai";
import { Pinecone } from "@pinecone-database/pinecone";

export const retriever = async (query: string) => {
    const pinecone = new Pinecone({
        apiKey: process.env.PINECONE_API_KEY || '',
    })

    const index = pinecone.Index(process.env.PINECONE_INDEX_NAME || '')

    const embeddings = new OpenAIEmbeddings({ model: "text-embedding-3-large", apiKey: process.env.OPENAI_API_KEY || '' });
    const queryVector = await embeddings.embedQuery(query);

    const result = await index.query({
        vector: queryVector,
        topK: 10,
        includeMetadata: true,
    })
    return result
}