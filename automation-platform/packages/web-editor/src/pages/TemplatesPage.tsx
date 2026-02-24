/**
 * Templates Page - Browse and use workflow templates
 */

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { templateService } from '../services/templateService';
import type { WorkflowTemplate } from '../services/templateService';
import { workflowService } from '../services/workflowService';
import Layout from '../components/layout/Layout';
import { TemplateCard, TemplateDetail } from '../components/Templates';
import { Search, Filter, Sparkles, TrendingUp, Clock } from 'lucide-react';

const CATEGORIES = ['All', 'Marketing', 'Sales', 'Support', 'Operations', 'Development'];

export default function TemplatesPage() {
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [sortBy, setSortBy] = useState<'popular' | 'recent'>('popular');
    const [selectedTemplate, setSelectedTemplate] = useState<WorkflowTemplate | null>(null);
    const navigate = useNavigate();

    // Fetch templates
    const { data: templates, isLoading } = useQuery({
        queryKey: ['templates', selectedCategory, sortBy],
        queryFn: () => templateService.getAll({
            category: selectedCategory !== 'All' ? selectedCategory : undefined,
            sortBy
        })
    });

    // Fetch featured
    const { data: featured } = useQuery({
        queryKey: ['templates', 'featured'],
        queryFn: templateService.getFeatured
    });

    // Filter templates by search
    const filteredTemplates = templates?.filter((t: WorkflowTemplate) =>
        t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.description.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const handleUseTemplate = async (template: WorkflowTemplate, name?: string) => {
        const workflow = await templateService.useTemplate(template.id, name);
        navigate(`/editor/${workflow.id}`);
    };

    return (
        <Layout>
            <div className="max-w-7xl mx-auto p-8">
                {/* Header */}
                <div className="mb-8">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg">
                            <Sparkles className="w-6 h-6 text-white" />
                        </div>
                        <h1 className="text-3xl font-bold text-gray-900">Workflow Templates</h1>
                    </div>
                    <p className="text-gray-600">Start with pre-built workflows and customize them to your needs</p>
                </div>

                {/* Featured Section */}
                {featured && featured.length > 0 && (
                    <div className="mb-8">
                        <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center gap-2">
                            <Sparkles className="w-5 h-5 text-purple-500" />
                            Featured Templates
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {featured.slice(0, 3).map((template: WorkflowTemplate) => (
                                <TemplateCard
                                    key={template.id}
                                    template={template}
                                    onClick={() => setSelectedTemplate(template)}
                                />
                            ))}
                        </div>
                    </div>
                )}

                {/* Filters Bar */}
                <div className="mb-6 space-y-4">
                    {/* Search */}
                    <div className="relative">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Search templates..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-12 pr-4 py-3 rounded-lg border border-gray-300 bg-white text-sm focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all"
                        />
                    </div>

                    {/* Category & Sort */}
                    <div className="flex flex-wrap gap-3 items-center justify-between">
                        {/* Categories */}
                        <div className="flex gap-2 flex-wrap">
                            {CATEGORIES.map(category => (
                                <button
                                    key={category}
                                    onClick={() => setSelectedCategory(category)}
                                    className={`
                    px-4 py-2 rounded-lg text-sm font-medium transition-all
                    ${selectedCategory === category
                                            ? 'bg-purple-500 text-white shadow-lg shadow-purple-500/30'
                                            : 'bg-white text-gray-700 border border-gray-300 hover:border-purple-300 hover:bg-purple-50'
                                        }
                  `}
                                >
                                    {category}
                                </button>
                            ))}
                        </div>

                        {/* Sort */}
                        <div className="flex gap-2">
                            <button
                                onClick={() => setSortBy('popular')}
                                className={`
                  flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all
                  ${sortBy === 'popular'
                                        ? 'bg-purple-100 text-purple-700 border border-purple-300'
                                        : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                                    }
                `}
                            >
                                <TrendingUp className="w-4 h-4" />
                                Popular
                            </button>
                            <button
                                onClick={() => setSortBy('recent')}
                                className={`
                  flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all
                  ${sortBy === 'recent'
                                        ? 'bg-purple-100 text-purple-700 border border-purple-300'
                                        : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                                    }
                `}
                            >
                                <Clock className="w-4 h-4" />
                                Recent
                            </button>
                        </div>
                    </div>
                </div>

                {/* Templates Grid */}
                {isLoading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {[1, 2, 3, 4, 5, 6].map(i => (
                            <div key={i} className="bg-white rounded-lg border border-gray-200 p-4 animate-pulse">
                                <div className="h-48 bg-gray-200 rounded mb-4" />
                                <div className="h-6 bg-gray-200 rounded mb-2" />
                                <div className="h-4 bg-gray-200 rounded w-3/4" />
                            </div>
                        ))}
                    </div>
                ) : filteredTemplates && filteredTemplates.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {filteredTemplates.map((template: WorkflowTemplate) => (
                            <TemplateCard
                                key={template.id}
                                template={template}
                                onClick={() => setSelectedTemplate(template)}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center py-20 text-center">
                        <Filter className="w-16 h-16 text-gray-300 mb-4" />
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">No templates found</h3>
                        <p className="text-gray-600">Try adjusting your search or filters</p>
                    </div>
                )}
            </div>

            {/* Template Detail Modal */}
            <TemplateDetail
                template={selectedTemplate}
                isOpen={!!selectedTemplate}
                onClose={() => setSelectedTemplate(null)}
                onUse={handleUseTemplate}
            />
        </Layout>
    );
}
