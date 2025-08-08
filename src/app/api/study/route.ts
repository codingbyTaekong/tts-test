import { NextRequest, NextResponse } from "next/server";
import { upsert } from "@/data/upsert";
import { upsertToChroma } from "@/data/upsertToChroma";
import { getOrCreateCollection } from "@/utils/chroma";

export async function POST() {
    await upsertToChroma();
    return NextResponse.json({ message: "Upserted" })
}

export async function GET(request: NextRequest) {
    const collection = await getOrCreateCollection('tts-collection');

    // 전체 데이터 조회
    const results = await collection.get(); // 모든 문서, 메타데이터, id 반환

    return NextResponse.json({ results })
}