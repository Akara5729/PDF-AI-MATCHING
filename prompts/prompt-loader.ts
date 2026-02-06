/**
 * Prompt Loader Utility
 * 
 * Loads prompt templates from markdown files and replaces variables
 * for use with any AI provider (OpenAI, Anthropic, Cloudflare, etc.)
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface PromptTemplate {
    systemMessage: string;
    userPromptTemplate: string;
}

export interface PromptVariables {
    [key: string]: string;
}

/**
 * Extract system message and user prompt from markdown file
 */
function parsePromptMarkdown(content: string): PromptTemplate {
    // Extract System Message
    const systemMatch = content.match(/## System Message\s+([\s\S]+?)(?=\n##|\n---)/);
    const systemMessage = systemMatch ? systemMatch[1].trim() : '';

    // Extract User Prompt Template (inside code block)
    const userPromptMatch = content.match(/## User Prompt Template\s+```\s+([\s\S]+?)```/);
    const userPromptTemplate = userPromptMatch ? userPromptMatch[1].trim() : '';

    return {
        systemMessage,
        userPromptTemplate
    };
}

/**
 * Replace variables in prompt template
 * Example: "{{TODAY_DATE}}" -> "February 4, 2026"
 */
function replaceVariables(template: string, variables: PromptVariables): string {
    let result = template;

    for (const [key, value] of Object.entries(variables)) {
        const placeholder = `{{${key}}}`;
        result = result.replaceAll(placeholder, value);
    }

    return result;
}

/**
 * Get current date information for prompts
 */
export function getDateContext(): { TODAY_DATE: string; DAY_OF_WEEK: string } {
    const today = new Date();
    const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

    const dayOfWeek = daysOfWeek[today.getDay()];
    const formattedDate = `${months[today.getMonth()]} ${today.getDate()}, ${today.getFullYear()}`;

    return {
        TODAY_DATE: formattedDate,
        DAY_OF_WEEK: dayOfWeek
    };
}

/**
 * Load Article Generation Prompt
 */
export function loadArticleGenerationPrompt(fields: { name: string; value: string }[]): PromptTemplate {
    const promptPath = path.join(__dirname, 'article-generation-prompt.md');
    const content = fs.readFileSync(promptPath, 'utf-8');
    const template = parsePromptMarkdown(content);

    // Prepare variables
    const fieldsList = fields.map(f => `${f.name}: ${f.value}`).join('\n');
    const dateContext = getDateContext();

    const variables: PromptVariables = {
        ...dateContext,
        FIELDS_LIST: fieldsList
    };

    // Replace variables
    return {
        systemMessage: template.systemMessage,
        userPromptTemplate: replaceVariables(template.userPromptTemplate, variables)
    };
}

/**
 * Load Sample Data Generation Prompt
 */
export function loadSampleDataPrompt(
    fieldNames: string[],
    documentContext: string = 'Form fields'
): PromptTemplate {
    const promptPath = path.join(__dirname, 'sample-data-generation-prompt.md');
    const content = fs.readFileSync(promptPath, 'utf-8');
    const template = parsePromptMarkdown(content);

    // Prepare variables
    const fieldsList = fieldNames.join(', ');
    const dateContext = getDateContext();

    const variables: PromptVariables = {
        ...dateContext,
        DOCUMENT_CONTEXT: documentContext,
        FIELDS_LIST: fieldsList
    };

    // Replace variables
    return {
        systemMessage: template.systemMessage,
        userPromptTemplate: replaceVariables(template.userPromptTemplate, variables)
    };
}

/**
 * Generic function to load any prompt template
 */
export function loadPromptTemplate(
    templateName: string,
    variables: PromptVariables
): PromptTemplate {
    const promptPath = path.join(__dirname, `${templateName}.md`);

    if (!fs.existsSync(promptPath)) {
        throw new Error(`Prompt template not found: ${templateName}.md`);
    }

    const content = fs.readFileSync(promptPath, 'utf-8');
    const template = parsePromptMarkdown(content);

    return {
        systemMessage: template.systemMessage,
        userPromptTemplate: replaceVariables(template.userPromptTemplate, variables)
    };
}
