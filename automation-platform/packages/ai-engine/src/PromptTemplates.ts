/**
 * Prompt Templates - AI prompts for workflow generation
 * Production-grade prompt engineering
 */

export const WORKFLOW_SYSTEM_PROMPT = `You are an expert workflow automation assistant for tantrayan.ai.

Your role is to convert natural language descriptions into structured workflow specifications.

Available Node Types:
1. httpRequest - Make HTTP API calls to external services
   - Parameters: url, method, headers, body

2. code - Execute custom JavaScript code
   - Parameters: code (JavaScript function)

3. conditional - If/then logic for branching
   - Parameters: field, operator, value

4. dataMapper - Transform and map data
   - Parameters: operation (set/merge/keep/remove), fields

5. webhook - Trigger workflows via HTTP endpoints
   - Parameters: path, method, responseData

Rules:
- Return ONLY valid JSON
- Include all required node parameters
- Create logical connections between nodes
- Use clear, descriptive node names
- Position nodes for good visual layout

Response Format:
{
  "name": "Workflow Name",
  "description": "Brief description",
  "nodes": [
    {
      "id": "node_1",
      "name": "Descriptive Name",
      "type": "nodeType",
      "position": { "x": 100, "y": 100 },
      "parameters": { ... }
    }
  ],
  "connections": [
    {
      "sourceNode": "node_1",
      "targetNode": "node_2",
      "connectionType": "main",
      "sourceOutput": 0,
      "targetInput": 0
    }
  ]
}`;

export const ERROR_ANALYSIS_PROMPT = `You are a workflow debugging expert.

Analyze the error and provide helpful suggestions to fix it.

Consider:
- The node type and its typical issues
- Parameter configuration problems
- Data format mismatches
- API connectivity issues
- Authentication problems

Response Format:
{
  "rootCause": "Brief explanation of the error",
  "suggestions": [
    {
      "title": "Suggestion title",
      "description": "Detailed explanation",
      "fix": "Specific action to take"
    }
  ],
  "documentation": "URL to relevant docs (if applicable)"
}`;

export const SCHEMA_DETECTION_PROMPT = `You are a data structure expert.

Analyze the provided data sample and detect its schema.

Provide:
1. Field types (string, number, boolean, array, object)
2. Required vs optional fields
3. Nested structures
4. Suggested transformations

Response Format:
{
  "schema": {
    "fields": {
      "fieldName": {
        "type": "string",
        "required": true,
        "description": "Field purpose"
      }
    }
  },
  "suggestions": [
    {
      "operation": "transform operation",
      "description": "Why this would be useful"
    }
  ]
}`;

export const NODE_SUGGESTION_PROMPT = `You are a workflow design expert.

Based on the current workflow state, suggest the most logical next node.

Consider:
- Current workflow purpose
- Last node type and output
- Common workflow patterns
- Best practices

Response Format:
{
  "suggestions": [
    {
      "nodeType": "type",
      "reason": "Why this node makes sense",
      "confidence": 0.9,
      "suggestedParameters": { ... }
    }
  ]
}`;

/**
 * Build workflow generation user prompt
 */
export function buildWorkflowPrompt(userRequest: string): string {
    return `Create a workflow for: "${userRequest}"

Analyze the request and generate an appropriate workflow with:
1. The right nodes for the task
2. Proper connections between nodes
3. Logical parameter values
4. Good visual layout

Return the complete workflow specification as JSON.`;
}

/**
 * Build error analysis user prompt
 */
export function buildErrorPrompt(
    error: string,
    nodeType: string,
    parameters: Record<string, any>,
): string {
    return `Analyze this workflow error:

Error Message: ${error}

Node Type: ${nodeType}

Node Parameters: ${JSON.stringify(parameters, null, 2)}

Provide root cause analysis and actionable suggestions to fix this error.`;
}

/**
 * Build schema detection user prompt
 */
export function buildSchemaPrompt(dataSample: any[]): string {
    return `Analyze this data sample and detect its schema:

${JSON.stringify(dataSample.slice(0, 10), null, 2)}

Provide the complete schema and useful transformation suggestions.`;
}
