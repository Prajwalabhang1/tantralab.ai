/**
 * Template Card Component
 */

import { Star, Users, Calendar } from 'lucide-react';
import type { WorkflowTemplate } from '../../services/templateService';
import { formatDistanceToNow } from 'date-fns';

interface TemplateCardProps {
    template: WorkflowTemplate;
    onClick: () => void;
}

export function TemplateCard({ template, onClick }: TemplateCardProps) {
    return (
        <div
            onClick={onClick}
            className="bg-white rounded-lg border border-gray-200 hover:border-purple-300 hover:shadow-lg transition-all cursor-pointer overflow-hidden group"
        >
            {/* Image */}
            {template.imageUrl && (
                <div className="h-48 bg-gradient-to-br from-purple-100 to-pink-100 overflow-hidden">
                    <img
                        src={template.imageUrl}
                        alt={template.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                </div>
            )}

            {/* Content */}
            <div className="p-4">
                <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold text-gray-900 text-lg group-hover:text-purple-600 transition-colors">
                        {template.name}
                    </h3>
                    <div className="flex items-center gap-1 text-amber-500">
                        <Star className="w-4 h-4 fill-current" />
                        <span className="text-sm font-medium">{template.rating.toFixed(1)}</span>
                    </div>
                </div>

                <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                    {template.description}
                </p>

                {/* Category & Tags */}
                <div className="flex flex-wrap gap-2 mb-3">
                    <span className="px-2 py-1 bg-purple-100 text-purple-700 text-xs font-medium rounded">
                        {template.category}
                    </span>
                    {template.tags.slice(0, 2).map(tag => (
                        <span key={tag} className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">
                            {tag}
                        </span>
                    ))}
                    {template.tags.length > 2 && (
                        <span className="px-2 py-1 bg-gray-100 text-gray-500 text-xs rounded">
                            +{template.tags.length - 2}
                        </span>
                    )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between text-xs text-gray-500 pt-3 border-t border-gray-100">
                    <div className="flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" />
                        <span>{template.usageCount} uses</span>
                    </div>
                    <div className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{formatDistanceToNow(new Date(template.createdAt), { addSuffix: true })}</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
