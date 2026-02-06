/**
 * EXAMPLE: How to use the reusable prompt templates
 * 
 * This file demonstrates how to refactor server.ts to use the prompt loader
 */

import { loadArticleGenerationPrompt, loadSampleDataPrompt } from '../prompts/prompt-loader';

// ========================================
// EXAMPLE 1: Generate Article using prompt template
// ========================================
async function generateArticleExample(
    fields: { name: string; value: string }[],
    cloudflareConfig: { accountId: string; apiToken: string }
): Promise<string> {

    // Load prompt from template file
    const prompt = loadArticleGenerationPrompt(fields);

    try {
        // Send to Cloudflare Workers AI
        const response = await fetch(
            `https://api.cloudflare.com/client/v4/accounts/${cloudflareConfig.accountId}/ai/run/@cf/meta/llama-3.1-70b-instruct`,
            {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${cloudflareConfig.apiToken}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    messages: [
                        { role: 'system', content: prompt.systemMessage },
                        { role: 'user', content: prompt.userPromptTemplate }
                    ],
                    max_tokens: 2048
                })
            }
        );

        const result = await response.json() as any;
        return result.result?.response || 'Article generation failed';
    } catch (error) {
        console.error('Workers AI Error:', error);
        throw new Error('Failed to generate article with Workers AI');
    }
}

// ========================================
// EXAMPLE 2: Generate Sample Data using prompt template
// ========================================
async function generateSampleDataExample(
    fieldNames: string[],
    cloudflareConfig: { accountId: string; apiToken: string },
    documentContext: string = 'Form fields'
): Promise<{ name: string; value: string }[]> {

    // Load prompt from template file
    const prompt = loadSampleDataPrompt(fieldNames, documentContext);

    try {
        // Send to Cloudflare Workers AI
        const response = await fetch(
            `https://api.cloudflare.com/client/v4/accounts/${cloudflareConfig.accountId}/ai/run/@cf/meta/llama-3.1-70b-instruct`,
            {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${cloudflareConfig.apiToken}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    messages: [
                        { role: 'system', content: prompt.systemMessage },
                        { role: 'user', content: prompt.userPromptTemplate }
                    ],
                    max_tokens: 2048
                })
            }
        );

        const result = await response.json();
        const aiResponse = result.result?.response || '';

        // Parse JSON from AI response
        const jsonMatch = aiResponse.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
            return JSON.parse(jsonMatch[0]);
        }

        throw new Error('AI failed to generate valid data');
    } catch (error) {
        console.error('Sample data generation error:', error);
        // Fallback
        return fieldNames.map(name => ({
            name,
            value: `Sample ${name}`
        }));
    }
}

// ========================================
// EXAMPLE 3: Using with OpenAI
// ========================================
async function generateArticleWithOpenAI(
    fields: { name: string; value: string }[],
    apiKey: string
): Promise<string> {

    const prompt = loadArticleGenerationPrompt(fields);

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            model: 'gpt-4',
            max_tokens: 2048,
            messages: [
                { role: 'system', content: prompt.systemMessage },
                { role: 'user', content: prompt.userPromptTemplate }
            ]
        })
    });

    const result = await response.json();
    return result.choices[0].message.content;
}

// ========================================
// EXAMPLE 4: Using with Anthropic Claude
// ========================================
async function generateArticleWithClaude(
    fields: { name: string; value: string }[],
    apiKey: string
): Promise<string> {

    const prompt = loadArticleGenerationPrompt(fields);

    const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            model: 'claude-3-5-sonnet-20241022',
            max_tokens: 2048,
            system: prompt.systemMessage,
            messages: [
                { role: 'user', content: prompt.userPromptTemplate }
            ]
        })
    });

    const result = await response.json();
    return result.content[0].text;
}

// ========================================
// EXAMPLE 5: Using with Google Gemini
// ========================================
async function generateArticleWithGemini(
    fields: { name: string; value: string }[],
    apiKey: string
): Promise<string> {

    const prompt = loadArticleGenerationPrompt(fields);

    // Gemini combines system and user prompts
    const fullPrompt = `${prompt.systemMessage}\n\n${prompt.userPromptTemplate}`;

    const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${apiKey}`,
        {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                contents: [{
                    parts: [{
                        text: fullPrompt
                    }]
                }],
                generationConfig: {
                    maxOutputTokens: 2048,
                }
            })
        }
    );

    const result = await response.json();
    return result.candidates[0].content.parts[0].text;
}

// Export examples
export {
    generateArticleExample,
    generateSampleDataExample,
    generateArticleWithOpenAI,
    generateArticleWithClaude,
    generateArticleWithGemini
};
