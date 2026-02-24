/**
 * Zoom Node - Video conferencing operations
 * Integration with Zoom API
 */

import axios from 'axios';
import { BaseNode } from '../../base/BaseNode';
import type { ExecutionContext, NodeExecutionResult } from '../../base/INode';

export class ZoomNode extends BaseNode {
    name = 'Zoom';
    type = 'zoom';
    description = 'Create and manage Zoom meetings';
    version = 1;

    private baseUrl = 'https://api.zoom.us/v2';

    async execute(context: ExecutionContext): Promise<NodeExecutionResult> {
        try {
            const operation = this.getParameter<string>(context, 'operation');
            const credentials = await this.getCredentials(context, 'zoomOAuth2');

            if (!credentials?.accessToken) {
                return this.error('Zoom access token is required');
            }

            const headers = {
                'Authorization': `Bearer ${credentials.accessToken}`,
                'Content-Type': 'application/json'
            };

            switch (operation) {
                case 'createMeeting':
                    return await this.createMeeting(context, headers);
                case 'updateMeeting':
                    return await this.updateMeeting(context, headers);
                case 'getMeeting':
                    return await this.getMeeting(context, headers);
                case 'deleteMeeting':
                    return await this.deleteMeeting(context, headers);
                case 'listMeetings':
                    return await this.listMeetings(context, headers);
                default:
                    return this.error(`Unknown operation: ${operation}`);
            }
        } catch (error: any) {
            return this.error(`Zoom operation failed: ${error.response?.data?.message || error.message}`);
        }
    }

    private async createMeeting(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const userId = this.getParameter<string>(context, 'userId', 'me');
        const topic = this.getParameter<string>(context, 'topic');
        const startTime = this.getParameter<string>(context, 'startTime');
        const duration = this.getParameter<number>(context, 'duration', 60);
        const timezone = this.getParameter<string>(context, 'timezone', 'UTC');

        const response = await axios.post(
            `${this.baseUrl}/users/${userId}/meetings`,
            {
                topic,
                type: 2, // Scheduled meeting
                start_time: startTime,
                duration,
                timezone
            },
            { headers }
        );

        return this.success(this.singleItemOutput({
            meetingId: response.data.id,
            topic: response.data.topic,
            startUrl: response.data.start_url,
            joinUrl: response.data.join_url,
            password: response.data.password
        }));
    }

    private async updateMeeting(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const meetingId = this.getParameter<string>(context, 'meetingId');
        const updates = this.getParameter<any>(context, 'updates');

        await axios.patch(
            `${this.baseUrl}/meetings/${meetingId}`,
            updates,
            { headers }
        );

        return this.success(this.singleItemOutput({
            meetingId,
            updated: true
        }));
    }

    private async getMeeting(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const meetingId = this.getParameter<string>(context, 'meetingId');

        const response = await axios.get(
            `${this.baseUrl}/meetings/${meetingId}`,
            { headers }
        );

        return this.success(this.singleItemOutput({
            meetingId: response.data.id,
            topic: response.data.topic,
            startTime: response.data.start_time,
            duration: response.data.duration,
            joinUrl: response.data.join_url
        }));
    }

    private async deleteMeeting(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const meetingId = this.getParameter<string>(context, 'meetingId');

        await axios.delete(
            `${this.baseUrl}/meetings/${meetingId}`,
            { headers }
        );

        return this.success(this.singleItemOutput({
            meetingId,
            deleted: true
        }));
    }

    private async listMeetings(context: ExecutionContext, headers: any): Promise<NodeExecutionResult> {
        const userId = this.getParameter<string>(context, 'userId', 'me');
        const type = this.getParameter<string>(context, 'type', 'scheduled');

        const response = await axios.get(
            `${this.baseUrl}/users/${userId}/meetings`,
            {
                headers,
                params: { type }
            }
        );

        const meetings = response.data.meetings.map((meeting: any) => ({
            meetingId: meeting.id,
            topic: meeting.topic,
            startTime: meeting.start_time,
            duration: meeting.duration,
            joinUrl: meeting.join_url
        }));

        return this.success(this.multiItemOutput(meetings));
    }
}
