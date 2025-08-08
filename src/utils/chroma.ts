import { OpenAIEmbeddingFunction } from '@chroma-core/openai';
import { OpenAIEmbeddings } from '@langchain/openai';
import { ChromaClient } from 'chromadb';

export const client = new ChromaClient({
    host: 'localhost',
    port: 8888,
    ssl: false
    // path: process.env.CHROMA_URL || 'http://localhost:8888'
});

export async function getOrCreateCollection(name: string) {
    try {
        const collection = await client.getOrCreateCollection({
            name,
            embeddingFunction: new OpenAIEmbeddingFunction({
                modelName: "text-embedding-3-large"
            })
        });
        return collection;
    } catch (error) {
        console.log(error);
        console.error('Error creating collection:', error);
        throw error;
    }
}