/**
 * OpenAI Service - Wrapper for OpenAI API
 * Production-grade implementation with error handling
 */

import OpenAI from 'openai';

export interface AIConfig {
    apiKey: string;
    model?: string;
    maxTokens?: number;
    temperature?: number;
}

export class OpenAIService {
    private client: OpenAI;
    private model: string;
    private maxTokens: number;
    private temperature: number;

    constructor(config: AIConfig) {
        if (!config.apiKey) {
            throw new Error('OpenAI API key is required');
        }

        this.client = new OpenAI({
            apiKey: config.apiKey,
        });

        this.model = config.model || 'gpt-4-turbo-preview';
        this.maxTokens = config.maxTokens || 2000;
        this.temperature = config.temperature || 0.7;
    }

    /**
     * Generate completion from prompt
     */
    async generateCompletion(
        systemPrompt: string,
        userPrompt: string,
        options?: {
            jsonMode?: boolean;
            temperature?: number;
        },
    ): Promise<string> {
        try {
            const completion = await this.client.chat.completions.create({
                model: this.model,
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userPrompt },
                ],
                max_tokens: this.maxTokens,
                temperature: options?.temperature ?? this.temperature,
                response_format: options?.jsonMode ? { type: 'json_object' } : undefined,
            });

            return completion.choices[0]?.message?.content || '';
        } catch (error: any) {
            throw new Error(`OpenAI API error: ${error.message}`);
        }
    }

    /**
     * Generate JSON response from prompt
     */
    async generateJSON<T = any>(
        systemPrompt: string,
        userPrompt: string,
    ): Promise<T> {
        const response = await this.generateCompletion(systemPrompt, userPrompt, {
            jsonMode: true,
        });

        try {
            return JSON.parse(response) as T;
        } catch (error) {
            throw new Error('Failed to parse AI response as JSON');
        }
    }

    /**
     * Check if API is configured and working
     */
    async healthCheck(): Promise<boolean> {
        try {
            await this.generateCompletion(
                'You are a helpful assistant.',
                'Say "OK"',
            );
            return true;
        } catch (error) {
            return false;
        }
    }
}
