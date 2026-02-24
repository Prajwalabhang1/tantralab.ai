/**
 * Google Sheets Node - Read, write, and manage spreadsheets
 * Integration with Google Sheets API
 */

import { google } from 'googleapis';
import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export class GoogleSheetsNode extends BaseNode {
    name = 'Google Sheets';
    type = 'googleSheets';
    description = 'Read and write data to Google Sheets';
    version = 1;

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            const operation = this.getParameter<string>(context, 'operation');
            const credentials = await this.getCredentials(context, 'googleOAuth2');

            if (!credentials) {
                return this.error('Google OAuth2 credentials required');
            }

            const auth = new google.auth.OAuth2();
            auth.setCredentials({
                access_token: credentials.accessToken,
                refresh_token: credentials.refreshToken
            });

            const sheets = google.sheets({ version: 'v4', auth });

            switch (operation) {
                case 'readRange':
                    return await this.readRange(context, sheets);
                case 'writeRange':
                    return await this.writeRange(context, sheets);
                case 'appendRow':
                    return await this.appendRow(context, sheets);
                case 'updateRow':
                    return await this.updateRow(context, sheets);
                case 'clearRange':
                    return await this.clearRange(context, sheets);
                case 'createSpreadsheet':
                    return await this.createSpreadsheet(context, sheets);
                case 'createSheet':
                    return await this.createSheet(context, sheets);
                case 'deleteSheet':
                    return await this.deleteSheet(context, sheets);
                default:
                    return this.error(`Unknown operation: ${operation}`);
            }
        } catch (error: any) {
            return this.error(`Google Sheets operation failed: ${error.message}`);
        }
    }

    private async readRange(context: ExecutionContext, sheets: any): Promise<NodeExecutionResult> {
        const spreadsheetId = this.getParameter<string>(context, 'spreadsheetId');
        const range = this.getParameter<string>(context, 'range');
        const valueInputOption = this.getParameter<string>(context, 'valueInputOption', 'USER_ENTERED');

        const result = await sheets.spreadsheets.values.get({
            spreadsheetId,
            range
        });

        const rows = result.data.values || [];
        const items = rows.map((row: any[]) => ({ row }));

        return this.success(this.multiItemOutput(items));
    }

    private async writeRange(context: ExecutionContext, sheets: any): Promise<NodeExecutionResult> {
        const spreadsheetId = this.getParameter<string>(context, 'spreadsheetId');
        const range = this.getParameter<string>(context, 'range');
        const values = this.getParameter<any[][]>(context, 'values');
        const valueInputOption = this.getParameter<string>(context, 'valueInputOption', 'USER_ENTERED');

        const result = await sheets.spreadsheets.values.update({
            spreadsheetId,
            range,
            valueInputOption,
            requestBody: {
                values
            }
        });

        return this.success(this.singleItemOutput({
            updatedCells: result.data.updatedCells,
            updatedRows: result.data.updatedRows,
            updatedColumns: result.data.updatedColumns
        }));
    }

    private async appendRow(context: ExecutionContext, sheets: any): Promise<NodeExecutionResult> {
        const spreadsheetId = this.getParameter<string>(context, 'spreadsheetId');
        const range = this.getParameter<string>(context, 'range');
        const values = this.getParameter<any[]>(context, 'values');
        const valueInputOption = this.getParameter<string>(context, 'valueInputOption', 'USER_ENTERED');

        const result = await sheets.spreadsheets.values.append({
            spreadsheetId,
            range,
            valueInputOption,
            requestBody: {
                values: [values]
            }
        });

        return this.success(this.singleItemOutput({
            updatedRange: result.data.updates.updatedRange,
            updatedRows: result.data.updates.updatedRows
        }));
    }

    private async updateRow(context: ExecutionContext, sheets: any): Promise<NodeExecutionResult> {
        const spreadsheetId = this.getParameter<string>(context, 'spreadsheetId');
        const sheetName = this.getParameter<string>(context, 'sheetName');
        const rowNumber = this.getParameter<number>(context, 'rowNumber');
        const values = this.getParameter<any[]>(context, 'values');

        const range = `${sheetName}!A${rowNumber}`;

        const result = await sheets.spreadsheets.values.update({
            spreadsheetId,
            range,
            valueInputOption: 'USER_ENTERED',
            requestBody: {
                values: [values]
            }
        });

        return this.success(this.singleItemOutput({
            updatedCells: result.data.updatedCells
        }));
    }

    private async clearRange(context: ExecutionContext, sheets: any): Promise<NodeExecutionResult> {
        const spreadsheetId = this.getParameter<string>(context, 'spreadsheetId');
        const range = this.getParameter<string>(context, 'range');

        const result = await sheets.spreadsheets.values.clear({
            spreadsheetId,
            range
        });

        return this.success(this.singleItemOutput({
            clearedRange: result.data.clearedRange
        }));
    }

    private async createSpreadsheet(context: ExecutionContext, sheets: any): Promise<NodeExecutionResult> {
        const title = this.getParameter<string>(context, 'title');

        const result = await sheets.spreadsheets.create({
            requestBody: {
                properties: {
                    title
                }
            }
        });

        return this.success(this.singleItemOutput({
            spreadsheetId: result.data.spreadsheetId,
            spreadsheetUrl: result.data.spreadsheetUrl,
            title: result.data.properties.title
        }));
    }

    private async createSheet(context: ExecutionContext, sheets: any): Promise<NodeExecutionResult> {
        const spreadsheetId = this.getParameter<string>(context, 'spreadsheetId');
        const sheetTitle = this.getParameter<string>(context, 'sheetTitle');

        const result = await sheets.spreadsheets.batchUpdate({
            spreadsheetId,
            requestBody: {
                requests: [{
                    addSheet: {
                        properties: {
                            title: sheetTitle
                        }
                    }
                }]
            }
        });

        return this.success(this.singleItemOutput({
            sheetId: result.data.replies[0].addSheet.properties.sheetId,
            title: result.data.replies[0].addSheet.properties.title
        }));
    }

    private async deleteSheet(context: ExecutionContext, sheets: any): Promise<NodeExecutionResult> {
        const spreadsheetId = this.getParameter<string>(context, 'spreadsheetId');
        const sheetId = this.getParameter<number>(context, 'sheetId');

        await sheets.spreadsheets.batchUpdate({
            spreadsheetId,
            requestBody: {
                requests: [{
                    deleteSheet: {
                        sheetId
                    }
                }]
            }
        });

        return this.success(this.singleItemOutput({
            deleted: true,
            sheetId
        }));
    }
}
