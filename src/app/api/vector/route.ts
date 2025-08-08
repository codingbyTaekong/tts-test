// API 라우트: app/api/search/route.js
import { NextRequest, NextResponse } from 'next/server';
import { getOrCreateCollection } from '@/utils/chroma';
import { OpenAIEmbeddings } from '@langchain/openai';

// export async function GET(req: NextRequest) {
//     try {
//         const { searchParams } = new URL(req.url);
//         const query = searchParams.get('query');

//         if (!query) {
//             return NextResponse.json(
//                 { error: 'query 파라미터가 필요합니다.' },
//                 { status: 400 }
//             );
//         }

//         const collection = await getOrCreateCollection('my_collection');

//         // 1. 기본 검색
//         const basicResults = await collection.query({
//             queryTexts: [query],
//             nResults: 10,
//             include: ["documents", "metadatas", "distances"]
//         });

//         // 2. 키워드 기반 검색 (include 옵션 제거)
//         const keywordResults = await collection.get({
//             where: {
//                 "$or": [
//                     { "keyword": { "$in": [query] } },
//                     { "content": { "$in": [query] } },
//                     { "zone": { "$in": [query] } },
//                     { "exhibition_type": { "$in": [query] } }
//                 ]
//             }
//         });

//         // 3. 부분 키워드 검색
//         const keywords = query.split(' ').filter(word => word.length > 1);
//         let partialResults = [];

//         for (const keyword of keywords) {
//             try {
//                 const result = await collection.query({
//                     queryTexts: [keyword],
//                     nResults: 5,
//                     include: ["documents", "metadatas", "distances"]
//                 });
//                 if (result.documents[0] && result.documents[0].length > 0) {
//                     partialResults.push(...result.documents[0].map((doc, idx) => ({
//                         document: doc,
//                         metadata: result.metadatas[0][idx],
//                         distance: result.distances[0][idx],
//                         keyword: keyword
//                     })));
//                 }
//             } catch (error) {
//                 console.error(`키워드 "${keyword}" 검색 실패:`, error);
//             }
//         }

//         // 중복 제거
//         const uniqueResults = partialResults.filter((item, index, self) =>
//             index === self.findIndex(t => t.metadata?.content === item.metadata?.content)
//         );

//         return NextResponse.json({
//             query: query,
//             basicSearch: {
//                 found: basicResults.documents[0] ? basicResults.documents[0].length : 0,
//                 results: basicResults.documents[0] || [],
//                 distances: basicResults.distances[0] || [],
//                 metadatas: basicResults.metadatas[0] || []
//             },
//             keywordSearch: {
//                 found: keywordResults.documents ? keywordResults.documents.length : 0,
//                 results: keywordResults.documents || [],
//                 metadatas: keywordResults.metadatas || []
//             },
//             partialSearch: {
//                 found: uniqueResults.length,
//                 results: uniqueResults
//             },
//             suggestions: {
//                 tryKeywords: ["애니메이션", "전시", "1층", "박물관", "역사"],
//                 searchTips: [
//                     "더 구체적인 키워드를 사용해보세요",
//                     "여러 단어 대신 핵심 단어 하나를 사용해보세요",
//                     "영어 대신 한국어를 사용해보세요"
//                 ]
//             }
//         });

//     } catch (error: any) {
//         console.error('검색 오류:', error);
//         return NextResponse.json({ error: error?.message || String(error) }, { status: 500 });
//     }
// }

export async function GET(req: NextRequest) {
    const collection = await getOrCreateCollection('tts-collection');
    const { searchParams } = new URL(req.url);
    const query = searchParams.get('query');
    const embeddings = new OpenAIEmbeddings({ model: "text-embedding-3-large", apiKey: process.env.OPENAI_API_KEY || '' });
    const queryEmbedding = await embeddings.embedQuery(query || '');
    const results = await collection.query({
        queryEmbeddings: [queryEmbedding],
        nResults: 4,
        include: ["documents", "metadatas", "distances"]
    });
    return NextResponse.json({ results })
}

export async function DELETE() {
    const collection = await getOrCreateCollection('tts-collection');
    await collection.delete({
        ids: ["vec1", "vec2", "vec3", "vec4"]
    });
    return NextResponse.json({ message: "Deleted" })
}
