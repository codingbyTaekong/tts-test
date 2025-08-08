import { ChatPromptTemplate } from "@langchain/core/prompts"
import { ChatOpenAI } from "@langchain/openai"

export const text2Query = async (text: string) => {
    const prompt = ChatPromptTemplate.fromTemplate(
        `
        You are an expert in extracting key keywords from speech-to-text converted strings. 

        Analyze the given text and extract only one most important core keyword.

        **Important:** Always respond in Korean, even if the input text is in other languages.

        **Analysis Rules:**
        1. Prioritize nouns, proper nouns, and core conceptual terms
        2. Identify words that are the subject or target of the question
        3. Exclude unnecessary particles, endings, and interjections
        4. Correct incomplete words due to speech recognition errors based on context
        5. If there are multiple keywords, select only the most essential one

        **Input Text:** {context}

        **Output Format:** You must respond only in the JSON format below.
        {{
        "keyword": "extracted_core_keyword"
        }}

        **Examples:**
        - Input: "What's the weather like today?" → {{"keyword": "오늘 날씨"}}
        - Input: "Tell me the Bitcoin price" → {{"keyword": "비트코인 가격"}}
        - Input: "Explain about the stairway to imagination" → {{"keyword": "상상의 계단"}}
        - Input: "Um... well... I want to learn Python programming" → {{"keyword": "파이썬"}}
        `
    )
    const model = new ChatOpenAI({
        model: "gpt-4o-mini",
        temperature: 0,
    })
    const result = await prompt.pipe(model).invoke({ context: text })
    return result
    // return result.content[0].text
}