"use strict";
/**
 * AI Service - Core AI integration layer
 * Handles communication with OpenAI, Anthropic, and other AI providers
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AIService = void 0;
const openai_1 = __importDefault(require("openai"));
const sdk_1 = __importDefault(require("@anthropic-ai/sdk"));
const tiktoken_1 = require("tiktoken");
class AIService {
    openai = null;
    anthropic = null;
    cache = new Map();
    defaultProvider;
    constructor(providers) {
        // Initialize providers
        for (const provider of providers) {
            if (provider.name === 'openai' && provider.apiKey) {
                this.openai = new openai_1.default({ apiKey: provider.apiKey });
                if (!this.defaultProvider)
                    this.defaultProvider = provider;
            }
            else if (provider.name === 'anthropic' && provider.apiKey) {
                this.anthropic = new sdk_1.default({ apiKey: provider.apiKey });
                if (!this.defaultProvider)
                    this.defaultProvider = provider;
            }
        }
        if (!this.defaultProvider) {
            throw new Error('At least one AI provider must be configured');
        }
    }
    /**
     * Generate a workflow from natural language description
     */
    async generateWorkflow(options) {
        const { prompt, context, provider = this.defaultProvider } = options;
        // Check cache first
        const cacheKey = `workflow:${prompt}`;
        if (this.cache.has(cacheKey)) {
            return {
                data: this.cache.get(cacheKey),
                tokensUsed: 0,
                model: provider.model || 'cached',
                cached: true
            };
        }
        // Build the prompt
        const systemPrompt = this.buildWorkflowGenerationPrompt(context);
        const fullPrompt = `${systemPrompt}\n\nUser Request: "${prompt}"`;
        // Call AI provider
        let result;
        let tokensUsed = 0;
        if (provider.name === 'openai' && this.openai) {
            const response = await this.openai.chat.completions.create({
                model: provider.model || 'gpt-4-turbo-preview',
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: prompt }
                ],
                response_format: { type: 'json_object' },
                temperature: 0.3
            });
            result = JSON.parse(response.choices[0].message.content || '{}');
            tokensUsed = response.usage?.total_tokens || 0;
        }
        else if (provider.name === 'anthropic' && this.anthropic) {
            const response = await this.anthropic.messages.create({
                model: provider.model || 'claude-3-sonnet-20240229',
                max_tokens: 4096,
                messages: [
                    { role: 'user', content: fullPrompt }
                ],
                temperature: 0.3
            });
            const content = response.content[0];
            result = JSON.parse(content.type === 'text' ? content.text : '{}');
            tokensUsed = response.usage.input_tokens + response.usage.output_tokens;
        }
        // Cache the result
        this.cache.set(cacheKey, result);
        return {
            data: result,
            tokensUsed,
            model: provider.model || provider.name,
            cached: false
        };
    }
    /**
     * Suggest next nodes based on workflow context
     */
    async suggestNodes(context) {
        const cacheKey = `suggestions:${JSON.stringify(context.lastNode)}`;
        if (this.cache.has(cacheKey)) {
            return {
                data: this.cache.get(cacheKey),
                tokensUsed: 0,
                model: 'cached',
                cached: true
            };
        }
        const prompt = this.buildNodeSuggestionPrompt(context);
        if (this.openai) {
            const response = await this.openai.chat.completions.create({
                model: 'gpt-4-turbo-preview',
                messages: [
                    { role: 'system', content: 'You are a workflow automation expert. Suggest the most relevant next nodes.' },
                    { role: 'user', content: prompt }
                ],
                response_format: { type: 'json_object' },
                temperature: 0.2
            });
            const result = JSON.parse(response.choices[0].message.content || '{"suggestions":[]}');
            this.cache.set(cacheKey, result.suggestions);
            return {
                data: result.suggestions,
                tokensUsed: response.usage?.total_tokens || 0,
                model: 'gpt-4-turbo-preview',
                cached: false
            };
        }
        return {
            data: [],
            tokensUsed: 0,
            model: 'none',
            cached: false
        };
    }
    /**
     * Debug workflow errors with AI assistance
     */
    async debugError(error, workflow) {
        const prompt = this.buildDebugPrompt(error, workflow);
        if (this.openai) {
            const response = await this.openai.chat.completions.create({
                model: 'gpt-4-turbo-preview',
                messages: [
                    { role: 'system', content: 'You are a debugging expert for workflow automation. Provide clear, actionable solutions.' },
                    { role: 'user', content: prompt }
                ],
                response_format: { type: 'json_object' },
                temperature: 0.1
            });
            const result = JSON.parse(response.choices[0].message.content || '{}');
            return {
                data: result,
                tokensUsed: response.usage?.total_tokens || 0,
                model: 'gpt-4-turbo-preview',
                cached: false
            };
        }
        return {
            data: {
                analysis: 'AI debugging not available',
                suggestions: [],
                severity: 'unknown'
            },
            tokensUsed: 0,
            model: 'none',
            cached: false
        };
    }
    /**
     * Infer node parameters based on context
     */
    async inferParameters(nodeType, context) {
        const prompt = `
Given a ${nodeType} node and the following context:
${JSON.stringify(context, null, 2)}

Suggest appropriate parameter values for this node.
Return JSON with parameter names as keys and suggested values.
        `;
        if (this.openai) {
            const response = await this.openai.chat.completions.create({
                model: 'gpt-3.5-turbo',
                messages: [
                    { role: 'system', content: 'You are a workflow parameter expert.' },
                    { role: 'user', content: prompt }
                ],
                response_format: { type: 'json_object' },
                temperature: 0.2
            });
            const result = JSON.parse(response.choices[0].message.content || '{}');
            return {
                data: result,
                tokensUsed: response.usage?.total_tokens || 0,
                model: 'gpt-3.5-turbo',
                cached: false
            };
        }
        return {
            data: {},
            tokensUsed: 0,
            model: 'none',
            cached: false
        };
    }
    /**
     * Count tokens in a text
     */
    countTokens(text, model = 'gpt-4') {
        try {
            const encoding = (0, tiktoken_1.encoding_for_model)(model);
            const tokens = encoding.encode(text);
            encoding.free();
            return tokens.length;
        }
        catch (error) {
            // Fallback: rough estimation
            return Math.ceil(text.length / 4);
        }
    }
    /**
     * Clear cache
     */
    clearCache() {
        this.cache.clear();
    }
    // Private helper methods
    buildWorkflowGenerationPrompt(context) {
        return `You are an expert workflow automation assistant for Tantrayan platform.

Generate a workflow JSON based on the user's natural language description.

Available Node Types:
- HTTP Request: Make API calls
- Gmail: Send/receive emails
- Slack: Send messages
- Google Sheets: Read/write spreadsheets
- PostgreSQL: Database operations
- MongoDB: NoSQL database
- Code: Execute JavaScript
- Filter: Filter data based on conditions
- DataTransform: Transform data structure

Workflow JSON Structure:
{
  "name": "Workflow Name",
  "nodes": [
    {
      "id": "unique_id",
      "type": "NodeType",
      "position": { "x": number, "y": number },
      "parameters": { ... }
    }
  ],
  "connections": [
    {
      "source": "source_node_id",
      "target": "target_node_id"
    }
  ]
}

Important Rules:
1. Generate valid, executable workflow JSON
2. Use realistic parameter values
3. Ensure proper node connections
4. Include appropriate error handling
5. Position nodes in a logical left-to-right flow

Respond ONLY with valid JSON, no explanation.`;
    }
    buildNodeSuggestionPrompt(context) {
        return `Current workflow context:
Last Node: ${context.lastNode?.type}
Output Data: ${JSON.stringify(context.lastNode?.output)}
Workflow Goal: ${context.workflowGoal || 'Unknown'}

Suggest 5 most relevant next nodes with reasons.

Response format:
{
  "suggestions": [
    {
      "nodeType": "Type",
      "reason": "Why this node",
      "confidence": 0.95,
      "suggestedParams": {}
    }
  ]
}`;
    }
    buildDebugPrompt(error, workflow) {
        return `Analyze this workflow error and provide solutions:

Error: ${error.message}
Stack: ${error.stack}

Workflow: ${JSON.stringify(workflow, null, 2)}

Provide:
{
  "analysis": "Clear explanation of the error",
  "suggestions": ["Solution 1", "Solution 2"],
  "severity": "low|medium|high|critical",
  "autoFixAvailable": boolean,
  "autoFix": { ... } // if available
}`;
    }
}
exports.AIService = AIService;
//# sourceMappingURL=AIService.js.map