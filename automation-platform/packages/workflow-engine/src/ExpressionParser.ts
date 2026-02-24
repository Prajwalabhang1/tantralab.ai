/**
 * Expression Parser - Original implementation for evaluating dynamic expressions
 * Supports {{ }} syntax with access to workflow context
 * 100% original code
 */

import { Parser } from 'expr-eval';
import { ExecutionContext, NodeExecutionData } from './types';

/**
 * Expression evaluation context
 */
export interface ExpressionData {
  $node: Record<string, any>;
  $json: Record<string, any>;
  $parameters: Record<string, any>;
  $env: Record<string, string>;
  $workflow: {
    id: string;
    name?: string;
  };
}

/**
 * Expression Parser for workflow expressions
 */
export class ExpressionParser {
  private parser: Parser;

  constructor() {
    this.parser = new Parser();
  }

  /**
   * Evaluates a string that may contain multiple expressions
   * Expressions are in the format: {{ expression }}
   */
  public evaluate(template: string, context: ExpressionData): string {
    const expressionRegex = /\{\{(.+?)\}\}/g;
    let result = template;

    const matches = template.matchAll(expressionRegex);

    for (const match of matches) {
      const fullMatch = match[0];
      const expression = match[1].trim();

      try {
        const value = this.evaluateExpression(expression, context);
        result = result.replace(fullMatch, String(value));
      } catch (error) {
        throw new Error(
          `Failed to evaluate expression "${expression}": ${error instanceof Error ? error.message : String(error)}`
        );
      }
    }

    return result;
  }

  /**
   * Evaluates a single expression
   */
  private evaluateExpression(expression: string, context: ExpressionData): any {
    try {
      // Create a sanitized evaluation context
      const evalContext = this.createEvaluationContext(context);

      // Parse and evaluate the expression
      const parsedExpression = this.parser.parse(expression);
      return parsedExpression.evaluate(evalContext);
    } catch (error) {
      throw new Error(`Expression evaluation failed: ${error}`);
    }
  }

  /**
   * Creates a safe evaluation context
   */
  private createEvaluationContext(context: ExpressionData): Record<string, any> {
    return {
      // Node data access
      $node: context.$node,
      $json: context.$json,
      $parameters: context.$parameters,
      $env: context.$env,
      $workflow: context.$workflow,

      // Utility functions
      now: () => new Date().toISOString(),
      randomInt: (min: number, max: number) =>
        Math.floor(Math.random() * (max - min + 1)) + min,
      randomFloat: (min: number, max: number) => Math.random() * (max - min) + min,
      length: (arr: any[]) => (Array.isArray(arr) ? arr.length : 0),
      upper: (str: string) => String(str).toUpperCase(),
      lower: (str: string) => String(str).toLowerCase(),
      trim: (str: string) => String(str).trim(),
      json: (obj: any) => JSON.stringify(obj),
      parseJson: (str: string) => JSON.parse(str),
    };
  }

  /**
   * Checks if a string contains expressions
   */
  public hasExpressions(template: string): boolean {
    const expressionRegex = /\{\{.+?\}\}/;
    return expressionRegex.test(template);
  }

  /**
   * Resolves all expressions in node parameters
   */
  public resolveParameters(
    parameters: Record<string, any>,
    context: ExpressionData
  ): Record<string, any> {
    const resolved: Record<string, any> = {};

    for (const [key, value] of Object.entries(parameters)) {
      resolved[key] = this.resolveValue(value, context);
    }

    return resolved;
  }

  /**
   * Recursively resolves expressions in a value
   */
  private resolveValue(value: any, context: ExpressionData): any {
    if (typeof value === 'string') {
      if (this.hasExpressions(value)) {
        return this.evaluate(value, context);
      }
      return value;
    }

    if (Array.isArray(value)) {
      return value.map((item) => this.resolveValue(item, context));
    }

    if (value && typeof value === 'object') {
      const resolved: Record<string, any> = {};
      for (const [k, v] of Object.entries(value)) {
        resolved[k] = this.resolveValue(v, context);
      }
      return resolved;
    }

    return value;
  }

  /**
   * Creates expression context from execution context
   */
  public static createExpressionData(
    executionContext: ExecutionContext,
    inputData: NodeExecutionData[][],
    workflowName?: string
  ): ExpressionData {
    // Get the first input item's data (most common case)
    const primaryInput = inputData[0]?.[0]?.json || {};

    return {
      $node: {
        id: executionContext.nodeId,
      },
      $json: primaryInput,
      $parameters: executionContext.parameters,
      $env: process.env as Record<string, string>,
      $workflow: {
        id: executionContext.workflowId,
        name: workflowName,
      },
    };
  }

  /**
   * Validates an expression without evaluating it
   */
  public validate(expression: string): { valid: boolean; error?: string } {
    try {
      this.parser.parse(expression);
      return { valid: true };
    } catch (error) {
      return {
        valid: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }
}
