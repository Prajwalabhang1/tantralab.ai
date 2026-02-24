/**
 * AI Usage Indicator Component
 * Shows AI usage stats in the header
 */

import { useEffect } from 'react';
import { Sparkles } from 'lucide-react';
import { useAI } from '../../hooks/useAI';
import { motion } from 'framer-motion';

export function UsageIndicator() {
    const { usage, checkUsage, usagePercentage } = useAI();

    useEffect(() => {
        checkUsage();
    }, [checkUsage]);

    if (!usage) return null;

    const getColorClass = () => {
        if (usagePercentage >= 90) return 'from-red-500 to-orange-500';
        if (usagePercentage >= 70) return 'from-amber-500 to-yellow-500';
        return 'from-purple-500 to-pink-500';
    };

    return (
        <div className="flex items-center gap-2 px-3 py-1.5 bg-white border border-gray-200 rounded-lg shadow-sm">
            <Sparkles className="w-4 h-4 text-purple-500" />
            <div className="flex flex-col">
                <span className="text-xs font-medium text-gray-900">
                    {usage.generationsLeft} / {usage.generationsLimit} left
                </span>
                <div className="w-20 h-1 bg-gray-200 rounded-full overflow-hidden">
                    <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${usagePercentage}%` }}
                        className={`h-full bg-gradient-to-r ${getColorClass()}`}
                    />
                </div>
            </div>
        </div>
    );
}
